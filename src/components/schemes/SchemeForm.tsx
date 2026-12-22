import { useState } from 'react'
import { Link } from 'react-router-dom'
import { offeringLabel } from '../../data/qualifications'
import type { BrowsableQual, Scheme } from '../../types/scheme'
import { academicYearOf, startYearOf } from '../../utils/schoolYear'
import { Dialog } from './Dialog'

const keyOf = (q: BrowsableQual) => `${q.qualification_id}:${q.exam_board}`

/** Last year, this year and next year, plus the scheme's own year if it is older. */
function yearChoices(current?: string): string[] {
  const start = startYearOf(academicYearOf(new Date()))
  const years = [start - 1, start, start + 1].map(y => `${y}-${String(y + 1).slice(2)}`)
  return current && !years.includes(current) ? [current, ...years] : years
}

/** Makes a new scheme, or changes the name and year of one. */
export function SchemeForm({ scheme, courses = [], onSave, onClose }: {
  scheme?: Scheme
  courses?: BrowsableQual[]
  onSave: (values: { name: string; academic_year: string; quals: BrowsableQual[] }) => Promise<boolean>
  onClose: () => void
}) {
  const [name, setName] = useState(scheme?.name ?? '')
  const [year, setYear] = useState(scheme?.academic_year ?? academicYearOf(new Date()))
  const [picked, setPicked] = useState<Set<string>>(new Set(courses.length === 1 ? [keyOf(courses[0])] : []))
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  const quals = courses.filter(c => picked.has(keyOf(c)))
  const suggested = quals.map(q => offeringLabel(q.qualification_id, q.exam_board)).join(' + ')
  const ready = scheme ? Boolean(name.trim()) : quals.length > 0

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!ready || busy) return
    setBusy(true)
    setFailed(false)
    const saved = await onSave({ name: name.trim() || suggested, academic_year: year, quals })
    setBusy(false)
    if (!saved) setFailed(true)
  }

  return (
    <Dialog
      title={scheme ? 'Name and year' : 'New scheme of work'}
      onClose={onClose}
      footer={<>
        <span className="sdialog-note sdialog-note--bad" role="status">{failed && 'That could not be saved. Please try again.'}</span>
        <button type="submit" form="scheme-form" className="sbtn sbtn--main" disabled={!ready || busy}>{scheme ? 'Save' : 'Create scheme'}</button>
      </>}
    >
      <form id="scheme-form" className="sform" onSubmit={submit}>
        {!scheme && (
          <fieldset>
            <legend>Which courses is it for?</legend>
            {courses.length === 0
              ? <p>Add the courses you teach to <Link to="/profile">your profile</Link> first.</p>
              : courses.map(c => (
                <label key={keyOf(c)} className="spick-item">
                  <input
                    type="checkbox"
                    checked={picked.has(keyOf(c))}
                    onChange={() => setPicked(prev => {
                      const next = new Set(prev)
                      if (next.has(keyOf(c))) next.delete(keyOf(c))
                      else next.add(keyOf(c))
                      return next
                    })}
                  />
                  <span className="spick-name">{offeringLabel(c.qualification_id, c.exam_board)}</span>
                </label>
              ))}
          </fieldset>
        )}
        <label>Name
          <input className="sinput" value={name} onChange={e => setName(e.target.value)} placeholder={suggested || 'Year 11 Physics'} />
        </label>
        <label>Academic year
          <select value={year} onChange={e => setYear(e.target.value)}>
            {yearChoices(scheme?.academic_year).map(y => <option key={y}>{y}</option>)}
          </select>
        </label>
      </form>
    </Dialog>
  )
}
