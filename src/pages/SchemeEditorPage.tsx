import { useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { Topbar } from '../components/layout/Topbar'
import { PageBar } from '../components/layout/PageBar'
import { Menu } from '../components/layout/Menu'
import { YearStrip } from '../components/schemes/YearStrip'
import { WeekSelect } from '../components/schemes/WeekSelect'
import { TopicPicker } from '../components/schemes/TopicPicker'
import { WorksheetPicker } from '../components/schemes/WorksheetPicker'
import { RecallDialog } from '../components/schemes/RecallDialog'
import { SchemeForm } from '../components/schemes/SchemeForm'
import { useProfileContext } from '../context/ProfileContext'
import { useSchemes, useSchemeDetail } from '../hooks/useSchemes'
import { useSupabaseWorksheets } from '../hooks/useSupabaseWorksheets'
import { offeringLabel } from '../data/qualifications'
import type { SchemeTopic } from '../types/scheme'
import type { Worksheet } from '../types/worksheet'
import { TOTAL_WEEKS, teachingWeeks, weekDates, weekNow } from '../utils/schoolYear'
import { firstDayFor, saveFirstDay } from '../utils/schemeStart'
import { emptyWeeks, sortTopics, topicName, topicTints, weekRange } from '../utils/schemePlan'
import './Schemes.css'

export function SchemeEditorPage() {
  const { id: schemeId } = useParams<{ id: string }>()
  const { profile } = useProfileContext()
  const { schemes, loading: schemesLoading, update } = useSchemes(profile?.id ?? null)
  const { topics, checkins, loading, addTopic, setTopicWeeks, removeTopic, addWorksheet, removeWorksheet, reorderWorksheets, saveCheckin } = useSchemeDetail(schemeId ?? null)
  const { entries } = useSupabaseWorksheets(profile?.id ?? null, { summary: true })
  const navigate = useNavigate()

  const scheme = schemes.find(s => s.id === schemeId)
  const year = scheme?.academic_year

  const [pickerWeek, setPickerWeek] = useState<number | null>(null)
  const [recallWeek, setRecallWeek] = useState<number | null>(null)
  const [sheetsFor, setSheetsFor] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const [pickedDay, setPickedDay] = useState<string | null>(null)
  const planRef = useRef<HTMLDivElement>(null)

  const firstDay = pickedDay ?? (year ? firstDayFor(year) : null)
  const weeks = year && firstDay ? teachingWeeks(year, firstDay) : []

  if (profile && !profile.is_admin) return <Navigate to="/" replace />

  if (!scheme) return (
    <div className="schemes">
      <Topbar />
      <main className="schemes-main">
        {schemesLoading
          ? <p className="schemes-loading">Loading your scheme…</p>
          : <p className="schemes-loading">This scheme can't be found. <Link to="/schemes">See all your schemes</Link></p>}
      </main>
    </div>
  )

  const quals = scheme.browsable_qualifications.length
    ? scheme.browsable_qualifications
    : [{ qualification_id: scheme.qualification_id, exam_board: scheme.exam_board }]
  const now = weekNow(weeks)
  const ordered = sortTopics(topics)
  const tints = topicTints(topics)
  const gaps = emptyWeeks(topics)
  const sheetsTopic = topics.find(t => t.id === sheetsFor)
  const currentTopic = now && ordered.find(t => t.week_start <= now.week && now.week <= t.week_end)

  // The plan in week order: topics, with the empty stretches between them
  const plan = [
    ...ordered.map(topic => ({ week: topic.week_start, topic, gap: null })),
    ...gaps.map(gap => ({ week: gap.start, topic: null, gap })),
  ].sort((a, b) => a.week - b.week)

  async function openWorksheet(worksheetId: string) {
    const { data } = await supabase.from('worksheets').select('*').eq('id', worksheetId).single()
    if (!data) { setProblem('That worksheet could not be opened. It may have been deleted.'); return }
    navigate('/editor', { state: { worksheet: { id: data.id as string, blocks: data.blocks as Worksheet['blocks'] } } })
  }

  async function setWeeks(topicId: string, start: number, end: number) {
    setProblem(null)
    if (!await setTopicWeeks(topicId, start, end)) setProblem('That change could not be saved, so the topic is back where it was.')
  }

  async function handleRemoveTopic(topic: SchemeTopic) {
    if (!confirm(`Remove "${topicName(topic)}" from this scheme? Your worksheets are kept.`)) return
    if (!await removeTopic(topic.id)) setProblem('That topic could not be removed. Please try again.')
  }

  function openRecall(week: number) {
    const made = checkins.find(c => c.at_week === week)
    if (made?.worksheet_id) openWorksheet(made.worksheet_id)
    else setRecallWeek(week)
  }

  /** This week, or the end of the plan, moving on past weeks that already have a check-in. */
  function startRecall() {
    let week = now?.week ?? Math.max(1, ...topics.map(t => t.week_end))
    while (week < TOTAL_WEEKS && checkins.some(c => c.at_week === week && c.worksheet_id)) week++
    setRecallWeek(week)
  }

  function goToTopic(topicId: string) {
    const section = planRef.current?.querySelector<HTMLElement>(`[data-topic="${topicId}"]`)
    section?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    section?.focus({ preventScroll: true })
  }

  return (
    <div className="schemes">
      <Topbar />
      <PageBar
        title={scheme.name}
        back={{ to: '/schemes', label: 'Schemes' }}
        actions={[
          { label: 'Recall check-in', place: 'bar', onClick: startRecall },
          { label: 'Change name or year', place: 'menu', onClick: () => setEditing(true) },
        ]}
        main={{ label: '+ Add topics', onClick: () => setPickerWeek(gaps[0]?.start ?? TOTAL_WEEKS) }}
      />

      <main className="schemes-main schemes-main--wide">
        <div className="scheme-intro">
          <p>
            {quals.map(q => offeringLabel(q.qualification_id, q.exam_board)).join(', ')}, {scheme.academic_year}
          </p>
          {now && (
            <p className="scheme-now">
              {now.holiday ? `Week ${now.week} is next after the holiday` : `This is week ${now.week}`}
              {currentTopic && <>: <button type="button" className="slink" onClick={() => goToTopic(currentTopic.id)}>{topicName(currentTopic)}</button></>}
            </p>
          )}
        </div>

        <YearStrip
          topics={topics}
          weeks={weeks}
          now={now?.week ?? null}
          checkinWeeks={new Set(checkins.map(c => c.at_week))}
          onSetWeeks={setWeeks}
          onOpenTopic={goToTopic}
          onAddTopic={setPickerWeek}
          onRecall={openRecall}
        />
        <div className="scheme-key">
          <span><i className="scheme-key-dot" /> Recall check-in</span>
          <span className="scheme-key-drag">Drag a topic to move it, or its right edge to change its length.</span>
          <label>
            Week 1 starts
            <input
              type="date"
              value={firstDay ?? ''}
              min={`${scheme.academic_year.slice(0, 4)}-08-01`}
              max={`${scheme.academic_year.slice(0, 4)}-10-01`}
              onChange={e => {
                // Half-typed dates come through too: only take ones inside the range
                if (!e.target.value || !e.target.validity.valid) return
                saveFirstDay(scheme.academic_year, e.target.value)
                setPickedDay(e.target.value)
              }}
            />
          </label>
        </div>
        <p className="scheme-dates-note">Dates are a guide, based on typical term dates in England.</p>

        {problem && <p className="scheme-problem" role="alert">{problem}</p>}

        {loading && topics.length === 0 ? (
          <p className="schemes-loading">Loading your plan…</p>
        ) : topics.length === 0 ? (
          <div className="schemes-empty">
            <img src="/doodles/star.svg" alt="" />
            <h2>What will you teach first?</h2>
            <p>Choose topics from the specification and say how many weeks each one takes. You can move them later.</p>
            <button type="button" className="sbtn sbtn--main" onClick={() => setPickerWeek(1)}>Add topics</button>
          </div>
        ) : (
          <div className="plan" ref={planRef}>
            {plan.map(({ topic, gap }) => gap ? (
              <div key={`gap-${gap.start}`} className="plan-gap">
                <span>{weekRange(gap.start, gap.end)}: nothing planned</span>
                <button type="button" className="slink" onClick={() => setPickerWeek(gap.start)}>Add a topic</button>
              </div>
            ) : topic && (
              <TopicSection
                key={topic.id}
                topic={topic}
                tint={tints.get(topic.id)!}
                dates={weekDates(weeks, topic.week_start, topic.week_end)}
                current={topic === currentTopic && !now?.holiday}
                checkinWeeks={checkins.map(c => c.at_week).filter(w => topic.week_start <= w && w <= topic.week_end)}
                onSetWeeks={(start, end) => setWeeks(topic.id, start, end)}
                onOpenSheet={openWorksheet}
                onAddSheets={() => setSheetsFor(topic.id)}
                onRemoveSheet={id => removeWorksheet(topic.id, id)}
                onReorder={ids => reorderWorksheets(topic.id, ids)}
                onRecall={openRecall}
                onRemove={() => handleRemoveTopic(topic)}
              />
            ))}
          </div>
        )}
      </main>

      {pickerWeek !== null && (
        <TopicPicker
          quals={quals}
          topics={topics}
          week={pickerWeek}
          onClose={() => setPickerWeek(null)}
          onAdd={(ref, label, start, end) =>
            addTopic(start, end, ref, label, topics.filter(t => t.week_start <= start && start <= t.week_end).length)}
        />
      )}
      {sheetsTopic && (
        <WorksheetPicker
          topic={sheetsTopic}
          quals={quals}
          entries={entries}
          onClose={() => setSheetsFor(null)}
          onAdd={async picked => {
            for (const [i, e] of picked.entries()) await addWorksheet(sheetsTopic.id, e.id, e.title, e.topic, i)
          }}
        />
      )}
      {recallWeek !== null && profile && (
        <RecallDialog
          key={recallWeek}
          schemeId={scheme.id}
          profileId={profile.id}
          atWeek={recallWeek}
          topics={ordered}
          allEntries={entries}
          previousCheckins={checkins}
          onWeekChange={setRecallWeek}
          onCheckinSaved={saveCheckin}
          onSaved={(_, worksheet) => navigate('/editor', { state: { worksheet } })}
          onClose={() => setRecallWeek(null)}
        />
      )}
      {editing && (
        <SchemeForm
          scheme={scheme}
          onClose={() => setEditing(false)}
          onSave={async ({ name, academic_year }) => {
            const ok = await update(scheme.id, { name, academic_year })
            if (ok) { setPickedDay(null); setEditing(false) }
            return ok
          }}
        />
      )}
    </div>
  )
}

function TopicSection({ topic, tint, dates, current, checkinWeeks, onSetWeeks, onOpenSheet, onAddSheets, onRemoveSheet, onReorder, onRecall, onRemove }: {
  topic: SchemeTopic
  tint: string
  dates: string
  current: boolean
  checkinWeeks: number[]
  onSetWeeks: (start: number, end: number) => void
  onOpenSheet: (worksheetId: string) => void
  onAddSheets: () => void
  onRemoveSheet: (id: string) => void
  onReorder: (orderedIds: string[]) => void
  onRecall: (week: number) => void
  onRemove: () => void
}) {
  const navigate = useNavigate()
  const [dragFrom, setDragFrom] = useState<number | null>(null)
  const [dragOver, setDragOver] = useState<number | null>(null)
  const sheets = topic.worksheets ?? []
  const name = topicName(topic)

  function moveSheet(from: number, to: number) {
    const ids = sheets.map(w => w.id)
    ids.splice(to, 0, ...ids.splice(from, 1))
    onReorder(ids)
  }

  return (
    <section className="plan-topic" data-topic={topic.id} tabIndex={-1} aria-label={name}>
      <div className="plan-when">
        <span className="plan-weeks" style={{ background: tint }}>{weekRange(topic.week_start, topic.week_end)}</span>
        <span className="plan-dates">{dates}</span>
        {current && <span className="plan-now">Teaching now</span>}
      </div>

      <div className="plan-body">
        <div className="plan-head">
          <h2>{topic.topic_ref && <span>{topic.topic_ref}</span>} {name}</h2>
          <Menu
            trigger="⋯"
            triggerClass="sicon"
            label={`More actions for ${name}`}
            items={[{ label: 'Remove topic', danger: true, onClick: onRemove }]}
          />
        </div>

        {sheets.length === 0 ? (
          <p className="plan-none">No worksheets yet.</p>
        ) : (
          <ol className="plan-sheets">
            {sheets.map((w, i) => (
              <li
                key={w.id}
                draggable
                className={[dragFrom === i && 'plan-sheet--dragging', dragFrom !== null && dragOver === i && dragFrom !== i && (dragFrom < i ? 'plan-sheet--after' : 'plan-sheet--before')].filter(Boolean).join(' ') || undefined}
                onDragStart={() => { setDragFrom(i); setDragOver(i) }}
                onDragEnter={() => setDragOver(i)}
                onDragOver={e => { if (dragFrom !== null) e.preventDefault() }}
                onDrop={() => { if (dragFrom !== null && dragFrom !== i) moveSheet(dragFrom, i) }}
                onDragEnd={() => { setDragFrom(null); setDragOver(null) }}
              >
                <span className="plan-sheet-num">{i + 1}</span>
                <button type="button" className="plan-sheet-title" onClick={() => onOpenSheet(w.worksheet_id)}>{w.title || 'Untitled worksheet'}</button>
                <Menu
                  trigger="⋯"
                  triggerClass="sicon"
                  label={`More actions for ${w.title || 'this worksheet'}`}
                  items={[
                    { label: 'Move up', disabled: i === 0, onClick: () => moveSheet(i, i - 1) },
                    { label: 'Move down', disabled: i === sheets.length - 1, onClick: () => moveSheet(i, i + 1) },
                    { label: 'Take out of this topic', onClick: () => onRemoveSheet(w.id) },
                  ]}
                />
              </li>
            ))}
          </ol>
        )}

        {checkinWeeks.length > 0 && (
          <p className="plan-recall">
            Recall check-ins: {checkinWeeks.map(w => (
              <button key={w} type="button" className="slink" onClick={() => onRecall(w)}>week {w}</button>
            ))}
          </p>
        )}

        <div className="plan-actions">
          <button type="button" className="sbtn" onClick={onAddSheets}>+ Add worksheets</button>
          {sheets.length > 0 && (
            <button
              type="button"
              className="sbtn"
              onClick={() => navigate('/booklet', { state: { preloadIds: sheets.map(w => w.worksheet_id), title: topic.topic_label ?? topic.topic_ref ?? 'Topic Booklet' } })}
            >Make a booklet</button>
          )}
          <WeekSelect start={topic.week_start} end={topic.week_end} onChange={onSetWeeks} />
        </div>
      </div>
    </section>
  )
}
