-- Remember which library sheet a teacher's copy came from.
--
-- copyToMyLibrary used to give the copy a fresh id and keep no link back,
-- so the public library and share pages couldn't tell a teacher they had
-- already copied a sheet. copied_from points at the original; it is set
-- to null if the original is deleted. Copies made before this migration
-- have no link and so show as not copied.
alter table public.worksheets
  add column if not exists copied_from uuid references public.worksheets(id) on delete set null;

create index if not exists worksheets_profile_copied_from_idx
  on public.worksheets (profile_id, copied_from)
  where copied_from is not null;
