import { alevelPhysicsConcepts } from './concepts-alevel-physics'
import { getSpecTopics } from './qualifications'
import type { SpecTopic } from './specs'

// Board-neutral concepts: the layer that lets one worksheet serve every exam board.
// A concept lists the spec refs it covers on each board; a board's study book is that
// board's spec order filled with one master worksheet per concept.

export type ConceptBoard = 'AQA' | 'OCR' | 'Edexcel' | 'WJEC'
export const CONCEPT_BOARDS: ConceptBoard[] = ['AQA', 'OCR', 'Edexcel', 'WJEC']

export interface Concept {
  id: string
  title: string
  domain: string
  /** Spec refs per board, in our own ref format (as in specs-*.ts). */
  refs: Partial<Record<ConceptBoard, string[]>>
  /** Boards that cover this concept at a reduced depth. */
  partial?: ConceptBoard[]
  kind: 'topic' | 'practical'
  related?: string[]
  note?: string
}

/** Courses that have a concept map. */
const CONCEPTS: Record<string, Concept[]> = {
  'alevel-physics': alevelPhysicsConcepts,
}

export function getConcepts(qualificationId: string): Concept[] | null {
  return CONCEPTS[qualificationId] ?? null
}

export function hasConcepts(qualificationId: string | null | undefined): boolean {
  return !!qualificationId && qualificationId in CONCEPTS
}

/** True when a ref sits in an optional part of the spec (a student studies one option). */
export function isOptionRef(board: string, ref: string): boolean {
  if (board === 'AQA') return /^3\.(9|1[0-3])\./.test(ref)
  if (board === 'WJEC') return /^4[A-D]/.test(ref)
  return false
}

export type BoardStatus = 'core' | 'partial' | 'option' | 'none'

export function boardStatus(c: Concept, board: ConceptBoard): BoardStatus {
  const refs = c.refs[board]
  if (!refs?.length) return 'none'
  if (refs.every(r => isOptionRef(board, r))) return 'option'
  return c.partial?.includes(board) ? 'partial' : 'core'
}

/** Boards whose compulsory content includes the concept. */
export function coreBoards(c: Concept): ConceptBoard[] {
  return CONCEPT_BOARDS.filter(b => { const s = boardStatus(c, b); return s === 'core' || s === 'partial' })
}

/** The topic part of a lettered ref: "4.4.1(a)" → "4.4.1", "4A(b(i))" → "4A". */
const topicPart = (ref: string) => ref.replace(/\(.*$/, '')

/**
 * Does a worksheet filed on `specPoint` sit on this concept ref? Matches the ref itself,
 * or a lettered outcome inside a ref that is a whole topic (OCR subsections, some WJEC
 * topics), or a topic ref for a lettered concept ref.
 */
export function refMatches(conceptRef: string, specPoint: string): boolean {
  if (conceptRef === specPoint) return true
  if (!conceptRef.includes('(') && topicPart(specPoint) === conceptRef) return true
  return false
}

/** Concepts whose refs on this board include the spec point. */
export function conceptsForSpecPoint(qualificationId: string, board: string, specPoint: string): Concept[] {
  const list = getConcepts(qualificationId)
  if (!list || !CONCEPT_BOARDS.includes(board as ConceptBoard)) return []
  return list.filter(c => c.refs[board as ConceptBoard]?.some(r => refMatches(r, specPoint)))
}

/** A concept's refs on a board, with the spec text for each. */
export function conceptRefDetails(qualificationId: string, board: ConceptBoard, c: Concept): { ref: string; title: string }[] {
  const topics = getSpecTopics(qualificationId, board) ?? []
  return (c.refs[board] ?? []).map(ref => ({ ref, title: specTitle(topics, ref) ?? '' }))
}

function specTitle(topics: SpecTopic[], ref: string): string | undefined {
  for (const t of topics) {
    if (t.ref === ref) return t.title
    const p = t.points.find(p => p.ref === ref)
    if (p) return p.title
  }
  return undefined
}

export interface BookChapter {
  topic: SpecTopic
  concepts: Concept[]
}

/**
 * A board's study book: its spec topics in order, each holding the concepts that first
 * appear there. A concept with refs in several topics sits in the earliest one only, so
 * it is printed once. `option` picks the board option to include (e.g. "3.9" for AQA
 * astrophysics, "4B" for WJEC medical physics); other options are left out.
 */
export function bookChapters(qualificationId: string, board: ConceptBoard, opts: { option?: string | null; practicals?: boolean } = {}): BookChapter[] {
  const concepts = getConcepts(qualificationId) ?? []
  const topics = getSpecTopics(qualificationId, board) ?? []
  const placed = new Set<string>()
  const chapters: BookChapter[] = []
  const inOption = (ref: string) => !isOptionRef(board, ref) || (!!opts.option && ref.startsWith(opts.option))
  for (const topic of topics) {
    const refsHere = new Set([topic.ref, ...topic.points.map(p => p.ref)])
    const here = concepts.filter(c => {
      if (placed.has(c.id)) return false
      if (c.kind === 'practical' && opts.practicals === false) return false
      return (c.refs[board] ?? []).some(r => inOption(r) && [...refsHere].some(h => refMatches(r, h) || refMatches(h, r)))
    })
    here.forEach(c => placed.add(c.id))
    if (here.length) chapters.push({ topic, concepts: here })
  }
  return chapters
}

/** The options a board offers, for the book picker. */
export function boardOptions(qualificationId: string, board: ConceptBoard): { prefix: string; title: string }[] {
  const topics = getSpecTopics(qualificationId, board) ?? []
  const seen = new Map<string, string>()
  for (const t of topics) {
    if (!isOptionRef(board, t.ref)) continue
    const prefix = board === 'AQA' ? t.ref.split('.').slice(0, 2).join('.') + '.' : t.ref.slice(0, 2)
    const title = board === 'WJEC' ? (t.title.split('·')[1] ?? t.title).trim() : t.title.split(/\s[(·]/)[0]
    if (!seen.has(prefix)) seen.set(prefix, title)
  }
  return [...seen].map(([prefix, title]) => ({ prefix, title }))
}
