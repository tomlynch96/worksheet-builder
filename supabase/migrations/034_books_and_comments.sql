-- Study books and worksheet comments
--
--   concept_sheets      which worksheet is a teacher's master sheet for a concept
--                       (src/data/concepts-*.ts), so one sheet fills every board's book
--   worksheet_comments  notes a teacher pins to a worksheet (or one block of it) for
--                       Claude to pick up through the connector and act on
--   worksheet_versions  a copy of a sheet's blocks taken before Claude amends it, so
--                       any change from Claude can be undone
--
-- Additive only: no existing table or row changes.
-- Reversible: supabase/rollbacks/034_books_and_comments_down.sql

-- ── concept_sheets ───────────────────────────────────────────────────────────
create table if not exists public.concept_sheets (
  id               uuid primary key default gen_random_uuid(),
  profile_id       uuid not null references public.profiles(id) on delete cascade,
  qualification_id text not null,                 -- course of the concept map, e.g. 'alevel-physics'
  concept_id       text not null,                 -- e.g. 'CAP.EXP'
  worksheet_id     uuid not null references public.worksheets(id) on delete cascade,
  role             text not null default 'master' check (role in ('master', 'variant')),
  boards           text[] not null default '{}',  -- variant only: the boards it replaces the master for
  created_at       timestamptz not null default now(),
  unique (profile_id, qualification_id, concept_id, worksheet_id)
);
-- One master per concept per teacher.
create unique index if not exists concept_sheets_one_master
  on public.concept_sheets (profile_id, qualification_id, concept_id) where role = 'master';
create index if not exists concept_sheets_worksheet on public.concept_sheets (worksheet_id);

alter table public.concept_sheets enable row level security;
create policy "owner: all on concept_sheets"
  on public.concept_sheets for all
  using (profile_id = auth.uid()) with check (profile_id = auth.uid());

-- ── worksheet_comments ──────────────────────────────────────────────────────
create table if not exists public.worksheet_comments (
  id            uuid primary key default gen_random_uuid(),
  worksheet_id  uuid not null references public.worksheets(id) on delete cascade,
  profile_id    uuid not null references public.profiles(id) on delete cascade,
  block_id      text,                              -- null = about the whole sheet
  body          text not null check (length(body) between 1 and 4000),
  status        text not null default 'open' check (status in ('open', 'resolved')),
  reply         text,                              -- what was done, from Claude or the teacher
  resolved_by   text check (resolved_by in ('teacher', 'claude')),
  created_at    timestamptz not null default now(),
  resolved_at   timestamptz
);
create index if not exists worksheet_comments_open
  on public.worksheet_comments (profile_id, worksheet_id) where status = 'open';
create index if not exists worksheet_comments_worksheet on public.worksheet_comments (worksheet_id);

alter table public.worksheet_comments enable row level security;
create policy "owner: all on worksheet_comments"
  on public.worksheet_comments for all
  using (profile_id = auth.uid()) with check (profile_id = auth.uid());

-- ── worksheet_versions ──────────────────────────────────────────────────────
create table if not exists public.worksheet_versions (
  id            uuid primary key default gen_random_uuid(),
  worksheet_id  uuid not null references public.worksheets(id) on delete cascade,
  profile_id    uuid not null references public.profiles(id) on delete cascade,
  blocks        jsonb not null,                    -- the sheet as it was before the change
  original_blocks jsonb,                           -- its AI baseline before the change (Claude's change moves it)
  reason        text not null default 'claude_amend',
  note          text,                              -- Claude's summary of the change it was about to make
  created_at    timestamptz not null default now()
);
create index if not exists worksheet_versions_worksheet on public.worksheet_versions (worksheet_id, created_at desc);

alter table public.worksheet_versions enable row level security;
create policy "owner: read worksheet_versions"
  on public.worksheet_versions for select using (profile_id = auth.uid());
create policy "owner: delete worksheet_versions"
  on public.worksheet_versions for delete using (profile_id = auth.uid());

-- Sheets Claude has changed since the teacher last looked. Set by the connector,
-- cleared when the teacher opens the sheet on the site.
alter table public.worksheets
  add column if not exists claude_amended_at timestamptz;
