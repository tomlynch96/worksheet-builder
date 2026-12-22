import { TOTAL_WEEKS } from '../../utils/schoolYear'

const WEEKS = Array.from({ length: TOTAL_WEEKS }, (_, i) => i + 1)

/** "Weeks [7] to [14]". Moving one end past the other brings the other along. */
export function WeekSelect({ start, end, onChange }: {
  start: number
  end: number
  onChange: (start: number, end: number) => void
}) {
  return (
    <span className="week-select">
      Weeks
      <select aria-label="First week" value={start} onChange={e => { const s = Number(e.target.value); onChange(s, Math.max(s, end)) }}>
        {WEEKS.map(w => <option key={w}>{w}</option>)}
      </select>
      to
      <select aria-label="Last week" value={end} onChange={e => { const n = Number(e.target.value); onChange(Math.min(start, n), n) }}>
        {WEEKS.map(w => <option key={w}>{w}</option>)}
      </select>
    </span>
  )
}
