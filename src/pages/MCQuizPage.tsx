import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate, useSearchParams } from 'react-router-dom'
import { useReactToPrint } from 'react-to-print'
import { Topbar } from '../components/layout/Topbar'
import { useProfileContext } from '../context/ProfileContext'
import { useMCQuiz } from '../hooks/useMCQuiz'
import { QuizPaper, paperPrintStyle, SMALL_PRINT, type PaperLayout } from '../components/mcQuiz/QuizPaper'
import { QuestionCard } from '../components/mcQuiz/QuizReviewShared'
import { ScanEditor } from '../components/mcQuiz/ScanEditor'
import { markSheet, quizVersions, remark } from '../utils/mcQuizMarking'
import type { MCQuiz, MCQuestion, QuizScan } from '../types/mcQuiz'
import './MCQuizPage.css'

// ── Results / analytics tab ───────────────────────────────────────────────────

function downloadCsv(quiz: MCQuiz, scans: QuizScan[]) {
  // A leading = + - or @ would make a spreadsheet run the text as a formula
  const cell = (v: string | number) => `"${String(v).replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"`
  const oldestFirst = [...scans].reverse()
  const rows = [
    ['Sheet', 'Marked on', 'Version', 'Score', 'Out of', '%', ...quiz.questions.map((q, i) => `${i + 1}. ${q.text}`)],
    ...oldestFirst.map((sc, i) => [
      i + 1, new Date(sc.scanned_at).toLocaleString('en-GB'), sc.version_number, sc.score, sc.question_count,
      Math.round((sc.score / sc.question_count) * 100),
      ...quiz.questions.map(q => sc.question_results[q.id] === undefined ? '' : sc.question_results[q.id] ? 1 : 0),
    ]),
  ]
  // The byte-order mark makes Excel read symbols such as Ω and ² correctly
  const blob = new Blob(['\ufeff' + rows.map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${quiz.title.replace(/[^\w -]+/g, '').trim() || 'quiz'} results.csv`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function ResultsTab({ quiz, scans, onOpen, onDelete }: {
  quiz: MCQuiz
  scans: QuizScan[]
  onOpen: (scan: QuizScan) => void
  onDelete: (scan: QuizScan) => void
}) {
  if (scans.length === 0) {
    return (
      <div className="mcq-results-empty">
        <p>No scans yet.</p>
        <p className="mcq-results-hint">Print the quiz and hand it out. Then scan the QR code on any answer sheet with your phone, and hold the phone over each sheet in turn. Results will appear here.</p>
      </div>
    )
  }

  const totalScans = scans.length
  const avgScore = scans.reduce((s, sc) => s + sc.score, 0) / totalScans
  const avgPct = Math.round(scans.reduce((s, sc) => s + sc.score / sc.question_count, 0) / totalScans * 100)

  // Per-question stats (by canonical question ID)
  const questionStats = quiz.questions.map(q => {
    const results = scans
      .map(sc => sc.question_results[q.id])
      .filter(r => r !== undefined)
    const correct = results.filter(Boolean).length
    const total = results.length
    const pct = total > 0 ? Math.round((correct / total) * 100) : null
    return { q, correct, total, pct }
  }).filter(s => s.total > 0)
    .sort((a, b) => (a.pct ?? 100) - (b.pct ?? 100))

  return (
    <div className="mcq-results">
      {/* Summary */}
      <div className="mcq-results-summary">
        <div className="mcq-results-stat">
          <span className="mcq-results-stat-val">{totalScans}</span>
          <span className="mcq-results-stat-label">sheets scanned</span>
        </div>
        <div className="mcq-results-stat">
          <span className="mcq-results-stat-val">{avgScore.toFixed(1)}</span>
          <span className="mcq-results-stat-label">avg score / {quiz.question_count}</span>
        </div>
        <div className="mcq-results-stat">
          <span className="mcq-results-stat-val">{avgPct}%</span>
          <span className="mcq-results-stat-label">class average</span>
        </div>
      </div>

      {/* Per-question breakdown */}
      <h3 className="mcq-results-section-title">Question performance (worst first)</h3>
      <div className="mcq-results-questions">
        {questionStats.map(({ q, correct, total, pct }) => {
          const tier = (pct ?? 100) >= 70 ? 'good' : (pct ?? 100) >= 40 ? 'ok' : 'low'
          return (
            <div key={q.id} className="mcq-results-q">
              <div className="mcq-results-q-text">{q.text}</div>
              <div className="mcq-results-q-bar-row">
                <div className="mcq-results-q-track">
                  <div
                    className={`mcq-results-q-fill mcq-results-q-fill--${tier}`}
                    style={{ width: `${pct ?? 0}%` }}
                  />
                </div>
                <span className={`mcq-results-q-pct mcq-results-q-pct--${tier}`}>
                  {pct}% ({correct}/{total})
                </span>
              </div>
            </div>
          )
        })}
      </div>

      {/* Recent scans */}
      <div className="mcq-results-scans-head">
        <h3 className="mcq-results-section-title">Marked sheets</h3>
        <button className="mcq-results-export" onClick={() => downloadCsv(quiz, scans)}>Download spreadsheet (CSV)</button>
      </div>
      <div className="mcq-results-scans">
        {scans.map(sc => (
          <div key={sc.id} className="mcq-results-scan-row">
            <span className="mcq-results-scan-version">V{sc.version_number}</span>
            <span className="mcq-results-scan-score">{sc.score}/{sc.question_count}</span>
            <span className="mcq-results-scan-pct">
              {Math.round((sc.score / sc.question_count) * 100)}%
            </span>
            <span className="mcq-results-scan-date">
              {new Date(sc.scanned_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
            </span>
            {sc.answers && <button className="mcq-results-scan-btn" onClick={() => onOpen(sc)}>View / correct</button>}
            <button className="mcq-results-scan-btn mcq-results-scan-btn--delete" onClick={() => onDelete(sc)}>Delete</button>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Edit tab ──────────────────────────────────────────────────────────────────

function EditTab({ quiz, scanCount, onSave }: {
  quiz: MCQuiz
  scanCount: number
  onSave: (title: string, questions: MCQuestion[]) => Promise<void>
}) {
  const [title, setTitle] = useState(quiz.title)
  const [questions, setQuestions] = useState(quiz.questions)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSave() {
    if (questions.some(q => !q.text.trim() || q.options.some(o => !o.trim()))) {
      setError('Every question needs its wording and four options.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await onSave(title.trim() || quiz.title, questions)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the quiz')
      setSaving(false)
    }
  }

  return (
    <div className="mcq-edit">
      <input className="mcq-edit-title" value={title} onChange={e => setTitle(e.target.value)} aria-label="Quiz title" />
      <p className="mcq-page-meta">
        Papers you have already printed keep their old wording, but they can still be marked.
        {scanCount > 0 && ' If you change which answer is correct, sheets you’ve already marked are marked again.'}
      </p>
      {questions.map((q, i) => (
        <QuestionCard
          key={q.id}
          question={q}
          index={i}
          replacing={false}
          onUpdate={updated => setQuestions(prev => prev.map((old, j) => j === i ? updated : old))}
        />
      ))}
      {error && <p className="mcq-error">{error}</p>}
      <button className="mcq-btn-generate" onClick={handleSave} disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
    </div>
  )
}

// ── Page ─────────────────────────────────────────────────────────────────────

export function MCQuizPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { profile } = useProfileContext()
  const { fetchById, updateQuiz, remove, fetchScans, updateScan, removeScan } = useMCQuiz(profile?.id ?? null)

  const [quiz, setQuiz] = useState<MCQuiz | null>(null)
  const [scans, setScans] = useState<QuizScan[]>([])
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState(false)
  const [searchParams] = useSearchParams()
  const [view, setView] = useState<'quiz' | 'edit' | 'results'>(searchParams.get('view') === 'results' ? 'results' : 'quiz')
  const [openScan, setOpenScan] = useState<QuizScan | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [layout, setLayout] = useState<PaperLayout | null>(null)
  const printRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!id) return
    Promise.all([fetchById(id), fetchScans(id)]).then(([q, s]) => {
      setQuiz(q)
      setScans(s)
    }).catch(err => setError(err instanceof Error ? err.message : 'Could not load this quiz'))
      .finally(() => setLoading(false))
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: quiz?.title || 'quiz',
    pageStyle: layout ? paperPrintStyle(layout) : '',
  })

  async function handleDelete() {
    if (!quiz) return
    if (!confirm('Delete this quiz and all its marks? This cannot be undone.')) return
    setDeleting(true)
    try {
      await remove(quiz)
      navigate(-1)
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Could not delete this quiz')
      setDeleting(false)
    }
  }

  async function handleEdit(title: string, questions: MCQuestion[]) {
    if (!quiz) return
    const edited = { ...quiz, title, questions }
    await updateQuiz(quiz.id, { title, questions })
    setQuiz(edited)
    for (const scan of remark(edited, scans)) {
      const { answers, score, question_count, question_results } = scan
      await updateScan(scan.id, { answers, score, question_count, question_results })
      setScans(prev => prev.map(s => s.id === scan.id ? scan : s))
    }
    setView('quiz')
  }

  async function deleteScan(scan: QuizScan) {
    await removeScan(scan.id)
    setScans(prev => prev.filter(s => s.id !== scan.id))
  }

  async function handleDeleteScan(scan: QuizScan) {
    if (!confirm(`Delete this mark (${scan.score}/${scan.question_count})?`)) return
    try {
      await deleteScan(scan)
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Could not delete this mark')
    }
  }

  if (loading) return (
    <div className="mcq-page-layout"><Topbar /><div className="mcq-page-loading">Loading quiz…</div></div>
  )
  if (!quiz) return (
    <div className="mcq-page-layout"><Topbar /><div className="mcq-page-loading">{error ?? 'Quiz not found.'}</div></div>
  )

  const versions = quizVersions(quiz)
  const isOwner = quiz.profile_id === profile?.id
  const openVersion = versions.find(v => v.versionNumber === openScan?.version_number)

  const topbarActions = (
    <>
      <button className="btn-topbar" onClick={() => navigate(-1)}>← Back</button>
      <div className="mcq-view-toggle mcq-no-print">
        <button
          className={`mcq-view-btn${view === 'quiz' ? ' mcq-view-btn--active' : ''}`}
          onClick={() => setView('quiz')}
        >Quiz</button>
        {isOwner && <button
          className={`mcq-view-btn${view === 'edit' ? ' mcq-view-btn--active' : ''}`}
          onClick={() => setView('edit')}
        >Edit</button>}
        <button
          className={`mcq-view-btn${view === 'results' ? ' mcq-view-btn--active' : ''}`}
          onClick={() => setView('results')}
        >Results {scans.length > 0 && `(${scans.length})`}</button>
      </div>
      {isOwner && <button className="btn-topbar btn-topbar--danger" onClick={handleDelete} disabled={deleting}>
        {deleting ? 'Deleting…' : 'Delete Quiz'}
      </button>}
      {view === 'quiz' && (
        <button className="btn-download" onClick={() => handlePrint()} disabled={!layout}>Print / Save PDF</button>
      )}
    </>
  )

  return (
    <div className="mcq-page-layout">
      <Topbar actions={topbarActions} />
      <main className="mcq-page-main">
        {view === 'results' ? (
          <div className="mcq-page-results-wrap">
            <h1 className="mcq-page-title">{quiz.title}</h1>
            <ResultsTab quiz={quiz} scans={scans} onOpen={setOpenScan} onDelete={handleDeleteScan} />
          </div>
        ) : view === 'edit' ? (
          <EditTab quiz={quiz} scanCount={scans.length} onSave={handleEdit} />
        ) : (
          <>
            <div className="mcq-page-info mcq-no-print">
              <h1 className="mcq-page-title">{quiz.title}</h1>
              <p className="mcq-page-meta">
                {quiz.question_count} questions · {quiz.version_count} versions · print double-sided for one sheet per pupil{layout?.landscape && ', landscape'}
              </p>
              {layout && layout.scale < SMALL_PRINT && (
                <p className="mcq-page-small">This quiz is long, so the questions print very small. Splitting it into two quizzes would be easier to read.</p>
              )}
            </div>
            <QuizPaper
              versions={versions}
              questions={quiz.questions}
              title={quiz.title}
              quizId={quiz.id}
              layout={layout}
              onLayout={setLayout}
              printRef={printRef}
            />
          </>
        )}
      </main>
      {openScan?.answers && openVersion && (
        <ScanEditor
          title="Marked sheet"
          quiz={quiz}
          version={openVersion}
          answers={openScan.answers}
          onSave={async answers => {
            const result = markSheet(quiz, openVersion, answers)
            await updateScan(openScan.id, result)
            setScans(prev => prev.map(s => s.id === openScan.id ? { ...s, ...result } : s))
          }}
          onDelete={() => deleteScan(openScan)}
          onClose={() => setOpenScan(null)}
        />
      )}
    </div>
  )
}
