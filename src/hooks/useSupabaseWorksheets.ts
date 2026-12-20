import { useState, useEffect, useCallback } from 'react'
import { supabase, isConfigured } from '../lib/supabase'
import type { Worksheet, HeaderBlock, OakContext } from '../types/worksheet'

export interface WorksheetEntry {
  id: string
  profile_id: string
  source: 'app' | 'mcp'
  needs_review: boolean
  title: string
  topic: string
  qualification_id: string | null
  spec_point: string | null
  exam_board: string
  tier: string
  block_count: number
  question_count: number
  rating: number | null
  annotation: string | null
  is_public: boolean
  attribution: 'anonymous' | 'named' | undefined
  publish_opt_out: boolean
  published_at: string | null
  author_name?: string  // populated when fetching public library
  created_at: string
  updated_at: string
  worksheet: Worksheet
}

const QUESTION_TYPES = new Set(['question', 'multiple_choice', 'cloze', 'labelled_diagram', 'match_them_up', 'order_steps'])

function rowToEntry(row: Record<string, unknown>): WorksheetEntry {
  const blocks = (row.blocks as unknown[]) ?? []
  return {
    id: row.id as string,
    profile_id: row.profile_id as string,
    source: row.source === 'mcp' ? 'mcp' : 'app',
    needs_review: (row.needs_review as boolean) ?? false,
    title: (row.title as string) || 'Untitled',
    topic: (row.topic as string) || '',
    qualification_id: (row.qualification_id as string) || null,
    spec_point: (row.spec_point as string) || null,
    exam_board: (row.exam_board as string) || 'AQA',
    tier: (row.tier as string) || 'higher',
    block_count: blocks.length,
    question_count: blocks.filter((b: unknown) => QUESTION_TYPES.has((b as { type: string }).type)).length,
    rating: (row.rating as number) ?? null,
    annotation: (row.annotation as string) ?? null,
    is_public: (row.is_public as boolean) ?? false,
    attribution: (row.attribution as 'anonymous' | 'named') ?? undefined,
    publish_opt_out: (row.publish_opt_out as boolean) ?? false,
    published_at: (row.published_at as string) ?? null,
    author_name: (row.author_name as string) ?? undefined,
    created_at: row.created_at as string,
    updated_at: row.updated_at as string,
    worksheet: {
      id: row.id as string,
      blocks: row.blocks as Worksheet['blocks'],
      oakContext: (row.oak_context as OakContext) ?? undefined,
    },
  }
}

/**
 * Pass `{ summary: true }` for list pages: entries then come without figure
 * images or original_blocks (which can run to MBs per sheet), so
 * `entry.worksheet` is NOT safe to open in the editor — use fetchFullWorksheet.
 *
 * Pass `{ list: false }` when the page only needs the fetch/save helpers: the
 * teacher's worksheet list is then not loaded at all. A full list load pulls
 * every sheet's inline images and is heavy enough to hit the database's
 * statement timeout, so only pages that really need full blocks should use it.
 */
export function useSupabaseWorksheets(profileId: string | null, opts?: { summary?: boolean; list?: boolean }) {
  const summary = opts?.summary ?? false
  const listEnabled = opts?.list ?? true
  const [entries, setEntries] = useState<WorksheetEntry[]>([])
  const [loading, setLoading] = useState(false)
  const [myCopies, setMyCopies] = useState<Record<string, string>>({})

  const load = useCallback(async () => {
    if (!profileId || !isConfigured || !listEnabled) return
    setLoading(true)
    let rows: Record<string, unknown>[] | null = null
    let fullLoad = !summary
    if (summary) {
      const { data, error } = await supabase.rpc('my_worksheet_summaries', { p_profile_id: profileId })
      if (!error) rows = data as Record<string, unknown>[]
      // Only fall back to the full load if the function isn't deployed yet.
      // Any other error (e.g. a statement timeout) must not trigger the much
      // heavier select('*'), or a struggling database gets hit even harder.
      else if (error.code === 'PGRST202') fullLoad = true
    }
    if (fullLoad) {
      // Full load (or fallback if the summary function isn't deployed yet)
      const { data } = await supabase
        .from('worksheets')
        .select('*')
        .eq('profile_id', profileId)
        .neq('is_recall', true)
        .order('updated_at', { ascending: false })
      rows = data as Record<string, unknown>[] | null
    }

    if (rows) setEntries(rows.map(r => rowToEntry(r)))
    setLoading(false)
  }, [profileId, summary, listEnabled])

  useEffect(() => { load() }, [load])

  async function save(worksheet: Worksheet, aiMeta?: { worksheetType: string; originalBlocks: import('../types/worksheet').Block[] }) {
    if (!profileId || !isConfigured) return
    const header = worksheet.blocks.find(b => b.type === 'header') as HeaderBlock | undefined
    const row: Record<string, unknown> = {
      id: worksheet.id,
      profile_id: profileId,
      title: header?.title || '',
      topic: header?.topic || '',
      qualification_id: header?.qualification || null,
      spec_point: header?.specPoint || null,
      exam_board: header?.examBoard || 'AQA',
      tier: header?.tier || 'higher',
      blocks: worksheet.blocks,
      oak_context: worksheet.oakContext ?? null,
    }

    // On the first save of an AI-generated worksheet, record the original blocks
    if (aiMeta) {
      row.ai_generated = true
      row.worksheet_type = aiMeta.worksheetType
      // Only set original_blocks if not already saved (use ignoreDuplicates via onConflict update)
    }

    const { data, error } = await supabase
      .from('worksheets')
      .upsert(row, {
        onConflict: 'id',
        // Don't overwrite original_blocks on subsequent saves
        ignoreDuplicates: false,
      })
      .select()
      .single()
    if (error) throw new Error(error.message)

    // Store original_blocks only if this worksheet has never been saved before
    if (aiMeta && data && !(data as Record<string, unknown>).original_blocks) {
      await supabase
        .from('worksheets')
        .update({ original_blocks: aiMeta.originalBlocks })
        .eq('id', worksheet.id)
        .is('original_blocks', null)
    }

    if (data) {
      const entry = rowToEntry(data as Record<string, unknown>)
      setEntries(prev => [entry, ...prev.filter(e => e.id !== entry.id)])
    }
  }

  async function annotate(id: string, rating: number | null, annotation: string) {
    if (!isConfigured) return
    await supabase
      .from('worksheets')
      .update({ rating, annotation })
      .eq('id', id)
    setEntries(prev => prev.map(e => e.id === id ? { ...e, rating, annotation } : e))
  }

  async function publish(id: string, attribution: 'anonymous' | 'named' | 'opt_out') {
    if (!isConfigured) return
    if (attribution === 'opt_out') {
      await supabase.from('worksheets').update({ publish_opt_out: true }).eq('id', id)
      setEntries(prev => prev.map(e => e.id === id ? { ...e, publish_opt_out: true } : e))
    } else {
      await supabase.from('worksheets').update({
        is_public: true,
        published_at: new Date().toISOString(),
        attribution,
      }).eq('id', id)
      setEntries(prev => prev.map(e => e.id === id ? { ...e, is_public: true, attribution } : e))
    }
  }

  async function unpublish(id: string) {
    if (!isConfigured) return
    await supabase.from('worksheets').update({
      is_public: false,
      published_at: null,
      attribution: null,
    }).eq('id', id)
    setEntries(prev => prev.map(e => e.id === id ? { ...e, is_public: false, attribution: undefined, published_at: null } : e))
  }

  const fetchPublic = useCallback(async (opts: {
    qualification_id?: string
    exam_board?: string
    spec_point?: string
    query?: string
    /** Skip figure images (list pages). Entries are then not safe to open/preview — fetch by id. */
    summary?: boolean
  }): Promise<WorksheetEntry[]> => {
    if (!isConfigured) return []
    if (opts.summary) {
      let sq = supabase
        .from('public_worksheet_summaries')
        .select('*')
        .order('published_at', { ascending: false })
        .limit(100)
      if (opts.qualification_id) sq = sq.eq('qualification_id', opts.qualification_id)
      if (opts.exam_board) sq = sq.eq('exam_board', opts.exam_board)
      if (opts.spec_point) sq = sq.eq('spec_point', opts.spec_point)
      if (opts.query) sq = sq.or(`title.ilike.%${opts.query}%,topic.ilike.%${opts.query}%,spec_point.ilike.%${opts.query}%`)
      const { data, error } = await sq
      // Fall through to the full query if the view isn't deployed yet
      if (!error && data) return (data as Record<string, unknown>[]).map(rowToEntry)
    }
    let q = supabase
      .from('worksheets')
      .select('*, profiles(name)')
      .eq('is_public', true)
      .order('published_at', { ascending: false })
      .limit(100)

    if (opts.qualification_id) q = q.eq('qualification_id', opts.qualification_id)
    if (opts.exam_board) q = q.eq('exam_board', opts.exam_board)
    if (opts.spec_point) q = q.eq('spec_point', opts.spec_point)
    if (opts.query) q = q.or(`title.ilike.%${opts.query}%,topic.ilike.%${opts.query}%,spec_point.ilike.%${opts.query}%`)

    const { data } = await q
    if (!data) return []
    return (data as Record<string, unknown>[]).map(row => {
      const profileData = row.profiles as { name: string } | null
      return {
        ...rowToEntry(row),
        author_name: row.attribution === 'named' ? (profileData?.name ?? 'Teacher') : undefined,
      }
    })
  }, [])

  async function enableShare(id: string): Promise<void> {
    if (!isConfigured) return
    await supabase.from('worksheets').update({ share_enabled: true }).eq('id', id)
    setEntries(prev => prev.map(e => e.id === id ? { ...e } : e))
  }

  // A share link opens for anyone once sharing is on, and always for the sheet's owner
  // (so links from the Claude connector work before the teacher chooses to share).
  const fetchByShareId = useCallback(async (id: string): Promise<WorksheetEntry | null> => {
    if (!isConfigured) return null
    const { data } = await supabase
      .from('worksheets')
      .select('*, profiles(name)')
      .eq('id', id)
      .maybeSingle()
    if (!data) return null
    const row = data as Record<string, unknown>
    const isOwner = !!profileId && row.profile_id === profileId
    if (!row.share_enabled && !isOwner) return null
    const profileData = row.profiles as { name: string } | null
    return { ...rowToEntry(row), author_name: row.attribution === 'named' ? (profileData?.name ?? 'Teacher') : undefined }
  }, [profileId])

  async function fetchPublicById(id: string): Promise<WorksheetEntry | null> {
    const { data } = await supabase
      .from('worksheets')
      .select('*, profiles(name)')
      .eq('id', id)
      .eq('is_public', true)
      .single()
    if (!data) return null
    const row = data as Record<string, unknown>
    const profileData = row.profiles as { name: string } | null
    return { ...rowToEntry(row), author_name: row.attribution === 'named' ? (profileData?.name ?? 'Teacher') : undefined }
  }

  async function copyToMyLibrary(
    publicWorksheetId: string,
    overrides?: { qualification_id?: string; exam_board?: string; spec_point?: string | null },
  ): Promise<WorksheetEntry | null> {
    if (!profileId || !isConfigured) return null
    const { data: src } = await supabase
      .from('worksheets')
      .select('*')
      .eq('id', publicWorksheetId)
      .single()
    if (!src) return null
    const newId = crypto.randomUUID()
    const copy = {
      ...(src as Record<string, unknown>),
      ...overrides,
      id: newId,
      profile_id: profileId,
      is_public: false,
      publish_opt_out: false,
      published_at: null,
      rating: null,
      annotation: null,
      original_blocks: (src as Record<string, unknown>).blocks,
      copied_from: publicWorksheetId,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }
    let { data, error } = await supabase.from('worksheets').insert(copy).select().single()
    if (error && /copied_from/.test(error.message)) {
      // Migration 035 not applied yet: copy without the link rather than fail
      const withoutLink: Record<string, unknown> = { ...copy }
      delete withoutLink.copied_from
      ;({ data, error } = await supabase.from('worksheets').insert(withoutLink).select().single())
    }
    if (error || !data) return null
    setMyCopies(prev => ({ ...prev, [publicWorksheetId]: (data as { id: string }).id }))
    const entry = rowToEntry(data as Record<string, unknown>)
    setEntries(prev => [entry, ...prev])
    return entry
  }

  /**
   * Which library sheets this teacher has already copied, as original id → id of
   * their newest copy. Light query: two uuid columns, no blocks.
   */
  const loadMyCopies = useCallback(async () => {
    if (!profileId || !isConfigured) return
    const { data, error } = await supabase
      .from('worksheets')
      .select('id, copied_from')
      .eq('profile_id', profileId)
      .not('copied_from', 'is', null)
      .order('created_at', { ascending: true })
    if (error || !data) return // e.g. migration 035 not applied yet
    const map: Record<string, string> = {}
    for (const r of data as { id: string; copied_from: string }[]) map[r.copied_from] = r.id
    setMyCopies(map)
  }, [profileId])

  async function remove(id: string) {
    if (!profileId || !isConfigured) return
    await supabase.from('worksheets').delete().eq('id', id)
    setEntries(prev => prev.filter(e => e.id !== id))
    setMyCopies(prev => Object.fromEntries(Object.entries(prev).filter(([, copyId]) => copyId !== id)))
  }

  async function fetchById(id: string): Promise<WorksheetEntry | null> {
    if (!isConfigured) return null
    const { data } = await supabase.from('worksheets').select('*').eq('id', id).single()
    if (!data) return null
    return rowToEntry(data as Record<string, unknown>)
  }

  /** Full worksheet (images included) for opening in the editor. */
  async function fetchFullWorksheet(id: string): Promise<Worksheet | null> {
    if (!isConfigured) return null
    // Only the columns the worksheet needs: skips original_blocks, which can be as heavy as blocks
    const { data } = await supabase.from('worksheets').select('id, blocks, oak_context').eq('id', id).single()
    if (!data) return null
    const row = data as Record<string, unknown>
    return {
      id: row.id as string,
      blocks: row.blocks as Worksheet['blocks'],
      oakContext: (row.oak_context as OakContext) ?? undefined,
    }
  }

  return { entries, loading, fetchFullWorksheet, save, annotate, publish, unpublish, enableShare, fetchPublic, fetchPublicById, fetchByShareId, copyToMyLibrary, myCopies, loadMyCopies, remove, reload: load, fetchById }
}
