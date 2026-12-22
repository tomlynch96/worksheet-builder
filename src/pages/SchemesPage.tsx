import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Topbar } from '../components/layout/Topbar'
import { PageBar } from '../components/layout/PageBar'
import { Menu } from '../components/layout/Menu'
import { MiniYear } from '../components/schemes/YearStrip'
import { SchemeForm } from '../components/schemes/SchemeForm'
import { useProfileContext } from '../context/ProfileContext'
import { useSchemes, useSchemeOverviews, type SchemeOverview } from '../hooks/useSchemes'
import { QUALIFICATION_OFFERINGS, offeringLabel } from '../data/qualifications'
import type { Scheme } from '../types/scheme'
import { TOTAL_WEEKS, teachingWeeks, weekNow } from '../utils/schoolYear'
import { firstDayFor } from '../utils/schemeStart'
import { emptyWeeks, plural, topicName } from '../utils/schemePlan'
import './Schemes.css'

export function SchemesPage() {
  const { profile } = useProfileContext()
  const { schemes, loading, create, update, remove } = useSchemes(profile?.id ?? null)
  const overviews = useSchemeOverviews(schemes)
  const navigate = useNavigate()
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState<Scheme | null>(null)

  if (profile && !profile.is_admin) return <Navigate to="/" replace />

  const courses = (profile?.user_courses ?? []).filter(c =>
    QUALIFICATION_OFFERINGS.find(q => q.id === c.qualification_id)?.examBoards.includes(c.exam_board))
  const years = [...new Set(schemes.map(s => s.academic_year))].sort().reverse()

  return (
    <div className="schemes">
      <Topbar />
      <PageBar title="Schemes of work" main={{ label: '+ New scheme', onClick: () => setCreating(true) }} />

      <main className="schemes-main">
        {loading && schemes.length === 0 ? (
          <p className="schemes-loading">Loading your schemes…</p>
        ) : schemes.length === 0 ? (
          <div className="schemes-empty">
            <img src="/doodles/plane.svg" alt="" />
            <h2>Plan your year once</h2>
            <p>Put your topics in order, attach the worksheets you'll use, and make recall check-ins from what you have already taught.</p>
            <button type="button" className="sbtn sbtn--main" onClick={() => setCreating(true)}>Make your first scheme</button>
          </div>
        ) : years.map(year => (
          <section key={year} className="schemes-year">
            <h2>{year}</h2>
            {schemes.filter(s => s.academic_year === year).map(s => (
              <SchemeRow
                key={s.id}
                scheme={s}
                overview={overviews?.get(s.id)}
                onEdit={() => setEditing(s)}
                onDelete={() => { if (confirm(`Delete "${s.name}"? Its plan will be lost, but your worksheets are kept.`)) remove(s.id) }}
              />
            ))}
          </section>
        ))}
      </main>

      {creating && (
        <SchemeForm
          courses={courses.map(c => ({ qualification_id: c.qualification_id, exam_board: c.exam_board }))}
          onClose={() => setCreating(false)}
          onSave={async ({ name, academic_year, quals }) => {
            const s = await create({ name, academic_year, ...quals[0], browsable_qualifications: quals })
            if (s) navigate(`/schemes/${s.id}`)
            return Boolean(s)
          }}
        />
      )}
      {editing && (
        <SchemeForm
          scheme={editing}
          onClose={() => setEditing(null)}
          onSave={async ({ name, academic_year }) => {
            const ok = await update(editing.id, { name, academic_year })
            if (ok) setEditing(null)
            return ok
          }}
        />
      )}
    </div>
  )
}

function SchemeRow({ scheme, overview, onEdit, onDelete }: {
  scheme: Scheme
  overview?: SchemeOverview
  onEdit: () => void
  onDelete: () => void
}) {
  const now = weekNow(teachingWeeks(scheme.academic_year, firstDayFor(scheme.academic_year)))
  const topics = overview?.topics ?? []
  const current = now && topics.find(t => t.week_start <= now.week && now.week <= t.week_end)
  const empty = emptyWeeks(topics).reduce((n, g) => n + g.end - g.start + 1, 0)
  const quals = scheme.browsable_qualifications.length ? scheme.browsable_qualifications : [scheme]
  const course = quals.map(q => offeringLabel(q.qualification_id, q.exam_board)).join(', ')

  return (
    <article className="scheme-row">
      <div className="scheme-row-head">
        <div>
          <h3><Link className="scheme-row-link" to={`/schemes/${scheme.id}`}>{scheme.name}</Link></h3>
          <p>{course}</p>
        </div>
        <Menu
          trigger="⋯"
          triggerClass="sicon"
          label={`More actions for ${scheme.name}`}
          items={[
            { label: 'Change name or year', onClick: onEdit },
            { label: 'Delete scheme', danger: true, onClick: onDelete },
          ]}
        />
      </div>
      <MiniYear topics={topics} now={now?.week ?? null} />
      <p className="scheme-row-facts">
        {!overview ? ' ' : topics.length === 0 ? 'Nothing planned yet' : <>
          {current && <strong>{now.holiday ? 'Next up' : 'Now'}: {topicName(current)}</strong>}
          <span>{plural(topics.length, 'topic')}</span>
          <span>{plural(overview.worksheetCount, 'worksheet')}</span>
          <span>{plural(overview.checkinCount, 'recall check-in')}</span>
          <span>{empty === 0 ? 'Every week planned' : `${empty} of ${TOTAL_WEEKS} weeks empty`}</span>
        </>}
      </p>
    </article>
  )
}
