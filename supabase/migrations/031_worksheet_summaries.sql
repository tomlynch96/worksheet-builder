-- Lightweight worksheet list for the library and home pages.
--
-- Figure blocks hold their images inline as base64 (imageData) plus the
-- parametric diagram source, and every row also carries original_blocks.
-- Loading the library with select('*') downloaded all of that for every
-- sheet — tens of MB for a teacher with a few dozen illustrated sheets.
-- This returns the same rows without original_blocks and with the heavy
-- figure fields stripped; the editor fetches the full row when a sheet is
-- opened. SECURITY INVOKER, so the worksheets RLS policies still apply.
create or replace function public.my_worksheet_summaries(p_profile_id uuid)
returns setof jsonb
language sql
stable
security invoker
set search_path = public
as $$
  select (to_jsonb(w) - 'original_blocks' - 'blocks')
         || jsonb_build_object(
              'blocks',
              coalesce((
                select jsonb_agg(
                         case when b->>'type' = 'figure'
                              then b - 'imageData' - 'diagram'
                              else b end
                         order by ord)
                from jsonb_array_elements(w.blocks) with ordinality as t(b, ord)
              ), '[]'::jsonb)
            )
  from public.worksheets w
  where w.profile_id = p_profile_id
    and w.is_recall is distinct from true
  order by w.updated_at desc;
$$;

grant execute on function public.my_worksheet_summaries(uuid) to authenticated;
