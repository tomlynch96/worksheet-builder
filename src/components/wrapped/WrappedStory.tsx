import { useCallback, useEffect, useMemo, useState } from 'react'
import type { WrappedStats } from '../../hooks/useWrappedStats'
import { drawSummaryImage } from './summaryImage'
import { SECRET_COPY, AI_COPY } from './copy'
import './WrappedStory.css'

interface Props {
  stats: WrappedStats
  name: string
  onClose: () => void
}

const pct = (n: number) => `${Math.round(n * 100)}%`
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

interface Slide {
  key: string
  theme: string
  render: () => React.ReactNode
}

function buildSlides(stats: WrappedStats, name: string): Slide[] {
  const firstName = name.split(' ')[0] || 'Teacher'
  const period = stats.allTime ? 'so far' : `in ${stats.year}`
  const slides: Slide[] = []

  slides.push({
    key: 'intro',
    theme: 'intro',
    render: () => (
      <>
        <p className="wr-kicker">The Worksheet Project</p>
        <h1 className="wr-huge">Wrapped<br /><span className="wr-year">{stats.allTime ? 'All time' : stats.year}</span></h1>
        <p className="wr-lead">{firstName}, you made <strong>{plural(stats.totalSheets, 'worksheet')}</strong> {period}.</p>
        <p className="wr-sub">That’s {plural(stats.totalQuestions, 'question')} for your students to work through on paper.</p>
        <p className="wr-hint">Tap to see how you taught →</p>
      </>
    ),
  })

  if (stats.subject) {
    const s = stats.subject
    slides.push({
      key: 'subject',
      theme: 'subject',
      render: () => (
        <>
          <p className="wr-kicker">Your favourite subject</p>
          <h1 className="wr-big wr-pop">{s.name}</h1>
          <ul className="wr-stats">
            <li><span className="wr-num">{s.sheets}</span><span>{s.sheets === 1 ? 'worksheet' : 'worksheets'} · {pct(s.share)} of everything you made</span></li>
            <li><span className="wr-num">{s.questions}</span><span>{s.questions === 1 ? 'question' : 'questions'} set</span></li>
            {s.topQualification && <li><span className="wr-num wr-num--sm">Most taught</span><span>{s.topQualification}</span></li>}
            {s.topTopic && <li><span className="wr-num wr-num--sm">On repeat</span><span>{s.topTopic}</span></li>}
          </ul>
          {s.runnerUp
            ? <p className="wr-sub">{s.runnerUp.name} came second with {plural(s.runnerUp.sheets, 'sheet')}.</p>
            : <p className="wr-sub">No other subject came close. Total loyalty.</p>}
        </>
      ),
    })
  }

  if (stats.block) {
    const b = stats.block
    slides.push({
      key: 'block',
      theme: 'block',
      render: () => (
        <>
          <p className="wr-kicker">Your favourite block</p>
          <h1 className="wr-big wr-pop">{b.name}</h1>
          <ul className="wr-stats">
            <li><span className="wr-num">{b.count}</span><span>used, {pct(b.share)} of all your blocks</span></li>
            <li><span className="wr-num">{b.perSheet.toFixed(1)}</span><span>per worksheet on average</span></li>
            <li><span className="wr-num">{b.sheetsWithIt}</span><span>of your {plural(stats.totalSheets, 'sheet')} had at least one</span></li>
          </ul>
          <p className="wr-sub">
            {b.runnerUp ? `Runner-up: ${b.runnerUp.name} (${b.runnerUp.count}). ` : ''}
            You used {plural(b.distinctTypes, 'different block type')} in total.
          </p>
        </>
      ),
    })
  }

  const sc = stats.secrets
  slides.push({
    key: 'secrets',
    theme: 'secrets',
    render: () => (
      <>
        <p className="wr-kicker">Do you keep secrets?</p>
        <h1 className="wr-big wr-pop">{SECRET_COPY[sc.verdict].title}</h1>
        <div className="wr-meter" aria-hidden>
          <div className="wr-meter-fill" style={{ width: pct(sc.rate) }} />
        </div>
        <p className="wr-meter-label"><strong>{pct(sc.rate)}</strong> of your worksheets stayed private</p>
        <ul className="wr-stats">
          <li><span className="wr-num">{sc.kept}</span><span>kept to yourself{sc.optedOut ? ` (${sc.optedOut} on purpose)` : ''}</span></li>
          <li><span className="wr-num">{sc.shared}</span><span>shared to the Public Library</span></li>
        </ul>
        <p className="wr-sub">
          {sc.verdict === 'vault' && 'Your best work is a closely guarded secret. Other teachers would love to see it.'}
          {sc.verdict === 'selective' && 'You share the good stuff and keep the rest close.'}
          {sc.verdict === 'open_book' && 'Colleagues everywhere are teaching with your sheets. Thank you.'}
        </p>
        <span className="wr-badge">{SECRET_COPY[sc.verdict].tag}</span>
      </>
    ),
  })

  const ai = stats.ai
  slides.push({
    key: 'ai',
    theme: 'ai',
    render: () => (
      <>
        <p className="wr-kicker">How much do you trust AI?</p>
        <h1 className="wr-big wr-pop">{AI_COPY[ai.verdict].title}</h1>
        {ai.verdict === 'none' ? (
          <p className="wr-lead">Every one of your sheets was built by hand. Not a single AI draft in sight.</p>
        ) : (
          <>
            <div className="wr-meter" aria-hidden>
              <div className="wr-meter-fill" style={{ width: pct(ai.editRate) }} />
            </div>
            <p className="wr-meter-label">You edited <strong>{pct(ai.editRate)}</strong> of AI drafts before using them</p>
            <ul className="wr-stats">
              <li><span className="wr-num">{ai.aiSheets}</span><span>{ai.aiSheets === 1 ? 'sheet' : 'sheets'} started from AI</span></li>
              <li><span className="wr-num">{ai.totalChanges}</span><span>block{ai.totalChanges === 1 ? '' : 's'} added, cut or rewritten</span></li>
              {ai.stemsEdited > 0 && <li><span className="wr-num">{ai.stemsEdited}</span><span>question stem{ai.stemsEdited === 1 ? '' : 's'} reworded</span></li>}
            </ul>
            <p className="wr-sub">
              {ai.verdict === 'trusting' && 'Most AI drafts went straight to the printer. Your red pen misses you.'}
              {ai.verdict === 'verify' && 'You check the AI’s work, and fix it when it matters.'}
              {ai.verdict === 'red_pen' && 'Almost nothing leaves without your touch. That’s what makes a sheet good.'}
            </p>
          </>
        )}
        <span className="wr-badge">{AI_COPY[ai.verdict].tag}</span>
      </>
    ),
  })

  slides.push({ key: 'summary', theme: 'summary', render: () => null })
  return slides
}

export function WrappedStory({ stats, name, onClose }: Props) {
  const slides = buildSlides(stats, name)
  const [index, setIndex] = useState(0)
  const last = slides.length - 1
  const onSummary = index === last

  const next = useCallback(() => setIndex(i => Math.min(i + 1, last)), [last])
  const prev = useCallback(() => setIndex(i => Math.max(i - 1, 0)), [])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); next() }
      else if (e.key === 'ArrowLeft') prev()
      else if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [next, prev, onClose])

  // Draw the summary image only once the last slide is reached
  const [reachedSummary, setReachedSummary] = useState(false)
  if (onSummary && !reachedSummary) setReachedSummary(true)
  const imageUrl = useMemo(
    () => (reachedSummary ? drawSummaryImage(stats, name) : null),
    [reachedSummary, stats, name],
  )

  const slide = slides[index]
  const isSummary = slide.key === 'summary'

  return (
    <div className="wr-backdrop" role="dialog" aria-modal="true" aria-label="The Worksheet Project Wrapped">
      <div className={`wr-card wr-theme--${slide.theme}`}>
        <div className="wr-progress">
          {slides.map((s, i) => (
            <button
              key={s.key}
              className={`wr-progress-seg${i <= index ? ' wr-progress-seg--done' : ''}`}
              onClick={() => setIndex(i)}
              aria-label={`Go to slide ${i + 1}`}
            />
          ))}
        </div>
        <button className="wr-close" onClick={onClose} aria-label="Close">×</button>

        {!isSummary && (
          <>
            <button className="wr-tap wr-tap--prev" onClick={prev} aria-label="Previous" />
            <button className="wr-tap wr-tap--next" onClick={next} aria-label="Next" />
          </>
        )}

        <div className="wr-body" key={slide.key}>
          {isSummary ? (
            <>
              <p className="wr-kicker">Your year on paper</p>
              {imageUrl
                ? <img className="wr-summary-img" src={imageUrl} alt="Your Worksheet Project Wrapped summary" />
                : <div className="wr-summary-img wr-summary-img--loading" />}
              <div className="wr-summary-actions">
                {imageUrl && (
                  <a className="wr-btn wr-btn--primary" href={imageUrl} download={`worksheet-project-wrapped-${stats.allTime ? 'all-time' : stats.year}.png`}>
                    Download image
                  </a>
                )}
                <button className="wr-btn" onClick={() => setIndex(0)}>Replay</button>
                <button className="wr-btn" onClick={onClose}>Done</button>
              </div>
            </>
          ) : slide.render()}
        </div>
      </div>
    </div>
  )
}
