// Decides, from a stream of camera readings, when a sheet should be marked and when
// a new sheet has replaced it. Kept free of React and the camera so it can be tested.
import type { FrameResult, SheetRead } from './reader'

const CONFIRM = 3            // matching readings in a row before a sheet is marked
const CONFIRM_SMALL = 8      // ... when it differs by one answer from a sheet that never left view
const GONE_MS = 500          // out of view this long means the sheet may have been swapped

export type TrackerEvent =
  | { type: 'none' }
  | { type: 'mark'; read: SheetRead }     // a new sheet: mark and save it
  | { type: 'repeat'; read: SheetRead }   // same version and answers as the last one: ask, don't count

const keyOf = (r: SheetRead) => `${r.code.quizId}/${r.code.versionNumber}/${r.answers.map(a => a.value || '-').join(',')}`

export class SheetTracker {
  private current: SheetRead | null = null
  private lastSeen = -Infinity
  private left = false
  private pending: { key: string; count: number } | null = null

  /** The sheet being shown as marked, if the latest reading is still of that sheet. */
  isCurrent(read: SheetRead): boolean {
    return !!this.current && !this.left && keyOf(this.current) === keyOf(read)
  }

  push(result: FrameResult, now: number): TrackerEvent {
    if (this.current && now - this.lastSeen > GONE_MS) this.left = true

    if (result.kind !== 'read') {
      // A hand over a corner while the QR code still shows is the same sheet, not a new one
      if (result.kind === 'partial' && this.current && !this.left
        && result.code.quizId === this.current.code.quizId
        && result.code.versionNumber === this.current.code.versionNumber) this.lastSeen = now
      this.pending = null
      return { type: 'none' }
    }

    const read = result.read
    const key = keyOf(read)
    if (this.isCurrent(read)) {
      this.lastSeen = now
      this.pending = null
      return { type: 'none' }
    }

    this.pending = this.pending?.key === key ? { key, count: this.pending.count + 1 } : { key, count: 1 }

    let needed = CONFIRM
    if (this.current && !this.left && this.sameVersion(read)) {
      // Still in view, so differences may just be a borderline bubble being read both ways
      const differing = read.answers.filter((a, i) => a.value !== this.current!.answers[i].value
        && !a.check && !this.current!.answers[i].check).length
      if (differing === 0) { this.lastSeen = now; return { type: 'none' } }
      if (differing === 1) { needed = CONFIRM_SMALL; this.lastSeen = now }
    }
    if (this.pending.count < needed) return { type: 'none' }

    const repeat = !!this.current && keyOf(this.current) === key
    this.current = read
    this.left = false
    this.lastSeen = now
    this.pending = null
    return { type: repeat ? 'repeat' : 'mark', read }
  }

  private sameVersion(read: SheetRead): boolean {
    return this.current!.code.quizId === read.code.quizId && this.current!.code.versionNumber === read.code.versionNumber
  }
}
