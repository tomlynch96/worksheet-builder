import { useState } from 'react'
import { describeAnswer, markSheet } from '../../utils/mcQuizMarking'
import type { MCQuiz, MCQuizVersion } from '../../types/mcQuiz'
import './ScanEditor.css'

const CHOICES = ['A', 'B', 'C', 'D', '']

/** One marked sheet, question by question. Tap a letter to correct what was read. */
export function ScanEditor({ title, quiz, version, answers, onSave, onDelete, onClose }: {
  title: string
  quiz: MCQuiz
  version: MCQuizVersion
  answers: string[]
  onSave: (answers: string[]) => Promise<void>
  onDelete: () => Promise<void>
  onClose: () => void
}) {
  const [draft, setDraft] = useState(answers)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const changed = draft.some((a, i) => a !== answers[i])

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError(null)
    try {
      await action()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
      setBusy(false)
    }
  }

  return (
    <div className="scan-ed-overlay" onClick={e => { if (e.target === e.currentTarget && !busy) onClose() }}>
      <div className="scan-ed" role="dialog" aria-label={title}>
        <div className="scan-ed-head">
          <div>
            <div className="scan-ed-title">{title}</div>
            <div className="scan-ed-sub">Version {version.code} · tap a letter to correct it</div>
          </div>
          <div className="scan-ed-score">{markSheet(quiz, version, draft).score}/{version.questionOrder.length}</div>
        </div>
        <div className="scan-ed-rows">
          {version.questionOrder.map((qi, i) => {
            const key = version.answerKey[i]
            const right = draft[i] === key
            const unclear = draft[i].length !== 1
            return (
              <div key={qi} className={`scan-ed-row${unclear ? ' scan-ed-row--check' : ''}`}>
                <span className={`scan-ed-icon scan-ed-icon--${right ? 'right' : 'wrong'}`}>{right ? '✓' : '✗'}</span>
                <div className="scan-ed-body">
                  <div className="scan-ed-q">{i + 1}. {quiz.questions[qi].text}</div>
                  {!right && <div className="scan-ed-info">Read as {describeAnswer(draft[i])} · right answer {key}</div>}
                </div>
                <div className="scan-ed-choices">
                  {CHOICES.map(c => (
                    <button
                      key={c}
                      className={`scan-ed-choice${draft[i] === c || (c && draft[i].includes(c)) ? ' scan-ed-choice--on' : ''}`}
                      aria-label={`Question ${i + 1}: ${c || 'blank'}`}
                      disabled={busy}
                      onClick={() => setDraft(d => d.map((a, j) => j === i ? c : a))}
                    >{c || '–'}</button>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
        {error && <p className="scan-ed-error">{error}</p>}
        <div className="scan-ed-actions">
          <button className="scan-ed-btn scan-ed-btn--delete" disabled={busy} onClick={() => run(onDelete)}>Delete this mark</button>
          <button className="scan-ed-btn" disabled={busy} onClick={onClose}>Close</button>
          {changed && <button className="scan-ed-btn scan-ed-btn--save" disabled={busy} onClick={() => run(() => onSave(draft))}>Save</button>}
        </div>
      </div>
    </div>
  )
}
