-- Waitlists for things that are coming soon (first: the Paper Physics workbook).
-- One row per teacher per product. Teachers add and see only their own row;
-- admins see everyone on the admin page.

create table if not exists public.waitlist (
  id          uuid primary key default gen_random_uuid(),
  product     text not null,
  profile_id  uuid not null references public.profiles(id) on delete cascade,
  email       text,
  created_at  timestamptz not null default now(),
  unique (product, profile_id)
);

alter table public.waitlist enable row level security;

drop policy if exists "waitlist: join" on public.waitlist;
create policy "waitlist: join"
  on public.waitlist for insert to authenticated
  with check (profile_id = auth.uid());

drop policy if exists "waitlist: read own" on public.waitlist;
create policy "waitlist: read own"
  on public.waitlist for select to authenticated
  using (profile_id = auth.uid() or public.is_admin());

drop policy if exists "waitlist: leave" on public.waitlist;
create policy "waitlist: leave"
  on public.waitlist for delete to authenticated
  using (profile_id = auth.uid());
