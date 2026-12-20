// Concept lookups for the book tools. Mirrors the helpers in src/data/concepts.ts
// (api/ can't import src/data); the data itself is generated from there.
import { CONCEPT_COURSES, type BoardBook, type Concept, type ConceptCourse } from './concepts.generated.js'

export type { BoardBook, Concept, ConceptCourse }
export const CONCEPT_BOARDS = ['AQA', 'OCR', 'Edexcel', 'WJEC']

export function conceptCourse(id: string): ConceptCourse | undefined {
  return CONCEPT_COURSES.find(c => c.id === id)
}

export function findConcept(id: string): { course: ConceptCourse; concept: Concept } | undefined {
  for (const course of CONCEPT_COURSES) {
    const concept = course.concepts.find(c => c.id === id)
    if (concept) return { course, concept }
  }
  return undefined
}

export function isOptionRef(board: string, ref: string): boolean {
  if (board === 'AQA') return /^3\.(9|1[0-3])\./.test(ref)
  if (board === 'WJEC') return /^4[A-D]/.test(ref)
  return false
}

export type BoardStatus = 'core' | 'partial' | 'option' | 'none'

export function boardStatus(c: Concept, board: string): BoardStatus {
  const refs = c.refs[board]
  if (!refs?.length) return 'none'
  if (refs.every(r => isOptionRef(board, r))) return 'option'
  return c.partial?.includes(board) ? 'partial' : 'core'
}

export function coreBoards(c: Concept): string[] {
  return CONCEPT_BOARDS.filter(b => ['core', 'partial'].includes(boardStatus(c, b)))
}

const topicPart = (ref: string) => ref.replace(/\(.*$/, '')

export function refMatches(conceptRef: string, specPoint: string): boolean {
  return conceptRef === specPoint || (!conceptRef.includes('(') && topicPart(specPoint) === conceptRef)
}

/** Concepts that a sheet filed on this board's spec point sits on. */
export function conceptsForSpecPoint(course: ConceptCourse, board: string, specPoint: string): Concept[] {
  return course.concepts.filter(c => c.refs[board]?.some(r => refMatches(r, specPoint)))
}
