-- Rollback for 036_marking_fixes.sql. Roll the app back first.
-- shuffle_version and answers are deliberately kept: without shuffle_version, papers
-- printed since 036 would be marked against the wrong key.
drop function if exists public.worksheet_marking_counts(uuid[]);
drop function if exists public.get_quiz_for_marking(uuid);
drop policy if exists "public: read mc_quizzes by id" on public.mc_quizzes;
create policy "public: read mc_quizzes by id" on public.mc_quizzes for select using (true);
