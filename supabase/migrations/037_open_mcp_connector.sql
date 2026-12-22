-- Open the Claude connector to every teacher (it was admin-only while trialled).
-- Lets any signed-in teacher create a personal token for their own profile.
-- Safe to apply before or after deploying the matching app code.
-- Reversible: supabase/rollbacks/037_open_mcp_connector_down.sql
drop policy if exists "owner: create own mcp tokens" on public.mcp_tokens;
create policy "owner: create own mcp tokens"
  on public.mcp_tokens for insert
  with check (profile_id = auth.uid());
