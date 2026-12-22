-- Rollback for 037_open_mcp_connector.sql: admins only again.
-- Also set ADMIN_ONLY = true in api/mcp.ts so existing non-admin tokens stop working.
drop policy if exists "owner: create own mcp tokens" on public.mcp_tokens;
create policy "owner: create own mcp tokens"
  on public.mcp_tokens for insert
  with check (profile_id = auth.uid() and public.is_admin());
