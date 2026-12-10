-- Lightweight public library search (see 031 for the why).
-- Public worksheets without original_blocks and with figure images/diagram
-- source stripped, plus the author's name when attribution is 'named'.
-- security_invoker so the worksheets/profiles RLS policies still apply.
create or replace view public.public_worksheet_summaries
with (security_invoker = true) as
select
  w.id, w.profile_id, w.source, w.needs_review, w.title, w.topic,
  w.qualification_id, w.spec_point, w.exam_board, w.tier,
  w.rating, w.annotation, w.is_public, w.attribution, w.publish_opt_out,
  w.published_at, w.created_at, w.updated_at, w.oak_context,
  case when w.attribution = 'named' then coalesce(p.name, 'Teacher') end as author_name,
  coalesce((
    select jsonb_agg(
             case when b->>'type' = 'figure'
                  then b - 'imageData' - 'diagram'
                  else b end
             order by ord)
    from jsonb_array_elements(w.blocks) with ordinality as t(b, ord)
  ), '[]'::jsonb) as blocks
from public.worksheets w
left join public.profiles p on p.id = w.profile_id
where w.is_public = true;

grant select on public.public_worksheet_summaries to authenticated;
