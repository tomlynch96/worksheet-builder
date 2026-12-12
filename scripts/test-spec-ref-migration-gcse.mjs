// Applies migration 033 (GCSE spec refs) on top of 026 + 027 — as production has them — to a real
// in-process Postgres, then its rollback, and checks the results.
// PGlite is not a project dependency; run with:
//   npm i --no-save @electric-sql/pglite && node scripts/test-spec-ref-migration-gcse.mjs
import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = process.env.REPO_ROOT ?? join(dirname(fileURLToPath(import.meta.url)), '..')
const f = p => readFileSync(join(root, p), 'utf8')
const up26 = f('supabase/migrations/026_remap_alevel_spec_refs.sql'), up27 = f('supabase/migrations/027_spec_ref_notice_and_flags.sql')
const up33 = f('supabase/migrations/033_remap_gcse_spec_refs.sql')
const dn26 = f('supabase/rollbacks/026_alevel_spec_refs_down.sql'), dn27 = f('supabase/rollbacks/027_spec_ref_notice_and_flags_down.sql')
const dn33 = f('supabase/rollbacks/033_gcse_spec_refs_down.sql')

let ok = true
const check = (name, cond, extra = '') => { console.log(cond ? 'PASS' : 'FAIL', name, extra); if (!cond) ok = false }
const P1 = '11111111-1111-1111-1111-111111111111', P2 = '22222222-2222-2222-2222-222222222222'
const W = n => `00000000-0000-0000-0000-0000000000${n}`
const S = n => `10000000-0000-0000-0000-0000000000${n}`, T = n => `20000000-0000-0000-0000-0000000000${n}`, D = n => `30000000-0000-0000-0000-0000000000${n}`

async function makeDb({ withTrigger }) {
  const db = new PGlite()
  await db.exec(`
  create schema auth;
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  create table profiles (id uuid primary key, is_admin boolean not null default false);
  create function public.is_admin() returns boolean language sql stable security definer as $$ select coalesce((select is_admin from profiles where id = auth.uid()), false) $$;
  create table worksheets (
    id uuid primary key, profile_id uuid not null references profiles(id), title text not null default '', qualification_id text,
    exam_board text not null default 'AQA', spec_point text, blocks jsonb not null default '[]',
    created_at timestamptz not null default now(), updated_at timestamptz not null default now());
  create table schemes (id uuid primary key default gen_random_uuid(), profile_id uuid not null references profiles(id), qualification_id text not null, exam_board text not null);
  create table scheme_topics (id uuid primary key default gen_random_uuid(), scheme_id uuid not null references schemes(id), topic_ref text, topic_label text);
  create table diagrams (id uuid primary key default gen_random_uuid(), profile_id uuid references profiles(id), qualification text, exam_board text, spec_points text[] not null default '{}');
  create table app_config (key text primary key, value text not null);
  alter table worksheets enable row level security; alter table schemes enable row level security;
  alter table scheme_topics enable row level security; alter table diagrams enable row level security; alter table profiles enable row level security;
  create policy own on worksheets for all using (profile_id = auth.uid()) with check (profile_id = auth.uid());
  create policy own on schemes for all using (profile_id = auth.uid());
  create policy own on scheme_topics for all using (exists (select 1 from schemes s where s.id = scheme_id and s.profile_id = auth.uid()));
  create policy own on diagrams for all using (profile_id = auth.uid());
  create policy own on profiles for all using (id = auth.uid());
  create role anon; create role authenticated; grant usage on schema public, auth to authenticated, anon;
  grant all on all tables in schema public to authenticated, anon;
  alter default privileges in schema public grant all on tables to authenticated, anon;
  alter default privileges in schema public grant execute on functions to authenticated, anon;
  `)
  if (withTrigger) await db.exec(`create function set_updated_at() returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end $$;
    create trigger worksheets_updated_at before update on worksheets for each row execute procedure set_updated_at();`)
  await db.exec(`insert into profiles (id, is_admin) values ('${P1}', false), ('${P2}', true);`)
  const hdr = sp => JSON.stringify([{ id: 'h', type: 'header', specPoint: sp }, { id: 'q', type: 'question', specPoint: 'keep-me' }])
  const ws = [
    [W('01'), P1, 'gcse-physics', 'AQA', 'P1.4'],      [W('02'), P1, 'gcse-physics', 'Edexcel', '2.3'],
    [W('03'), P1, 'gcse-physics', 'Edexcel', '2.10'],  [W('04'), P1, 'gcse-physics', 'Edexcel', '7.6'],
    [W('05'), P2, 'gcse-physics', 'OCR', 'P2b'],       [W('06'), P1, 'gcse-physics', 'WJEC', '1.1'],
    [W('07'), P1, 'gcse-biology', 'WJEC', 'B1.1'],     [W('08'), P1, 'gcse-chemistry', 'Edexcel', '1.1'],
    [W('09'), P1, 'alevel-physics', 'Edexcel', '7.11'],[W('10'), P1, 'gcse-biology', 'Edexcel', '10.1'],
    [W('11'), P1, null, 'AQA', null],                  [W('12'), P1, 'gcse-chemistry', 'AQA', 'C7.2'],
  ]
  for (const [id, p, q, b, sp] of ws) await db.query(`insert into worksheets (id, profile_id, title, qualification_id, exam_board, spec_point, blocks, updated_at) values ($1,$2,'t',$3,$4,$5,$6,'2025-01-01T00:00:00Z')`, [id, p, q, b, sp, hdr(sp)])
  await db.exec(`
  insert into schemes (id, profile_id, qualification_id, exam_board) values ('${S('01')}','${P1}','gcse-physics','AQA'),('${S('02')}','${P1}','gcse-physics','Edexcel');
  insert into scheme_topics (id, scheme_id, topic_ref, topic_label) values
   ('${T('01')}','${S('01')}','P1','P1 Energy'), ('${T('02')}','${S('02')}','T2','T2 Motion and forces');
  insert into diagrams (id, profile_id, qualification, exam_board, spec_points) values
   ('${D('01')}','${P1}','gcse-physics','Edexcel', array['12.4','Edexcel-1PH0-12.4']),
   ('${D('02')}','${P1}','gcse-physics','AQA', array['P8.4','P8.5','Waves']),
   ('${D('03')}','${P1}','alevel-physics','Edexcel', array['Edexcel-1PH0-15.3']),
   ('${D('04')}','${P1}','exploring-science-y7','AQA', array['P1.4']);`)
  return db
}
const snap = async db => JSON.stringify({
  ws: (await db.query(`select id, spec_point, blocks, updated_at::text u from worksheets order by id`)).rows,
  st: (await db.query(`select id, topic_ref, topic_label from scheme_topics order by id`)).rows,
  dg: (await db.query(`select id, spec_points from diagrams order by id`)).rows,
  cfg: (await db.query(`select key, value from app_config order by key`)).rows,
})
const as = async (db, uid) => { await db.exec(`reset role; select set_config('test.uid', '${uid ?? ''}', false); ${uid ? 'set role authenticated;' : ''}`) }
const one = async (db, sql, params) => (await db.query(sql, params)).rows
const n = async (db, sql) => (await one(db, sql))[0].n

for (const withTrigger of [false, true]) {
  console.log(`\n=== schema ${withTrigger ? 'WITH' : 'WITHOUT (as in production)'} an updated_at trigger ===`)
  const db = await makeDb({ withTrigger })
  await db.exec(up26); await db.exec(up27)
  const before = await snap(db)
  const aLevelMap = await n(db, `select count(*)::int n from spec_ref_map where qualification_id = 'alevel-physics'`)

  let upErr = null
  try { await db.exec(up33) } catch (e) { upErr = e.message }
  check('033 applies on top of 026 + 027', !upErr, upErr ?? '')
  if (upErr) { ok = false; continue }
  const a = JSON.parse(await snap(db))
  const b4 = JSON.parse(before)
  const w = id => a.ws.find(r => r.id.endsWith(id)), hs = r => r.blocks.find(x => x.type === 'header').specPoint
  check('AQA P1.4 -> 4.1.1.2 in column and header block', w('01').spec_point === '4.1.1.2' && hs(w('01')) === '4.1.1.2')
  check('Edexcel physics 2.3 -> 2.10', w('02').spec_point === '2.10' && hs(w('02')) === '2.10')
  check('Edexcel physics 2.10 -> 2.24 (moved once, not chained)', w('03').spec_point === '2.24')
  check('no-equivalent point (Edexcel physics 7.6) untouched', w('04').spec_point === '7.6')
  check('OCR P2b -> P2.2i (other owner)', w('05').spec_point === 'P2.2i')
  check('WJEC physics 1.1 -> 2.1(c)', w('06').spec_point === '2.1(c)')
  check('WJEC biology B1.1 -> 1.1(a)', w('07').spec_point === '1.1(a)')
  check('Edexcel chemistry 1.1 -> 1.2', w('08').spec_point === '1.2')
  check('A Level worksheet untouched', w('09').spec_point === b4.ws.find(r => r.id.endsWith('09')).spec_point)
  check('ref that is not an old point left alone (Edexcel biology 10.1)', w('10').spec_point === '10.1')
  check('AQA chemistry C7.2 -> 4.7.1.1', w('12').spec_point === '4.7.1.1')
  check('other blocks untouched', hs(w('01')) && w('01').blocks[1].specPoint === 'keep-me')
  check('updated_at not bumped', a.ws.every((r, i) => r.u === b4.ws[i].u))
  const st = id => a.st.find(r => r.id.endsWith(id))
  check('AQA scheme topic P1 -> NULL, label kept', st('01').topic_ref === null && st('01').topic_label === 'P1 Energy')
  check('Edexcel scheme topic T2 unchanged', st('02').topic_ref === 'T2')
  const d = id => JSON.stringify(a.dg.find(r => r.id.endsWith(id)).spec_points)
  check('diagram: bare old ref remapped, board-prefixed tag left alone', d('01') === JSON.stringify(['12.12', 'Edexcel-1PH0-12.4']), d('01'))
  check('diagram: two old refs that now share a point collapse to one', d('02') === JSON.stringify(['4.8.2', 'Waves']), d('02'))
  check('diagram: A Level diagram untouched', d('03') === JSON.stringify(['Edexcel-1PH0-15.3']))
  check('diagram: other qualification untouched', d('04') === JSON.stringify(['P1.4']))
  const cfg = Object.fromEntries(a.cfg.map(r => [r.key, r.value]))
  check('notice switched to the GCSE batch, previous value remembered', cfg.spec_ref_notice === '033_gcse_spec_refs' && cfg.spec_ref_notice_before_033 === '026_alevel_spec_refs')
  check('log rows carry the owner', await n(db, `select count(*)::int n from spec_ref_migration_log where batch = '033_gcse_spec_refs' and profile_id is null`) === 0)
  check('A Level map rows untouched', await n(db, `select count(*)::int n from spec_ref_map where qualification_id = 'alevel-physics'`) === aLevelMap)

  const logN = await n(db, `select count(*)::int n from spec_ref_migration_log`)
  await db.exec(`update app_config set value = '' where key = 'spec_ref_notice'`) // e.g. switched off by hand
  await db.exec(up33)
  const a2 = JSON.parse(await snap(db))
  check('re-running 033 changes no tags (run-once guard)', JSON.stringify([a2.ws, a2.st, a2.dg]) === JSON.stringify([a.ws, a.st, a.dg]) && await n(db, `select count(*)::int n from spec_ref_migration_log`) === logN)
  check('re-running 033 does not switch the notice back on', (await one(db, `select value from app_config where key='spec_ref_notice'`))[0].value === '')
  await db.exec(`update app_config set value = '033_gcse_spec_refs' where key = 'spec_ref_notice'`)

  // teacher undo / re-apply on a GCSE worksheet, through 027's function
  await as(db, P1)
  check('teacher reads the GCSE map', await n(db, `select count(*)::int n from spec_ref_map where qualification_id like 'gcse-%'`) > 500)
  check('teacher sees only their own GCSE changes', (await one(db, `select distinct profile_id from spec_ref_migration_log where batch = '033_gcse_spec_refs'`)).every(r => r.profile_id === P1))
  check('undo puts Edexcel 2.3 back (column + header)', (await one(db, `select spec_ref_set_applied('worksheets', $1, false) n`, [W('02')]))[0].n === 2 && (await one(db, `select spec_point from worksheets where id=$1`, [W('02')]))[0].spec_point === '2.3')
  check('re-apply moves it to 2.10 again', (await one(db, `select spec_ref_set_applied('worksheets', $1, true) n`, [W('02')]))[0].n === 2 && (await one(db, `select spec_point from worksheets where id=$1`, [W('02')]))[0].spec_point === '2.10')
  check('undo a GCSE scheme topic', (await one(db, `select spec_ref_set_applied('scheme_topics', $1, false) n`, [T('01')]))[0].n === 1)
  await db.query(`insert into spec_ref_acks (profile_id, batch) values ($1, '033_gcse_spec_refs')`, [P1])
  await as(db, null)

  // an edit after the migration must survive the rollback
  await db.query(`update worksheets set spec_point = '4.1.1.3' where id = $1`, [W('01')])

  // ── 026 rollback while 033 is applied must not destroy GCSE bookkeeping ───────────────
  {
    const db2 = await makeDb({ withTrigger })
    await db2.exec(up26); await db2.exec(up27); await db2.exec(up33)
    await db2.exec(dn26)
    check('026 rollback keeps the shared tables while GCSE changes exist', await n(db2, `select count(*)::int n from spec_ref_migration_log where batch = '033_gcse_spec_refs'`) > 0
      && await n(db2, `select count(*)::int n from spec_ref_map where qualification_id like 'gcse-%'`) > 500
      && await n(db2, `select count(*)::int n from spec_ref_map where qualification_id = 'alevel-physics'`) === 0)
  }

  // ── full 033 rollback ──────────────────────────────────────────────────────────────────
  await db.exec(dn33)
  const r = JSON.parse(await snap(db))
  const strip = o => { o.ws.forEach(x => { x.u = undefined }); return o }
  const exp = strip(JSON.parse(before)); exp.ws.find(x => x.id.endsWith('01')).spec_point = '4.1.1.3' // the later edit
  check('033 rollback restores everything except the row edited since', JSON.stringify([strip(r).ws, r.st, r.dg]) === JSON.stringify([exp.ws, exp.st, exp.dg]))
  check('...and keeps that row\'s log so nothing is lost', await n(db, `select count(*)::int n from spec_ref_migration_log where batch = '033_gcse_spec_refs'`) === 1)
  check('notice back to the A Level batch', (await one(db, `select value from app_config where key='spec_ref_notice'`))[0].value === '026_alevel_spec_refs'
    && await n(db, `select count(*)::int n from app_config where key = 'spec_ref_notice_before_033'`) === 0)
  check('A Level changes untouched by the 033 rollback', (await one(db, `select spec_point from worksheets where id=$1`, [W('09')]))[0].spec_point === b4.ws.find(x => x.id.endsWith('09')).spec_point
    && await n(db, `select count(*)::int n from spec_ref_map where qualification_id = 'alevel-physics'`) === aLevelMap)
  // put the edited row back and roll back again: now everything is clean
  await db.query(`update worksheets set spec_point = '4.1.1.2' where id = $1`, [W('01')])
  await db.exec(dn33)
  check('second rollback finishes the job; GCSE bookkeeping removed', await n(db, `select count(*)::int n from spec_ref_migration_log where batch = '033_gcse_spec_refs'`) === 0
    && await n(db, `select count(*)::int n from spec_ref_map where qualification_id like 'gcse-%'`) === 0
    && (await one(db, `select to_regclass('public.spec_ref_batches') is null as gone`))[0].gone)
  check('worksheet back on its original ref', (await one(db, `select spec_point from worksheets where id=$1`, [W('01')]))[0].spec_point === 'P1.4')
  await db.exec(up33)
  check('033 applies cleanly again after rolling back', (await one(db, `select spec_point from worksheets where id=$1`, [W('02')]))[0].spec_point === '2.10')
  await db.exec(dn33); await db.exec(dn27); await db.exec(dn26)
  check('rolling back 033, 027, 026 in order leaves no bookkeeping', (await one(db, `select to_regclass('public.spec_ref_migration_log') is null and to_regclass('public.spec_ref_map') is null and to_regclass('public.spec_ref_batches') is null as gone`))[0].gone)
}
console.log(ok ? '\nALL CHECKS PASSED' : '\nSOME CHECKS FAILED')
process.exit(ok ? 0 : 1)
