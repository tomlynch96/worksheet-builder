-- Follow-up marking: close the open read on quizzes, and record more per scan.
-- Apply BEFORE deploying the matching app code, which writes the new columns.
-- The previous app version keeps working against this schema, except that marking
-- needs a login.

-- Which shuffle a quiz's versions were printed with. Existing quizzes (and any made by
-- the previous app version) stay on 1, so papers already printed still match their key.
alter table public.mc_quizzes add column if not exists shuffle_version smallint not null default 1;

-- The letters read off each sheet, in printed order: '' blank, 'AC' two bubbles filled.
-- Lets a teacher correct a misread bubble and lets a fixed answer key re-mark old scans.
alter table public.quiz_scans add column if not exists answers jsonb;

-- 023 let anyone holding the public key list every teacher's quizzes with their answers.
-- Owners keep their own policy; anyone else marking goes through the function below.
drop policy if exists "public: read mc_quizzes by id" on public.mc_quizzes;

-- One quiz, by its exact id, for a signed-in teacher marking a colleague's sheets.
-- Login matters because the QR code carrying the id is printed on the pupils' sheets.
create or replace function public.get_quiz_for_marking(p_quiz_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select to_jsonb(q) - 'source_file_path' - 'source_file_name' - 'source_file_type'
  from public.mc_quizzes q
  where q.id = p_quiz_id and auth.uid() is not null;
$$;
revoke all on function public.get_quiz_for_marking(uuid) from public, anon;
grant execute on function public.get_quiz_for_marking(uuid) to authenticated;

-- How much classroom marking stands behind a worksheet: counts only, never scores, so a
-- public sheet reveals nothing about how a class did. Quizzes made from a teacher's copy
-- count towards the original as well.
create or replace function public.worksheet_marking_counts(p_worksheet_ids uuid[])
returns table (worksheet_id uuid, sheets_marked bigint, teachers bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select w.id, count(s.id), count(distinct s.profile_id)
  from public.worksheets w
  join public.worksheets src on src.id = w.id or src.copied_from = w.id
  join public.mc_quizzes q on q.worksheet_id = src.id
  join public.quiz_scans s on s.quiz_id = q.id
  where w.id = any (p_worksheet_ids)
    and (w.is_public or w.profile_id = auth.uid())
  group by w.id;
$$;
revoke all on function public.worksheet_marking_counts(uuid[]) from public, anon;
grant execute on function public.worksheet_marking_counts(uuid[]) to authenticated;

create index if not exists quiz_scans_quiz_id_idx on public.quiz_scans (quiz_id);
create index if not exists mc_quizzes_worksheet_id_idx on public.mc_quizzes (worksheet_id);
create index if not exists worksheets_copied_from_idx on public.worksheets (copied_from) where copied_from is not null;
