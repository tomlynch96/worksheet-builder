import { useState } from 'react'
import { getSpecTopics, offeringLabel } from '../../data/qualifications'
import type { BrowsableQual, SchemeTopic } from '../../types/scheme'
import { TOTAL_WEEKS } from '../../utils/schoolYear'
import { emptyWeeks, plural, weekRange } from '../../utils/schemePlan'
import { Dialog } from './Dialog'
import { WeekSelect } from './WeekSelect'

const DEFAULT_LENGTH = 4

/** Up to four weeks from here, stopping where the next topic begins. */
function slotFrom(week: number, topics: SchemeTopic[]) {
  const gap = emptyWeeks(topics).find(g => g.start <= week && week <= g.end)
  return { start: week, end: gap ? Math.min(week + DEFAULT_LENGTH - 1, gap.end) : week }
}

/** Adds topics one after another: it stays open and moves on to the next empty weeks. */
export function TopicPicker({ quals, topics, week, onAdd, onClose }: {
  quals: BrowsableQual[]
  topics: SchemeTopic[]
  week: number
  onAdd: (ref: string | null, label: string, start: number, end: number) => Promise<SchemeTopic | null>
  onClose: () => void
}) {
  const [qualIdx, setQualIdx] = useState(0)
  const [span, setSpan] = useState(() => slotFrom(week, topics))
  const [custom, setCustom] = useState('')
  const [added, setAdded] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const qual = quals[qualIdx] ?? quals[0]
  const specTopics = qual ? getSpecTopics(qual.qualification_id, qual.exam_board) : null
  const usedRefs = new Set(topics.map(t => t.topic_ref))

  async function add(ref: string | null, label: string) {
    if (busy) return
    setBusy(true)
    const topic = await onAdd(ref, label, span.start, span.end)
    setBusy(false)
    if (!topic) return
    setAdded(`Added ${label}, ${weekRange(span.start, span.end).toLowerCase()}.`)
    setCustom('')
    const after = [...topics, topic]
    const gap = emptyWeeks(after).find(g => g.end > span.end) ?? emptyWeeks(after)[0]
    setSpan(slotFrom(gap ? Math.max(gap.start, span.end < gap.end ? span.end + 1 : gap.start) : TOTAL_WEEKS, after))
  }

  return (
    <Dialog
      title="Add topics"
      onClose={onClose}
      footer={<>
        <span className="sdialog-note" role="status">{added}</span>
        <button type="button" className="sbtn sbtn--main" onClick={onClose}>Done</button>
      </>}
    >
      <div className="tpick-weeks">
        <WeekSelect start={span.start} end={span.end} onChange={(start, end) => setSpan({ start, end })} />
        <span className="tpick-hint">Set the weeks, then choose a topic.</span>
      </div>

      {quals.length > 1 && (
        <div className="tpick-tabs">
          {quals.map((q, i) => (
            <button
              key={`${q.qualification_id}:${q.exam_board}`}
              type="button"
              className={`tpick-tab${i === qualIdx ? ' tpick-tab--active' : ''}`}
              aria-pressed={i === qualIdx}
              onClick={() => setQualIdx(i)}
            >{offeringLabel(q.qualification_id, q.exam_board)}</button>
          ))}
        </div>
      )}

      {specTopics && (
        <ul className="spick-list">
          {specTopics.map(t => (
            <li key={t.ref}>
              <button type="button" className="spick-item" disabled={busy} onClick={() => add(t.ref, `${t.ref} ${t.title}`)}>
                <b className="tpick-ref">{t.ref}</b>
                <span className="spick-name">{t.title}</span>
                <span className="spick-meta">{usedRefs.has(t.ref) ? 'In your plan' : plural(t.points.length, 'spec point')}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <form className="tpick-custom" onSubmit={e => { e.preventDefault(); if (custom.trim()) add(null, custom.trim()) }}>
        <label htmlFor="tpick-custom">Or add your own, such as revision or mocks</label>
        <div>
          <input id="tpick-custom" className="sinput" value={custom} onChange={e => setCustom(e.target.value)} />
          <button type="submit" className="sbtn" disabled={busy || !custom.trim()}>Add</button>
        </div>
      </form>
    </Dialog>
  )
}
