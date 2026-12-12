// Checks scripts/spec-ref-map-gcse.json against the OLD GCSE spec data (read from git)
// and the CURRENT spec data. Run: npx tsx scripts/validate-spec-ref-map-gcse.mts
import { execSync } from 'node:child_process'
import { readFileSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const OLD_REV = 'a88edc6' // last commit before the GCSE specs were rebuilt
const root = resolve(import.meta.dirname, '..')
type Side = Record<string, Record<string, string | null>>
const map = JSON.parse(readFileSync(join(root, 'scripts/spec-ref-map-gcse.json'), 'utf8')) as Record<string, { points: Side; topics: Side }>
const titles = JSON.parse(readFileSync(join(root, 'scripts/spec-ref-old-titles-gcse.json'), 'utf8'))

const tmp = mkdtempSync(join(tmpdir(), 'oldspecs-'))
// specs.ts imports its sibling files, so take the whole folder as it was
execSync(`git archive ${OLD_REV} src/data | tar -x -C ${JSON.stringify(tmp)}`, { cwd: root })
const oldMod = await import(pathToFileURL(join(tmp, 'src/data/specs.ts')).href)
const newMod = await import(pathToFileURL(join(root, 'src/data/specs.ts')).href)

const dataId = (board: string, subject: string) =>
  ({ AQA: `aqa-gcse-${subject}`, OCR: `ocr-gateway-gcse-${subject}`, Edexcel: `edexcel-gcse-${subject}`, WJEC: `wjec-gcse-${subject}` })[board]!
const find = (mod: any, id: string) => mod.QUALIFICATIONS.find((q: any) => q.id === id)
let problems = 0
const bad = (msg: string) => { problems++; console.log('PROBLEM:', msg) }

for (const qual of ['gcse-physics', 'gcse-biology', 'gcse-chemistry']) {
  const subject = qual.replace('gcse-', '')
  for (const board of ['AQA', 'Edexcel', 'OCR', 'WJEC']) {
    const id = dataId(board, subject)
    const oq = find(oldMod, id), nq = find(newMod, id)
    if (!oq || !nq) { bad(`${id}: missing in old or new data`); continue }
    const oldPoints = new Set<string>(oq.topics.flatMap((t: any) => t.points.map((p: any) => p.ref)))
    const oldTopics = new Set<string>(oq.topics.map((t: any) => t.ref))
    const newPoints = new Set<string>(nq.topics.flatMap((t: any) => t.points.map((p: any) => p.ref)))
    const newTopics = new Set<string>(nq.topics.map((t: any) => t.ref))
    const pm = map[qual]?.points[board] ?? {}, tm = map[qual]?.topics[board] ?? {}
    const tag = `${qual} ${board}`

    for (const r of oldPoints) if (!(r in pm)) bad(`${tag}: old point ${r} has no mapping entry`)
    for (const r of Object.keys(pm)) if (!oldPoints.has(r)) bad(`${tag}: mapping has ${r}, which is not an old point`)
    for (const [o, n] of Object.entries(pm)) if (n !== null && !newPoints.has(n)) bad(`${tag}: ${o} -> ${n}, which is not a current point`)
    for (const r of oldPoints) if (!titles[qual]?.[board]?.points?.[r]) bad(`${tag}: no old title for ${r}`)
    // Old Edexcel refs ("2.3") are also valid new refs, so the migration has a run-once guard
    // instead of relying on "old never equals new". Report the overlap so it is visible.
    const overlap = [...oldPoints].filter(r => newPoints.has(r))
    if (overlap.length && board !== 'Edexcel') bad(`${tag}: old refs also exist in the new data: ${overlap.join(', ')}`)

    for (const [o, n] of Object.entries(tm)) {
      if (!oldTopics.has(o)) bad(`${tag}: mapping has topic ${o}, which is not an old topic`)
      if (n !== null && !newTopics.has(n)) bad(`${tag}: topic ${o} -> ${n}, which is not a current topic`)
      if (newTopics.has(o)) bad(`${tag}: old topic ref ${o} also exists in the new data`)
    }
    // Old topics with no entry must keep a ref that still means the same thing in the new data
    for (const r of oldTopics) if (!(r in tm) && !newTopics.has(r)) bad(`${tag}: old topic ${r} unmapped and no longer exists`)
    if (board === 'Edexcel') for (const t of oq.topics) {
      const n = nq.topics.find((x: any) => x.ref === t.ref)
      if (n && !n.title.toLowerCase().includes(t.title.toLowerCase().split(/[ —-]/)[0])) console.log(`  note: ${tag} topic ${t.ref} "${t.title}" is now "${n.title}"`)
    }

    const unmapped = Object.entries(pm).filter(([, n]) => n === null).map(([o]) => o)
    console.log(`${tag.padEnd(22)} points mapped ${Object.keys(pm).length - unmapped.length}/${oldPoints.size}` +
      (unmapped.length ? ` | no equivalent: ${unmapped.join(', ')}` : '') +
      (overlap.length ? ` | ${overlap.length} old refs reused by the new spec` : '') +
      ` | topics cleared ${Object.values(tm).filter(v => v === null).length}`)
  }
}
console.log(problems ? `\n${problems} problem(s)` : '\nMapping is consistent with old and new data.')
process.exit(problems ? 1 : 0)
