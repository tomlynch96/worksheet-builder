import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BoardTag } from '../components/BoardTag'
import { Topbar } from '../components/layout/Topbar'
import { NewSheetWizard } from '../components/NewSheetWizard'
import { WelcomeModal } from '../components/WelcomeModal'
import { WrappedLoginPopup } from '../components/wrapped/WrappedLoginPopup'
import { useProfileContext } from '../context/ProfileContext'
import { useSupabaseWorksheets, type WorksheetEntry } from '../hooks/useSupabaseWorksheets'
import { useMCQuiz } from '../hooks/useMCQuiz'
import { useWelcomeConfig } from '../hooks/useAppConfig'
import { offeringLabel } from '../data/qualifications'
import { TUTORIAL_WORKSHEET } from '../data/tutorialWorksheet'
import type { Worksheet } from '../types/worksheet'
import './Home.css'

function RecentRow({
  entry,
  quizId,
  onClick,
}: {
  entry: WorksheetEntry
  quizId?: string
  onClick: (w: Worksheet) => void
}) {
  const tierLabel = entry.tier === 'higher' ? 'Higher' : entry.tier === 'foundation' ? 'Foundation' : ''

  return (
    <li className="recent-row">
      <button className="recent-row-open" onClick={() => onClick(entry.worksheet)}>
        <span className="recent-row-name">
          <span className="recent-row-title">{entry.title || 'Untitled'}</span>
          {entry.topic && <span className="recent-row-topic">{entry.topic}</span>}
        </span>
        <span className="recent-row-course">
          <BoardTag board={entry.exam_board} label={offeringLabel(entry.qualification_id, entry.exam_board)} />
          {tierLabel}
        </span>
        <span className="recent-row-count">
          {entry.question_count} question{entry.question_count !== 1 ? 's' : ''}
        </span>
        <span className="recent-row-date">
          {new Date(entry.updated_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
        </span>
      </button>
      {quizId && <Link className="recent-row-quiz" to={`/quiz/${quizId}`}>1 follow-up quiz</Link>}
    </li>
  )
}

export function Home() {
  const { profile, acceptWelcome } = useProfileContext()
  const navigate = useNavigate()
  const { entries, loading , fetchFullWorksheet } = useSupabaseWorksheets(profile?.id ?? null, { summary: true })
  const { getByWorksheetId } = useMCQuiz(profile?.id ?? null)
  const { config: welcomeConfig, loading: welcomeLoading } = useWelcomeConfig()
  const [showWizard, setShowWizard] = useState(false)

  const showWelcome = profile && !profile.welcome_seen && !welcomeLoading

  function handleWizardGenerated(worksheet: Worksheet, worksheetType: string) {
    setShowWizard(false)
    navigate('/editor', { state: { worksheet, aiGenerated: worksheetType !== 'blank', worksheetType } })
  }

  // List entries are summaries (figure images stripped), so load the full
  // sheet before opening — otherwise autosave would drop its images.
  async function handleOpenSheet(summary: Worksheet) {
    const worksheet = await fetchFullWorksheet(summary.id)
    if (!worksheet) { alert('Could not open this worksheet — please try again.'); return }
    navigate('/editor', { state: { worksheet } })
  }

  const recent = entries.slice(0, 8)

  return (
    <div className="home-layout">
      <Topbar />

      <main className="home-main">
        <section className="home-hello">
          <div>
            <h1>Hello{profile?.name && profile.name !== 'Teacher' ? `, ${profile.name}` : ''}</h1>
            <p>What are you making today?</p>
            <div className="home-hello-ctas">
              <button className="home-cta" onClick={() => setShowWizard(true)}>
                + New worksheet
              </button>
              {profile?.is_admin && (
                <button className="home-cta home-cta--secondary" onClick={() => navigate('/exam/new')}>
                  + New exam
                </button>
              )}
            </div>
          </div>
          <img className="home-hello-plane" src="/doodles/plane.svg" alt="" />
        </section>

        {/* Recent sheets */}
        <section className="home-section">
          <div className="home-section-header">
            <h2 className="home-section-title">Recent worksheets</h2>
            {entries.length > 8 && (
              <Link className="home-section-link" to="/gallery">View all</Link>
            )}
          </div>

          {loading ? (
            <div className="home-loading">Loading…</div>
          ) : entries.length === 0 ? (
            <div className="home-empty">
              <p>No worksheets yet. Create your first one above.</p>
            </div>
          ) : (
            <ul className="home-recent">
              {recent.map(entry => (
                <RecentRow
                  key={entry.id}
                  entry={entry}
                  quizId={getByWorksheetId(entry.id)?.id}
                  onClick={handleOpenSheet}
                />
              ))}
            </ul>
          )}
        </section>
      </main>

      {showWizard && (
        <NewSheetWizard
          onGenerated={handleWizardGenerated}
          onCancel={() => setShowWizard(false)}
        />
      )}

      {/* Never stack Wrapped on the welcome tour */}
      {profile && !showWelcome && !welcomeLoading && !showWizard && (
        <WrappedLoginPopup profileId={profile.id} name={profile.name} />
      )}

      {showWelcome && (
        <WelcomeModal
          config={welcomeConfig}
          onAccept={async () => {
            await acceptWelcome()
            navigate('/editor', {
              state: {
                worksheet: { ...TUTORIAL_WORKSHEET, id: crypto.randomUUID() },
                tutorialMode: true,
              },
            })
          }}
        />
      )}
    </div>
  )
}
