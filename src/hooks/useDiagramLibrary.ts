import { useCallback, useState } from 'react'
import { supabase, isConfigured } from '../lib/supabase'
import type { DiagramVariable, LibraryDiagram } from '../types/diagram'
import type { Block, FigureBlock, HeaderBlock } from '../types/worksheet'

// Sheet details a shared diagram is tagged with
export interface DiagramTags {
  topic?: string
  specPoint?: string
  examBoard?: string
  qualification?: string
}

export interface DiagramSearch {
  text?: string
  specPoint?: string
  topic?: string
}

export interface NewLibraryDiagram {
  title: string
  description: string
  template: string
  variables: DiagramVariable[]
  specPoints: string[]
  topics: string[]
  examBoard?: string
  qualification?: string
  prompts: string[]
  parentId?: string
}

// PostgREST .or() filters are comma/paren delimited — keep user text out of the syntax
const clean = (s: string) => s.replace(/[,()%*\\"]/g, ' ').trim()

// Shared by the diagram studio and the custom-worksheet generator
export async function saveLibraryDiagram(profileId: string, d: NewLibraryDiagram): Promise<string | null> {
  if (!isConfigured || !profileId) return null
  const { data, error } = await supabase.from('diagrams').insert({
    profile_id: profileId,
    title: d.title,
    description: d.description,
    svg_template: d.template,
    variables: d.variables,
    spec_points: d.specPoints,
    topics: d.topics,
    exam_board: d.examBoard ?? null,
    qualification: d.qualification ?? null,
    prompts: d.prompts,
    parent_id: d.parentId ?? null,
  }).select('id').single()
  if (error) { console.error('[diagrams] save failed:', error.message); return null }
  return (data as { id: string }).id
}

// "Figure 1: A wave on water" → "A wave on water"
export const captionTitle = (caption: string) => caption.replace(/^\s*fig(ure)?\.?\s*\d+\s*[:.\-–—]?\s*/i, '').trim()

// Library row for a figure's diagram, tagged with the sheet's spec point
export function libraryDiagramFor(block: FigureBlock, header?: DiagramTags): NewLibraryDiagram | null {
  const diagram = block.diagram
  if (!diagram) return null
  return {
    title: diagram.title?.trim() || captionTitle(block.caption) || header?.topic || 'Diagram',
    description: diagram.description?.trim() ?? '',
    template: diagram.template,
    variables: diagram.variables,
    specPoints: header?.specPoint ? [header.specPoint] : [],
    topics: diagram.topics?.length ? diagram.topics : header?.topic ? [header.topic] : [],
    examBoard: header?.examBoard,
    qualification: header?.qualification,
    prompts: diagram.prompts ?? [],
  }
}

// Publishing a sheet shares the diagrams on it that aren't in the library yet
// (e.g. ones Claude drew through the connector, or from an uploaded JSON).
// Reuses the teacher's existing row when the same drawing is already there,
// so republishing or copying a sheet doesn't duplicate it.
// Returns figure block id → library id for each figure that was shared.
export async function shareSheetDiagrams(profileId: string, blocks: Block[]): Promise<Map<string, string>> {
  const shared = new Map<string, string>()
  if (!isConfigured || !profileId) return shared
  const header = blocks.find(b => b.type === 'header') as HeaderBlock | undefined
  const figures = blocks.filter((b): b is FigureBlock => b.type === 'figure' && !!b.diagram && !b.diagram.libraryId)
  if (!figures.length) return shared
  // The teacher's drawings already in the library (templates are too long to filter on in a URL)
  let mine = supabase.from('diagrams').select('id, svg_template').eq('profile_id', profileId)
  if (header?.specPoint) mine = mine.contains('spec_points', [header.specPoint])
  const { data: existing } = await mine.limit(200)
  const byTemplate = new Map(((existing ?? []) as { id: string; svg_template: string }[]).map(d => [d.svg_template, d.id]))
  for (const fig of figures) {
    const row = libraryDiagramFor(fig, header)
    if (!row) continue
    const id = byTemplate.get(row.template) ?? await saveLibraryDiagram(profileId, row)
    if (!id) continue
    byTemplate.set(row.template, id)
    shared.set(fig.id, id)
  }
  return shared
}

export function useDiagramLibrary(profileId?: string) {
  const [results, setResults] = useState<LibraryDiagram[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const search = useCallback(async ({ text, specPoint, topic }: DiagramSearch) => {
    if (!isConfigured) return
    setLoading(true)
    setError(null)
    let q = supabase.from('diagrams').select('*').order('use_count', { ascending: false }).limit(30)
    if (specPoint) q = q.contains('spec_points', [specPoint])
    if (topic) q = q.contains('topics', [topic])
    const t = text ? clean(text) : ''
    if (t) q = q.or(`title.ilike.%${t}%,description.ilike.%${t}%`)
    const { data, error: err } = await q
    if (err) setError(err.message)
    setResults((data as LibraryDiagram[]) ?? [])
    setLoading(false)
  }, [])

  const save = useCallback(
    async (d: NewLibraryDiagram) => profileId ? saveLibraryDiagram(profileId, d) : null,
    [profileId],
  )

  const recordUse = useCallback(async (id: string) => {
    if (!isConfigured) return
    await supabase.rpc('increment_diagram_use', { diagram_id: id })
  }, [])

  return { results, loading, error, search, save, recordUse }
}
