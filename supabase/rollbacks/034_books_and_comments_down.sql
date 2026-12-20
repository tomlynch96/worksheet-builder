-- Rollback for 034_books_and_comments.sql
alter table public.worksheets drop column if exists claude_amended_at;
drop table if exists public.worksheet_versions;
drop table if exists public.worksheet_comments;
drop table if exists public.concept_sheets;
