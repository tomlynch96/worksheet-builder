import { offeringLabel } from '../data/qualifications'
import { courseTint } from '../utils/pastels'
import './CourseTag.css'

/** A course's name, such as "AQA GCSE Physics", on the colour of its subject and key stage. */
export function CourseTag({ qual, board, label }: { qual: string | null | undefined; board?: string | null; label?: string }) {
  const text = label || offeringLabel(qual, board) || board
  if (!text) return null
  return <span className="course-tag" style={{ background: courseTint(qual) }}>{text}</span>
}
