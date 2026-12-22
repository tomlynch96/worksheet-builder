import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Topbar } from '../components/layout/Topbar'
import { WorksheetPreview } from '../components/preview/WorksheetPreview'
import { useProfileContext } from '../context/ProfileContext'
import { useWaitlist } from '../hooks/useWaitlist'
import { supabase, isConfigured } from '../lib/supabase'
import { PAPER_PHYSICS_PRODUCT, PREVIEW_CHAPTER } from '../data/paperPhysics'
import type { Worksheet } from '../types/worksheet'
import './PaperPhysicsPage.css'

interface PreviewSheet { id: string; title: string; worksheet: Worksheet }

const LOG_IN = '/onboarding?return=/paper-physics'

function WaitlistButton({ signedIn, joined, loading, saving, onJoin }: { signedIn: boolean; joined: boolean; loading: boolean; saving: boolean; onJoin: () => void }) {
  if (!signedIn && !loading) return <Link className="pp-cta" to={LOG_IN}>Sign up to join the waitlist</Link>
  if (joined) return <span className="pp-joined">✓ You're on the waitlist</span>
  return (
    <button className="pp-cta" onClick={onJoin} disabled={loading || saving}>
      {saving ? 'Joining…' : 'Join the waitlist'}
    </button>
  )
}

export function PaperPhysicsPage() {
  const { profile, loading: profileLoading } = useProfileContext()
  const waitlist = useWaitlist(PAPER_PHYSICS_PRODUCT, profile?.id ?? null)
  const [sheets, setSheets] = useState<PreviewSheet[] | null>(isConfigured ? null : [])

  useEffect(() => {
    if (!isConfigured) return
    const ids = PREVIEW_CHAPTER.sheets.map(s => s.id)
    supabase.from('worksheets').select('id, blocks').in('id', ids).eq('is_public', true)
      .then(({ data }) => {
        const byId = new Map((data ?? []).map(r => [r.id as string, r]))
        setSheets(PREVIEW_CHAPTER.sheets.flatMap(s => {
          const row = byId.get(s.id)
          return row ? [{ id: s.id, title: s.title, worksheet: { id: s.id, blocks: row.blocks as Worksheet['blocks'], showLines: false } }] : []
        }))
      })
  }, [])

  const button = <WaitlistButton {...waitlist} signedIn={Boolean(profile)} loading={profileLoading || waitlist.loading} onJoin={waitlist.join} />

  return (
    <div className="pp-layout">
      <Topbar actions={!profile && !profileLoading ? <Link className="sp-auth-btn" to={LOG_IN}>Log in or sign up</Link> : undefined} />

      <main className="pp-main">
        {/* ── Hero ── */}
        <section className="pp-hero">
          <div className="pp-hero-text">
            <span className="pp-tag">Coming soon</span>
            <h1>Paper Physics</h1>
            <p className="pp-lead">
              The full AS and A Level physics course as one printed workbook, with extra digital tools for the teachers who use it.
            </p>
            <div className="pp-hero-ctas">
              {button}
              <a className="pp-link" href="#preview">Read the preview chapter</a>
            </div>
            {waitlist.error && <p className="pp-error">{waitlist.error}</p>}
          </div>
          <img className="pp-hero-doodle" src="/doodles/rocket.svg" alt="" />
        </section>

        {/* ── How it is written ── */}
        <section className="pp-section">
          <h2 className="pp-section-title">How every sheet is written</h2>
          <ul className="pp-principles">
            <li><strong>It starts very simply.</strong> A cloze, a match-up or an easy multiple-choice question, so every pupil can begin.</li>
            <li><strong>It builds in the smallest possible steps.</strong> One new idea at a time, never two.</li>
            <li><strong>Each step is practised before steps are combined.</strong> Plenty of repetition, then the exam-style questions.</li>
            <li><strong>It is made for paper.</strong> Working on paper means no need for devices.</li>
          </ul>
        </section>

        {/* ── Preview chapter ── */}
        <section className="pp-section" id="preview">
          <h2 className="pp-section-title">Preview chapter: {PREVIEW_CHAPTER.title}</h2>
          <ol className="pp-contents">
            {PREVIEW_CHAPTER.sheets.map(s => (
              <li key={s.id}><a href={`#sheet-${s.id}`}>{s.title}</a></li>
            ))}
          </ol>

          {sheets === null ? (
            <p className="pp-muted">Loading the chapter…</p>
          ) : sheets.length === 0 ? (
            <p className="pp-muted">The preview chapter could not be loaded.</p>
          ) : (
            sheets.map((s, i) => (
              <div key={s.id} className="pp-sheet" id={`sheet-${s.id}`}>
                <h3 className="pp-sheet-title"><span>{i + 1}</span>{s.title}</h3>
                <div className="pp-pages">
                  <WorksheetPreview worksheet={s.worksheet} mode="worksheet" />
                </div>
              </div>
            ))
          )}
        </section>

        {/* ── Teacher extras ── */}
        <section className="pp-section">
          <h2 className="pp-section-title">Extra for teachers who use the book</h2>

          <div className="pp-perk">
            <div className="pp-perk-text">
              <h3>The whole book inside Claude or ChatGPT</h3>
              <p>
                Connect The Worksheet Project to Claude or ChatGPT and your AI assistant can reach every question, diagram,
                worked example and explanation in the book, ready to feed into your lessons.
              </p>
              <p className="pp-perk-label">Ask it things like</p>
              <ul className="pp-prompts">
                <li>"Make a ten-minute starter on stopping potential from the book's questions."</li>
                <li>"Give me the photoelectric effect diagram and three questions to go with it."</li>
                <li>"Write a worked example on de Broglie wavelength in the book's style for my slides."</li>
              </ul>
              {profile && <p className="pp-muted">You can try the connector now: the steps are on your <Link to="/">homepage</Link> and <Link to="/profile">profile</Link>.</p>}
            </div>
          </div>

          <div className="pp-perk">
            <div className="pp-perk-text">
              <h3>A follow-up quiz for every worksheet</h3>
              <p>Every sheet in the book has a short multiple-choice quiz to check it stuck, marked by your phone.</p>
              <ol className="pp-steps">
                <li><strong>Print it</strong> in as many versions as you need. The questions and options are shuffled in each, so copying a neighbour doesn't work.</li>
                <li><strong>Pupils fill in the bubbles</strong> on paper, a lesson or a week later.</li>
                <li><strong>Hold your phone over each sheet.</strong> The marks appear on the screen as you go, with no clicking.</li>
                <li><strong>The marks are saved</strong> with the quiz, so you can see what to go back over.</li>
              </ol>
            </div>
            <figure className="pp-perk-media">
              <img src="/features/quiz.webp" width={776} height={634} alt="A pupil answer sheet marked through a phone camera, with ticks and a cross drawn over the answers" />
              <figcaption>Marking a quiz with a phone camera.</figcaption>
            </figure>
          </div>

          <div className="pp-perk">
            <div className="pp-perk-text">
              <h3>Recall check-ins that know where you are</h3>
              <p>
                Put the book into your scheme of work and, at any point in the year, make a recall sheet on everything your
                class has covered so far. Older topics come back at spaced intervals, so nothing is left to fade.
              </p>
            </div>
          </div>
        </section>

        {/* ── Close ── */}
        <section className="pp-close">
          <h2>Be first to get Paper Physics</h2>
          <p>Join the waitlist and we'll let you know as soon as the book is ready.</p>
          {button}
        </section>
      </main>
    </div>
  )
}
