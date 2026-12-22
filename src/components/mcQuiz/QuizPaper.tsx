import { useEffect, useRef, useState } from 'react'
import { BubbleSheet } from './BubbleSheet'
import { correctIndex } from '../../utils/mcQuizVersions'
import type { MCQuestion, MCQuizVersion } from '../../types/mcQuiz'
import './QuizPaper.css'

const LETTERS = ['A', 'B', 'C', 'D']

/**
 * Every version prints as exactly two pages, questions then answer sheet, so a
 * double-sided print gives one sheet of paper per pupil.
 *  - portrait: the questions fit one A4 page at full size.
 *  - landscape: they'd run onto a second page, so two pages go side by side, with
 *    the text only as small as it needs to be.
 */
export interface PaperLayout { landscape: boolean; scale: number }

/** Below this the print is smaller than two A4 pages shrunk onto one. */
export const SMALL_PRINT = 0.7

const MIN_SCALE = 0.4

// Kept in step with the page sizes in QuizPaper.css: A4 less 12mm margins, less a
// little slack so that rounding in the printer can't push a line onto another page
const PORTRAIT_HEIGHT_MM = 270
const PX_PER_MM = 96 / 25.4

export function paperPrintStyle({ landscape }: PaperLayout): string {
  return `
    @page { size: A4 ${landscape ? 'landscape' : 'portrait'}; margin: 12mm; }
    html, body { margin: 0; padding: 0; background: white; }
  `
}

function QuestionsPage({ version, questions, title }: { version: MCQuizVersion; questions: MCQuestion[]; title: string }) {
  return (
    <section className="qp-page qp-page--questions">
      <div className="qp-header">
        <div className="qp-title">{title}</div>
        <div className="qp-code">Version {version.code}</div>
      </div>
      <div className="qp-instructions">Choose the best answer to each question. Fill in your answers on the answer sheet.</div>
      <div className="qp-questions">
        {version.questionOrder.map((qi, i) => (
          <div key={questions[qi].id} className="qp-q">
            <div className="qp-stem"><span className="qp-num">{i + 1}.</span><span>{questions[qi].text}</span></div>
            <div className="qp-options">
              {version.optionOrders[qi].map((option, letter) => (
                <div key={option} className="qp-option">
                  <span className="qp-letter">{LETTERS[letter]}</span>
                  <span>{questions[qi].options[option]}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

function MarkScheme({ versions, questions, title }: { versions: MCQuizVersion[]; questions: MCQuestion[]; title: string }) {
  return (
    <section className="qp-page mcq-markscheme">
      <div className="mcq-ms-header">
        <div className="mcq-ms-title">TEACHER MARK SCHEME — Do not distribute</div>
        <div className="mcq-ms-subtitle">{title}</div>
      </div>
      <div className="mcq-ms-versions">
        {versions.map(v => (
          <div key={v.code} className="mcq-ms-version">
            <div className="mcq-ms-version-code">Version {v.code}</div>
            <div className="mcq-ms-key">
              {v.questionOrder.map((qi, i) => (
                <div key={qi} className="mcq-ms-row">
                  <span className="mcq-ms-qnum">Q{i + 1}</span>
                  <span className="mcq-ms-answer">{v.answerKey[i]}</span>
                  <span className="mcq-ms-correct">{questions[qi].options[correctIndex(questions[qi])]}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

/** Tries the real pages in a hidden box. One layout is used for every version. */
function measure(box: HTMLElement): PaperLayout {
  box.className = 'qp-measure qp'
  box.style.setProperty('--qp-scale', '1')
  const pages = [...box.querySelectorAll<HTMLElement>('.qp-page--questions')]
  if (pages.every(p => p.getBoundingClientRect().height <= PORTRAIT_HEIGHT_MM * PX_PER_MM)) return { landscape: false, scale: 1 }

  box.className = 'qp-measure qp qp--landscape'
  const columns = pages.map(p => p.querySelector<HTMLElement>('.qp-questions')!)
  let scale = 1
  for (; scale > MIN_SCALE; scale = Math.round((scale - 0.02) * 100) / 100) {
    box.style.setProperty('--qp-scale', String(scale))
    // Text that doesn't fit in two columns spills into a third, off to the side
    if (columns.every(c => c.scrollWidth <= c.clientWidth + 1 && c.scrollHeight <= c.clientHeight + 1)) break
  }
  return { landscape: true, scale }
}

export function QuizPaper({ versions, questions, title, quizId, layout, onLayout, printRef }: {
  versions: MCQuizVersion[]
  questions: MCQuestion[]
  title: string
  quizId: string
  layout: PaperLayout | null
  onLayout: (layout: PaperLayout) => void
  printRef: React.RefObject<HTMLDivElement | null>
}) {
  const measureRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  const [frameWidth, setFrameWidth] = useState(0)

  useEffect(() => {
    let cancelled = false
    // Widths depend on the font, so wait for it before measuring
    document.fonts.ready.then(() => { if (!cancelled && measureRef.current) onLayout(measure(measureRef.current)) })
    return () => { cancelled = true }
  }, [questions, title]) // eslint-disable-line react-hooks/exhaustive-deps

  // On screen the pages are drawn at true size, then shrunk to fit the window
  useEffect(() => {
    const frame = frameRef.current!
    const watch = new ResizeObserver(() => setFrameWidth(frame.clientWidth))
    watch.observe(frame)
    return () => watch.disconnect()
  }, [])
  const paperWidth = (layout?.landscape ? 297 : 210) * PX_PER_MM

  return (
    <div ref={frameRef}>
      <div ref={measureRef} aria-hidden="true">
        {versions.map(v => <QuestionsPage key={v.code} version={v} questions={questions} title={title} />)}
      </div>
      {layout && frameWidth > 0 && (
        <div className="qp-screen" style={{ zoom: Math.min(1, frameWidth / paperWidth) }}>
          <div ref={printRef} className={`qp${layout.landscape ? ' qp--landscape' : ''}`} style={{ '--qp-scale': layout.scale } as React.CSSProperties}>
            {versions.map(v => (
              <div key={v.code}>
                <QuestionsPage version={v} questions={questions} title={title} />
                <section className="qp-page">
                  <BubbleSheet version={v} quizTitle={title} quizId={quizId} origin={window.location.origin} />
                </section>
              </div>
            ))}
            <MarkScheme versions={versions} questions={questions} title={title} />
          </div>
        </div>
      )}
    </div>
  )
}
