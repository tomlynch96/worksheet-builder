import { useEffect, useRef, useState } from 'react'
import type { SchemeTopic } from '../../types/scheme'
import { TOTAL_WEEKS, afterHoliday, monthMarks } from '../../utils/schoolYear'
import { topicLanes, topicName, topicTints, weekRange } from '../../utils/schemePlan'
import './YearStrip.css'

type StripTopic = Pick<SchemeTopic, 'id' | 'week_start' | 'week_end' | 'topic_ref' | 'topic_label'>

const WEEKS = Array.from({ length: TOTAL_WEEKS }, (_, i) => i + 1)

/** A small picture of the year for the list of schemes. */
export function MiniYear({ topics, now }: { topics: StripTopic[]; now: number | null }) {
  const tints = topicTints(topics)
  const lanes = topicLanes(topics)
  const rows = Math.max(1, ...[...lanes.values()].map(l => l + 1))
  return (
    <div className="mini-year" aria-hidden="true">
      {topics.map(t => (
        <span
          key={t.id}
          className="mini-year-bar"
          style={{
            left: `${(t.week_start - 1) / TOTAL_WEEKS * 100}%`,
            width: `${(t.week_end - t.week_start + 1) / TOTAL_WEEKS * 100}%`,
            top: `${(lanes.get(t.id) ?? 0) / rows * 100}%`,
            height: `${100 / rows}%`,
            background: tints.get(t.id),
          }}
        >{rows === 1 && t.week_end - t.week_start >= 2 ? t.topic_ref : null}</span>
      ))}
      {now && <span className="mini-year-now" style={{ left: `${(now - 0.5) / TOTAL_WEEKS * 100}%` }} />}
    </div>
  )
}

interface Drag { id: string; mode: 'move' | 'resize'; startX: number; weekWidth: number; from: { start: number; end: number }; to: { start: number; end: number } }

/**
 * The whole year on one line. Topics can be dragged to other weeks or stretched from their right
 * edge with a mouse, or moved with the arrow keys. On touch screens the strip scrolls instead,
 * and each topic's week boxes do the same job.
 */
export function YearStrip({ topics, weeks, now, checkinWeeks, onSetWeeks, onOpenTopic, onAddTopic, onRecall }: {
  topics: StripTopic[]
  weeks: Date[]
  now: number | null
  checkinWeeks: Set<number>
  onSetWeeks: (topicId: string, start: number, end: number) => void
  onOpenTopic: (topicId: string) => void
  onAddTopic: (week: number) => void
  onRecall: (week: number) => void
}) {
  const [drag, setDrag] = useState<Drag | null>(null)
  const gridRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  // The click that ends a drag must not also open the topic
  const justDragged = useRef(false)

  // On a narrow screen, start with this week in view
  useEffect(() => {
    const box = scrollRef.current
    if (box && now) box.scrollLeft = (now - 0.5) / TOTAL_WEEKS * box.scrollWidth - box.clientWidth / 2
  }, [now])

  // Lanes and colours come from the saved plan, so nothing jumps about during a drag
  const lanes = topicLanes(topics)
  const tints = topicTints(topics)
  const rows = Math.max(1, ...[...lanes.values()].map(l => l + 1))

  function begin(e: React.PointerEvent, t: StripTopic, mode: Drag['mode']) {
    if (e.pointerType === 'touch' || e.button !== 0) return
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    justDragged.current = false
    const from = { start: t.week_start, end: t.week_end }
    setDrag({ id: t.id, mode, startX: e.clientX, weekWidth: gridRef.current!.clientWidth / TOTAL_WEEKS, from, to: from })
  }

  function move(e: React.PointerEvent) {
    if (!drag) return
    const by = Math.round((e.clientX - drag.startX) / drag.weekWidth)
    const { start, end } = drag.from
    const to = drag.mode === 'move'
      ? shift(start, end, by)
      : { start, end: Math.min(TOTAL_WEEKS, Math.max(start, end + by)) }
    if (Math.abs(e.clientX - drag.startX) > 4) justDragged.current = true
    if (to.start !== drag.to.start || to.end !== drag.to.end) setDrag({ ...drag, to })
  }

  function finish() {
    if (!drag) return
    const { id, from, to } = drag
    setDrag(null)
    if (to.start !== from.start || to.end !== from.end) onSetWeeks(id, to.start, to.end)
  }

  function onKey(e: React.KeyboardEvent, t: StripTopic) {
    const by = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
    if (!by) return
    e.preventDefault()
    const to = e.shiftKey
      ? { start: t.week_start, end: Math.min(TOTAL_WEEKS, Math.max(t.week_start, t.week_end + by)) }
      : shift(t.week_start, t.week_end, by)
    if (to.start !== t.week_start || to.end !== t.week_end) onSetWeeks(t.id, to.start, to.end)
  }

  return (
    <div className="ystrip-scroll" ref={scrollRef}>
      <div className="ystrip" style={{ '--ystrip-rows': rows } as React.CSSProperties}>
        <div className="ystrip-months">
          {monthMarks(weeks).map(m => <span key={m.week} style={{ gridColumn: m.week }}>{m.label}</span>)}
        </div>

        <div className="ystrip-weeks">
          {WEEKS.map(w => (
            <span key={w} className={`ystrip-week${w === now ? ' ystrip-week--now' : ''}`} title={w === now ? 'This week' : undefined}>{w}</span>
          ))}
        </div>

        <div className="ystrip-grid" ref={gridRef}>
          {WEEKS.map(w => (
            <button
              key={w}
              type="button"
              className={`ystrip-cell${afterHoliday(weeks, w) ? ' ystrip-cell--term' : ''}${w === now ? ' ystrip-cell--now' : ''}`}
              style={{ gridColumn: w }}
              tabIndex={-1}
              title={`Add a topic in week ${w}`}
              aria-label={`Add a topic in week ${w}`}
              onClick={() => onAddTopic(w)}
            />
          ))}
          {topics.map(t => {
            const { start, end } = drag?.id === t.id ? drag.to : { start: t.week_start, end: t.week_end }
            const name = topicName(t)
            return (
              <div
                key={t.id}
                className={`ystrip-topic${drag?.id === t.id ? ' ystrip-topic--dragging' : ''}`}
                style={{ gridColumn: `${start} / ${end + 1}`, gridRow: (lanes.get(t.id) ?? 0) + 1, background: tints.get(t.id) }}
              >
                <button
                  type="button"
                  className="ystrip-topic-btn"
                  title={`${t.topic_ref ?? ''} ${name}, ${weekRange(start, end).toLowerCase()}. Drag to move.`.trim()}
                  aria-label={`${name}, ${weekRange(start, end).toLowerCase()}. Arrow keys move it, Shift and arrow keys change its length.`}
                  onPointerDown={e => begin(e, t, 'move')}
                  onPointerMove={move}
                  onPointerUp={finish}
                  onPointerCancel={() => setDrag(null)}
                  onKeyDown={e => onKey(e, t)}
                  onClick={() => { if (!justDragged.current) onOpenTopic(t.id); justDragged.current = false }}
                >
                  {t.topic_ref && <b>{t.topic_ref}</b>}
                  {end - start >= 2 && <span>{name}</span>}
                </button>
                <span
                  className="ystrip-resize"
                  title="Drag to change how long this topic takes"
                  onPointerDown={e => begin(e, t, 'resize')}
                  onPointerMove={move}
                  onPointerUp={finish}
                  onPointerCancel={() => setDrag(null)}
                />
              </div>
            )
          })}
        </div>

        <div className="ystrip-recall">
          {WEEKS.map(w => {
            const done = checkinWeeks.has(w)
            const label = done ? `Open the week ${w} recall check-in` : `Make a recall check-in for week ${w}`
            return (
              <button
                key={w}
                type="button"
                className={`ystrip-dot${done ? ' ystrip-dot--done' : ''}`}
                tabIndex={done ? 0 : -1}
                title={label}
                aria-label={label}
                onClick={() => onRecall(w)}
              ><i /></button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function shift(start: number, end: number, by: number) {
  const newStart = Math.min(TOTAL_WEEKS - (end - start), Math.max(1, start + by))
  return { start: newStart, end: newStart + (end - start) }
}
