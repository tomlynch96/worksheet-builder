import { useState } from 'react'
import type { WorksheetEntry } from '../../hooks/useSupabaseWorksheets'
import { getSpecTopics } from '../../data/qualifications'
import type { BrowsableQual, SchemeTopic } from '../../types/scheme'
import { plural, topicName } from '../../utils/schemePlan'
import { Dialog } from './Dialog'

/** The topic's ref and its spec points, or null when they can't be used to filter worksheets. */
function refsFor(topic: SchemeTopic, quals: BrowsableQual[]): Set<string> | null {
  if (!topic.topic_ref) return null
  const refs = new Set([topic.topic_ref])
  let known = false
  for (const q of quals) {
    const parent = getSpecTopics(q.qualification_id, q.exam_board)?.find(t => t.ref === topic.topic_ref)
    if (parent) { known = true; parent.points.forEach(p => refs.add(p.ref)) }
  }
  // A ref that no longer exists in any spec (e.g. after spec data was rebuilt) can't
  // filter anything sensibly: show every worksheet rather than an empty list.
  return known ? refs : null
}

export function WorksheetPicker({ topic, quals, entries, onAdd, onClose }: {
  topic: SchemeTopic
  quals: BrowsableQual[]
  entries: WorksheetEntry[]
  onAdd: (entries: WorksheetEntry[]) => Promise<void>
  onClose: () => void
}) {
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [showAll, setShowAll] = useState(false)
  const [busy, setBusy] = useState(false)

  const refs = refsFor(topic, quals)
  const already = new Set((topic.worksheets ?? []).map(w => w.worksheet_id))
  const forCourse = entries.filter(e => quals.some(q => e.qualification_id === q.qualification_id && e.exam_board === q.exam_board))
  const forTopic = forCourse.filter(e => !refs || !e.spec_point || refs.has(e.spec_point))
  const q = query.trim().toLowerCase()
  const shown = (showAll ? forCourse : forTopic)
    .filter(e => !q || `${e.title} ${e.topic} ${e.spec_point ?? ''}`.toLowerCase().includes(q))

  function toggle(id: string) {
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <Dialog
      title={`Add worksheets to ${topicName(topic)}`}
      onClose={onClose}
      footer={
        <button
          type="button"
          className="sbtn sbtn--main"
          disabled={selected.size === 0 || busy}
          onClick={async () => { setBusy(true); await onAdd(entries.filter(e => selected.has(e.id))); onClose() }}
        >{selected.size === 0 ? 'Add worksheets' : `Add ${plural(selected.size, 'worksheet')}`}</button>
      }
    >
      <input className="sinput" type="search" autoFocus aria-label="Search worksheets" placeholder="Search by title or topic" value={query} onChange={e => setQuery(e.target.value)} />
      {shown.length === 0 ? (
        <p className="spick-empty">{q ? 'No worksheets match that search.' : 'You have no worksheets for this topic yet.'}</p>
      ) : (
        <ul className="spick-list">
          {shown.map(e => (
            <li key={e.id}>
              <label className={`spick-item${already.has(e.id) ? ' spick-item--off' : ''}`}>
                <input type="checkbox" checked={already.has(e.id) || selected.has(e.id)} disabled={already.has(e.id)} onChange={() => toggle(e.id)} />
                <span className="spick-name">{e.title}<small>{e.topic}</small></span>
                {already.has(e.id) && <span className="spick-meta">Added</span>}
              </label>
            </li>
          ))}
        </ul>
      )}
      {!showAll && forCourse.length > forTopic.length && (
        <button type="button" className="slink" onClick={() => setShowAll(true)}>Show all {forCourse.length} worksheets for this course</button>
      )}
    </Dialog>
  )
}
