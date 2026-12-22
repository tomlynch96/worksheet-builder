import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { useProfileContext } from '../context/ProfileContext'
import { useMCQuiz } from '../hooks/useMCQuiz'
import { LiveMarker } from '../components/mcQuiz/LiveMarker'
import { ScanEditor } from '../components/mcQuiz/ScanEditor'
import { authHeaders } from '../lib/authHeaders'
import { markSheet, quizVersions } from '../utils/mcQuizMarking'
import { readFrame, type SheetRead } from '../utils/omr/reader'
import type { SheetCode } from '../utils/omr/layout'
import type { MCQuiz, MCQuizVersion } from '../types/mcQuiz'
import './MarkingPage.css'

interface LoadedQuiz { quiz: MCQuiz; versions: MCQuizVersion[] }

/** A sheet marked since the page was opened. */
interface Marked {
  key: number
  quiz: MCQuiz
  version: MCQuizVersion
  answers: string[]
  score: number
  toCheck: number
  status: 'saving' | 'saved' | 'failed'
  scanId?: string
  error?: string
}

async function loadPhoto(file: File, longSide: number): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, longSide / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d', { willReadFrequently: true })!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas
}

export function MarkingPage() {
  const { quizId } = useParams<{ quizId: string }>()
  const location = useLocation()
  const { profile, loading } = useProfileContext()

  if (loading) return <div className="marking-shell"><div className="marking-loading">Loading…</div></div>
  if (!profile) {
    return (
      <div className="marking-shell">
        <div className="marking-card marking-login">
          <h1>Teacher marking</h1>
          <p>Log in to mark this sheet. If you’re a pupil, just hand your sheet in.</p>
          <Link className="marking-btn marking-btn--scan" to={`/onboarding?return=${encodeURIComponent(location.pathname + location.search)}`}>Log in</Link>
        </div>
      </div>
    )
  }
  return <Marker profileId={profile.id} startQuizId={quizId ?? null} />
}

function Marker({ profileId, startQuizId }: { profileId: string; startQuizId: string | null }) {
  const { fetchById, saveScan, updateScan, removeScan } = useMCQuiz(profileId)

  const [mode, setMode] = useState<'live' | 'photo'>('live')
  const [marked, setMarked] = useState<Marked[]>([])   // newest first
  const [showing, setShowing] = useState<number | null>(null)
  const [repeat, setRepeat] = useState<SheetRead | null>(null)
  const [editing, setEditing] = useState<number | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [oldSheetQuiz, setOldSheetQuiz] = useState<string | null>(null)
  const nextKey = useRef(1)

  // ── Quizzes, loaded as their codes are seen ──────────────────────────────
  const quizzes = useRef(new Map<string, LoadedQuiz | 'loading' | 'missing'>())
  const loadQuiz = useCallback(async (id: string): Promise<LoadedQuiz | null> => {
    const have = quizzes.current.get(id)
    if (have && typeof have !== 'string') return have
    quizzes.current.set(id, 'loading')
    const quiz = await fetchById(id).catch(() => null)
    const loaded = quiz && { quiz, versions: quizVersions(quiz) }
    quizzes.current.set(id, loaded ?? 'missing')
    if (!loaded) {
      setNotice('That quiz couldn’t be loaded. It may have been deleted, or the connection dropped.')
      setTimeout(() => { if (quizzes.current.get(id) === 'missing') quizzes.current.delete(id) }, 5000)   // then try again
    }
    return loaded
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (startQuizId) loadQuiz(startQuizId.toLowerCase()) }, [startQuizId, loadQuiz])

  const versionFor = useCallback((code: SheetCode): MCQuizVersion | null => {
    const entry = quizzes.current.get(code.quizId)
    if (!entry) loadQuiz(code.quizId)
    if (!entry || typeof entry === 'string') return null
    return entry.versions.find(v => v.versionNumber === code.versionNumber) ?? null
  }, [loadQuiz])

  // ── Recording marks ──────────────────────────────────────────────────────
  const unsaved = marked.filter(m => m.status !== 'saved').length
  useEffect(() => {
    if (!unsaved) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [unsaved])

  function patch(key: number, change: Partial<Marked>) {
    setMarked(prev => prev.map(m => m.key === key ? { ...m, ...change } : m))
  }

  async function save(entry: Marked) {
    patch(entry.key, { status: 'saving', error: undefined })
    try {
      const scan = await saveScan({
        quiz_id: entry.quiz.id,
        profile_id: profileId,
        version_number: entry.version.versionNumber,
        ...markSheet(entry.quiz, entry.version, entry.answers),
      })
      patch(entry.key, { status: 'saved', scanId: scan.id })
    } catch (err) {
      patch(entry.key, { status: 'failed', error: err instanceof Error ? err.message : 'Could not save' })
    }
  }

  function record({ quiz }: LoadedQuiz, version: MCQuizVersion, answers: string[], toCheck: number) {
    const key = nextKey.current++
    const entry: Marked = { key, quiz, version, answers, toCheck, score: markSheet(quiz, version, answers).score, status: 'saving' }
    setMarked(prev => [entry, ...prev])
    setShowing(key)
    setRepeat(null)
    setNotice(null)
    save(entry)
  }

  function recordRead(read: SheetRead): boolean {
    const loaded = quizzes.current.get(read.code.quizId)
    const version = versionFor(read.code)
    if (!loaded || typeof loaded === 'string' || !version) return false
    record(loaded, version, read.answers.map(a => a.value), read.answers.filter(a => a.check).length)
    return true
  }

  function handleRead(read: SheetRead, isRepeat: boolean) {
    setOldSheetQuiz(null)
    if (isRepeat) { setRepeat(read); return }
    if (recordRead(read)) navigator.vibrate?.(60)
  }

  async function saveCorrection(entry: Marked, answers: string[]) {
    const result = markSheet(entry.quiz, entry.version, answers)
    if (entry.scanId) await updateScan(entry.scanId, result)
    const corrected = { answers, score: result.score, toCheck: 0 }
    patch(entry.key, corrected)
    if (!entry.scanId) save({ ...entry, ...corrected })
  }

  async function deleteMark(entry: Marked) {
    if (entry.scanId) await removeScan(entry.scanId)
    setMarked(prev => prev.filter(m => m.key !== entry.key))
    if (showing === entry.key) setShowing(null)
  }

  const latest = marked.find(m => m.key === showing) ?? null
  const latestNumber = latest ? marked.length - marked.indexOf(latest) : 0
  const editEntry = marked.find(m => m.key === editing) ?? null
  const resultsQuizId = marked[0]?.quiz.id ?? startQuizId

  return (
    <div className="marker">
      <header className="marker-bar">
        <Link to={resultsQuizId ? `/quiz/${resultsQuizId}?view=results` : '/follow-ups'} className="marker-link">
          {resultsQuizId ? '← Results' : '← Follow ups'}
        </Link>
        <span className="marker-count">{marked.length} marked</span>
        <button className="marker-link" onClick={() => { setMode(m => m === 'live' ? 'photo' : 'live'); setNotice(null) }}>
          {mode === 'live' ? 'Use photos' : 'Live camera'}
        </button>
      </header>

      {mode === 'live' ? (
        <LiveMarker
          paused={editing !== null}
          versionFor={versionFor}
          onRead={handleRead}
          onOldSheet={code => setOldSheetQuiz(code.quizId)}
          onNoCamera={reason => { setMode('photo'); setNotice(reason) }}
        />
      ) : (
        <PhotoMarker
          quizId={oldSheetQuiz ?? startQuizId}
          loadQuiz={loadQuiz}
          onRead={recordRead}
          onAnswers={(loaded, version, answers) => record(loaded, version, answers, answers.filter(a => a.length !== 1).length)}
        />
      )}

      <section className="marker-panel" aria-live="polite">
        {notice && <div className="marker-notice">{notice}</div>}
        {mode === 'live' && oldSheetQuiz && (
          <div className="marker-notice">
            This sheet was printed before live marking. Mark it from a photo, or print the quiz again.
            <button className="marker-small-btn" onClick={() => setMode('photo')}>Use photos</button>
          </div>
        )}
        {repeat && (
          <div className="marker-notice">
            Same answers as the last sheet, so it wasn’t counted again.
            <button className="marker-small-btn" onClick={() => recordRead(repeat)}>It’s a different pupil</button>
          </div>
        )}
        {latest && (
          <div className="marker-latest">
            <div className="marker-score">{latest.score}<span>/{latest.version.questionOrder.length}</span></div>
            <div className="marker-latest-info">
              <strong>Sheet {latestNumber}</strong>
              <span className={latest.status === 'failed' ? 'marker-bad' : ''}>
                {latest.status === 'saved' ? '✓ Saved' : latest.status === 'saving' ? 'Saving…' : latest.error}
              </span>
              {latest.toCheck > 0 && <span className="marker-check">{latest.toCheck} answer{latest.toCheck !== 1 ? 's' : ''} to check</span>}
            </div>
            {latest.status === 'failed'
              ? <button className="marker-small-btn" onClick={() => save(latest)}>Try again</button>
              : <button className="marker-small-btn" onClick={() => setEditing(latest.key)} disabled={latest.status === 'saving'}>Correct</button>}
          </div>
        )}
        {marked.length > 0 && (
          <div className="marker-list">
            {marked.map((m, i) => (
              <button
                key={m.key}
                className={`marker-chip${m.status === 'failed' ? ' marker-chip--bad' : m.toCheck ? ' marker-chip--check' : ''}`}
                onClick={() => m.status === 'failed' ? save(m) : setEditing(m.key)}
                disabled={m.status === 'saving'}
              >
                <small>{marked.length - i}</small> {m.score}/{m.version.questionOrder.length}
                {m.status === 'failed' && ' retry'}
              </button>
            ))}
          </div>
        )}
        {!latest && !notice && !oldSheetQuiz && mode === 'live' && (
          <p className="marker-help">Hold the phone over each sheet in turn. Marks appear on the sheet and save by themselves. Nothing is photographed or sent anywhere.</p>
        )}
      </section>

      {editEntry && (
        <ScanEditor
          title={`Sheet ${marked.length - marked.indexOf(editEntry)}`}
          quiz={editEntry.quiz}
          version={editEntry.version}
          answers={editEntry.answers}
          onSave={answers => saveCorrection(editEntry, answers)}
          onDelete={() => deleteMark(editEntry)}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}

// ── Photos ───────────────────────────────────────────────────────────────────
// New sheets are read on the device, a pile at a time. Sheets printed before live
// marking have no corner squares, so those go to the AI reader once the teacher agrees.

function PhotoMarker({ quizId, loadQuiz, onRead, onAnswers }: {
  quizId: string | null
  loadQuiz: (id: string) => Promise<LoadedQuiz | null>
  onRead: (read: SheetRead) => boolean
  onAnswers: (loaded: LoadedQuiz, version: MCQuizVersion, answers: string[]) => void
}) {
  const [busy, setBusy] = useState<string | null>(null)
  const [unread, setUnread] = useState<{ file: File; quizId: string | null; error?: string }[]>([])
  const [consented, setConsented] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  async function readOnDevice(file: File): Promise<{ done: boolean; quizId: string | null }> {
    let seen: SheetCode | null = null
    for (const size of [1280, 2000]) {
      const canvas = await loadPhoto(file, size)
      const img = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height)
      // First pass finds out which quiz this is, so it can be loaded before reading the answers
      let code: SheetCode | null = null
      readFrame(img, c => { code = c; return null })
      const found = code as SheetCode | null
      if (!found) {
        const { result } = readFrame(img, () => null)
        if (result.kind === 'old-format') return { done: false, quizId: result.code.quizId }
        continue
      }
      seen = found
      const loaded = await loadQuiz(found.quizId)
      const count = loaded?.versions.find(v => v.versionNumber === found.versionNumber)?.questionOrder.length
      if (!count) break
      const { result } = readFrame(img, () => count)
      if (result.kind === 'read' && onRead(result.read)) return { done: true, quizId: found.quizId }
    }
    return { done: false, quizId: seen?.quizId ?? null }
  }

  async function handleFiles(files: File[]) {
    const missed: typeof unread = []
    for (const [i, file] of files.entries()) {
      setBusy(`Marking ${i + 1} of ${files.length}…`)
      try {
        const { done, quizId: seen } = await readOnDevice(file)
        if (!done) missed.push({ file, quizId: seen ?? quizId })
      } catch {
        missed.push({ file, quizId, error: 'This file couldn’t be opened as a photo.' })
      }
    }
    setUnread(prev => [...prev, ...missed])
    setBusy(null)
  }

  async function readWithAI() {
    const left: typeof unread = []
    for (const [i, item] of unread.entries()) {
      setBusy(`Reading ${i + 1} of ${unread.length}…`)
      try {
        const loaded = item.quizId ? await loadQuiz(item.quizId) : null
        if (!loaded) throw new Error('Can’t tell which quiz this is. Open marking from the quiz’s own page and try again.')
        const canvas = await loadPhoto(item.file, 1600)
        const res = await fetch('/api/scan-bubble-sheet', {
          method: 'POST',
          headers: await authHeaders(),
          body: JSON.stringify({
            imageBase64: canvas.toDataURL('image/jpeg', 0.85).split(',')[1],
            imageMimeType: 'image/jpeg',
            questionCount: loaded.quiz.questions.length,
            versionCodes: loaded.versions.map(v => v.code),
          }),
        })
        const data = await res.json().catch(() => ({})) as { versionCode?: string; answers?: string[]; error?: string }
        if (!res.ok) throw new Error(data.error || `Error ${res.status}`)
        const version = loaded.versions.find(v => v.code === data.versionCode)
        if (!version || !data.answers) throw new Error('Could not read this sheet.')
        onAnswers(loaded, version, data.answers)
      } catch (err) {
        left.push({ ...item, error: err instanceof Error ? err.message : 'Could not read this sheet.' })
      }
    }
    setUnread(left)
    setBusy(null)
  }

  return (
    <div className="photo-view">
      <p>Choose photos of answer sheets, one sheet in each photo. You can pick a whole pile at once.</p>
      <button className="marking-btn marking-btn--capture" onClick={() => inputRef.current?.click()} disabled={!!busy}>
        {busy ?? 'Choose or take photos'}
      </button>
      <input
        ref={inputRef} type="file" accept="image/*" multiple hidden
        onChange={e => { const files = [...(e.target.files ?? [])]; e.target.value = ''; if (files.length) handleFiles(files) }}
      />
      {unread.length > 0 && !busy && (
        <div className="marking-privacy-notice">
          <p className="marking-privacy-text">
            <strong>{unread.length} photo{unread.length !== 1 ? 's' : ''} couldn’t be read on this device.</strong> Retake {unread.length !== 1 ? 'them' : 'it'} with all four black corners showing, or, for sheets printed before live marking, use the AI reader. That sends the photo to an AI service, so it must not show a pupil’s name.
          </p>
          <ul className="photo-errors">
            {unread.map((u, i) => <li key={i}>{u.file.name}{u.error ? `: ${u.error}` : ''}</li>)}
          </ul>
          <label className="marking-consent-label">
            <input type="checkbox" checked={consented} onChange={e => setConsented(e.target.checked)} />
            No pupil names or other identifying details are visible in these photos.
          </label>
          <div className="photo-actions">
            <button className="marker-small-btn" onClick={readWithAI} disabled={!consented}>Read with AI</button>
            <button className="marker-small-btn" onClick={() => setUnread([])}>Clear</button>
          </div>
        </div>
      )}
    </div>
  )
}
