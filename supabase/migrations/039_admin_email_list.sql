-- Admin-only export of teachers who ticked "happy to receive emails" in the welcome pop-up.
--
-- profiles.email is not filled in for most teachers, so the address comes from auth.users,
-- which the app can't read directly. This security-definer function joins the two, and
-- refuses anyone who isn't an admin (public.is_admin(), from 015). Only consenting
-- teachers (profiles.email_consent = true) are returned.
--
-- Reversible: supabase/rollbacks/039_admin_email_list_down.sql

create or replace function public.admin_consenting_emails()
returns table (email text, name text, signed_up timestamptz)
language plpgsql
security definer
stable
set search_path = public, auth
as $$
begin
  if not public.is_admin() then
    raise exception 'admins only' using errcode = '42501';
  end if;

  return query
    select coalesce(nullif(p.email, ''), u.email)::text, nullif(p.name, '')::text, p.created_at
    from public.profiles p
    left join auth.users u on u.id = p.id
    where p.email_consent = true
      and coalesce(nullif(p.email, ''), u.email) is not null
    order by p.created_at;
end;
$$;

revoke all on function public.admin_consenting_emails() from public, anon;
grant execute on function public.admin_consenting_emails() to authenticated;
