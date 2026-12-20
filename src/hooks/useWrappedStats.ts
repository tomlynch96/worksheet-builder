import { useEffect, useState } from 'react'
import { supabase, isConfigured } from '../lib/supabase'
import { getOffering } from '../data/qualifications'

// Stats for "The Worksheet Project Wrapped": a once-a-year look back at how a teacher
// used the platform. Everything is worked out from the teacher's own rows (RLS already
// scopes worksheets and worksheet_edits to them), so no extra tables are needed.

export const BLOCK_NAMES: Record<string, string> = {
  question: 'Question',
  multiple_choice: 'Multiple Choice',
  worked_example: 'Worked Example',
  information: 'Information',
  match_them_up: 'Match Them Up',
  cloze: 'Cloze Activity',
  labelled_diagram: 'Labelled Diagram',
  order_steps: 'Order the Steps',
  figure: 'Figure',
  data: 'Data / Graph',
  numerical_answers: 'Numerical Answers',
}

// Blocks that are page furniture rather than a teaching choice
const IGNORED_BLOCKS = new Set(['header', 'instructions', 'spacer'])

export interface WrappedStats {
  year: number
  /** true when nothing was made this year, so the stats cover all time instead */
  allTime: boolean
  totalSheets: number
  totalQuestions: number
  subject: {
    name: string            // "Physics"
    sheets: number
    share: number           // 0–1 of all sheets
    questions: number
    topQualification: string | null  // "AQA GCSE Physics"
    topTopic: string | null
    runnerUp: { name: string; sheets: number } | null
  } | null
  block: {
    type: string
    name: string
    count: number
    share: number           // 0–1 of all teaching blocks
    perSheet: number
    sheetsWithIt: number
    runnerUp: { name: string; count: number } | null
    distinctTypes: number
  } | null
  secrets: {
    kept: number            // sheets not in the public library
    shared: number
    optedOut: number        // explicitly chose "keep private"
    rate: number            // 0–1 kept
    verdict: 'vault' | 'selective' | 'open_book'
  }
  ai: {
    aiSheets: number
    editedSheets: number
    editRate: number        // 0–1
    totalChanges: number
    avgChanges: number      // per edited sheet
    stemsEdited: number
    verdict: 'none' | 'trusting' | 'verify' | 'red_pen'
  }
}

interface SheetRow {
  id: string
  qualification_id: string | null
  exam_board: string | null
  topic: string | null
  blocks: { type: string }[] | null
  is_public: boolean | null
  publish_opt_out: boolean | null
  ai_generated: boolean | null
  source: string | null
  created_at: string
}

interface EditRow {
  worksheet_id: string
  blocks_added: number
  blocks_removed: number
  blocks_modified: number
  stems_edited: number
}

const QUESTION_TYPES = new Set(['question', 'multiple_choice', 'cloze', 'labelled_diagram', 'match_them_up', 'order_steps'])

function subjectOf(qualId: string | null): string {
  if (!qualId) return 'Science'
  const id = qualId.toLowerCase()
  if (id.includes('combined')) return 'Combined Science'
  if (id.includes('physics')) return 'Physics'
  if (id.includes('chem')) return 'Chemistry'
  if (id.includes('bio')) return 'Biology'
  return getOffering(qualId)?.shortLabel ?? 'Science'
}

function ranked(counts: Map<string, number>): [string, number][] {
  return [...counts.entries()].sort((a, b) => b[1] - a[1])
}

function bump(map: Map<string, number>, key: string, by = 1) {
  map.set(key, (map.get(key) ?? 0) + by)
}

export function computeWrapped(allSheets: SheetRow[], edits: EditRow[], year: number): WrappedStats {
  const thisYear = allSheets.filter(s => new Date(s.created_at).getFullYear() === year)
  const allTime = thisYear.length === 0
  const sheets = allTime ? allSheets : thisYear

  // ── Subject ────────────────────────────────────────────────────────────
  const subjectCounts = new Map<string, number>()
  for (const s of sheets) bump(subjectCounts, subjectOf(s.qualification_id))
  const subjectRank = ranked(subjectCounts)
  let subject: WrappedStats['subject'] = null
  if (subjectRank.length) {
    const [name, count] = subjectRank[0]
    const inSubject = sheets.filter(s => subjectOf(s.qualification_id) === name)
    const quals = new Map<string, number>()
    const topics = new Map<string, number>()
    let questions = 0
    for (const s of inSubject) {
      const offering = s.qualification_id ? getOffering(s.qualification_id) : undefined
      if (offering) bump(quals, `${s.exam_board ?? ''} ${offering.shortLabel}`.trim())
      if (s.topic?.trim()) bump(topics, s.topic.trim())
      questions += (s.blocks ?? []).filter(b => QUESTION_TYPES.has(b.type)).length
    }
    subject = {
      name,
      sheets: count,
      share: count / sheets.length,
      questions,
      topQualification: ranked(quals)[0]?.[0] ?? null,
      topTopic: ranked(topics)[0]?.[0] ?? null,
      runnerUp: subjectRank[1] ? { name: subjectRank[1][0], sheets: subjectRank[1][1] } : null,
    }
  }

  // ── Block type ─────────────────────────────────────────────────────────
  const blockCounts = new Map<string, number>()
  const sheetsWith = new Map<string, number>()
  let teachingBlocks = 0
  for (const s of sheets) {
    const seen = new Set<string>()
    for (const b of s.blocks ?? []) {
      if (IGNORED_BLOCKS.has(b.type)) continue
      teachingBlocks++
      bump(blockCounts, b.type)
      seen.add(b.type)
    }
    for (const t of seen) bump(sheetsWith, t)
  }
  const blockRank = ranked(blockCounts)
  let block: WrappedStats['block'] = null
  if (blockRank.length) {
    const [type, count] = blockRank[0]
    block = {
      type,
      name: BLOCK_NAMES[type] ?? type,
      count,
      share: count / teachingBlocks,
      perSheet: count / sheets.length,
      sheetsWithIt: sheetsWith.get(type) ?? 0,
      runnerUp: blockRank[1] ? { name: BLOCK_NAMES[blockRank[1][0]] ?? blockRank[1][0], count: blockRank[1][1] } : null,
      distinctTypes: blockRank.length,
    }
  }

  // ── Secrets (how often they don't share) ───────────────────────────────
  const shared = sheets.filter(s => s.is_public).length
  const kept = sheets.length - shared
  const rate = sheets.length ? kept / sheets.length : 0
  const secrets: WrappedStats['secrets'] = {
    kept,
    shared,
    optedOut: sheets.filter(s => !s.is_public && s.publish_opt_out).length,
    rate,
    verdict: rate >= 0.8 ? 'vault' : rate >= 0.5 ? 'selective' : 'open_book',
  }

  // ── AI trust (how much they edit what AI gives them) ───────────────────
  const editsById = new Map(edits.map(e => [e.worksheet_id, e]))
  const aiSheets = sheets.filter(s => s.ai_generated || s.source === 'mcp')
  let editedSheets = 0
  let totalChanges = 0
  let stemsEdited = 0
  for (const s of aiSheets) {
    const e = editsById.get(s.id)
    if (!e) continue
    const changes = (e.blocks_added ?? 0) + (e.blocks_removed ?? 0) + (e.blocks_modified ?? 0)
    if (changes > 0) {
      editedSheets++
      totalChanges += changes
      stemsEdited += e.stems_edited ?? 0
    }
  }
  const editRate = aiSheets.length ? editedSheets / aiSheets.length : 0
  const ai: WrappedStats['ai'] = {
    aiSheets: aiSheets.length,
    editedSheets,
    editRate,
    totalChanges,
    avgChanges: editedSheets ? totalChanges / editedSheets : 0,
    stemsEdited,
    verdict: aiSheets.length === 0 ? 'none' : editRate < 0.25 ? 'trusting' : editRate < 0.7 ? 'verify' : 'red_pen',
  }

  return {
    year,
    allTime,
    totalSheets: sheets.length,
    totalQuestions: sheets.reduce((n, s) => n + (s.blocks ?? []).filter(b => QUESTION_TYPES.has(b.type)).length, 0),
    subject,
    block,
    secrets,
    ai,
  }
}

export function useWrappedStats(profileId: string | null) {
  const [result, setResult] = useState<{ profileId: string; stats: WrappedStats | null } | null>(null)
  const enabled = !!profileId && isConfigured

  useEffect(() => {
    if (!profileId || !isConfigured) return
    let cancelled = false
    ;(async () => {
      const [sheetRes, editRes] = await Promise.all([
        // Summaries strip inline figure images and original_blocks, which can
        // run to MBs per sheet; Wrapped only needs block types and metadata.
        supabase.rpc('my_worksheet_summaries', { p_profile_id: profileId }),
        supabase
          .from('worksheet_edits')
          .select('worksheet_id, blocks_added, blocks_removed, blocks_modified, stems_edited')
          .eq('profile_id', profileId),
      ])
      if (cancelled) return
      const sheets = (sheetRes.data ?? []) as SheetRow[]
      const edits = (editRes.data ?? []) as EditRow[]
      setResult({ profileId, stats: sheets.length ? computeWrapped(sheets, edits, new Date().getFullYear()) : null })
    })()
    return () => { cancelled = true }
  }, [profileId])

  const current = result && result.profileId === profileId ? result : null
  return { stats: current?.stats ?? null, loading: enabled && !current }
}
