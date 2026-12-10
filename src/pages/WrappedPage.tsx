import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Topbar } from '../components/layout/Topbar'
import { WrappedStory } from '../components/wrapped/WrappedStory'
import { useProfileContext } from '../context/ProfileContext'
import { useWrappedStats } from '../hooks/useWrappedStats'
import './WrappedPage.css'

export function WrappedPage() {
  const { profile } = useProfileContext()
  const navigate = useNavigate()
  const { stats, loading } = useWrappedStats(profile?.id ?? null)
  const [open, setOpen] = useState(true)

  return (
    <div className="wrapped-page">
      <Topbar />
      <main className="wrapped-main">
        <p className="wrapped-kicker">The Worksheet Project</p>
        <h1 className="wrapped-title">Wrapped {stats && !stats.allTime ? stats.year : ''}</h1>
        {loading ? (
          <p className="wrapped-text">Unwrapping your year…</p>
        ) : stats ? (
          <>
            <p className="wrapped-text">Your year of paper-first teaching: favourite subject, favourite block, how you share, and how much you trust AI.</p>
            <button className="wrapped-play" onClick={() => setOpen(true)}>▶ Play my Wrapped</button>
          </>
        ) : (
          <>
            <p className="wrapped-text">Make a few worksheets and your Wrapped will appear here.</p>
            <button className="wrapped-play" onClick={() => navigate('/')}>Make a worksheet</button>
          </>
        )}
      </main>
      {open && stats && profile && (
        <WrappedStory stats={stats} name={profile.name} onClose={() => setOpen(false)} />
      )}
    </div>
  )
}
