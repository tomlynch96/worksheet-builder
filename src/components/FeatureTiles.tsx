import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useProfileContext } from '../context/ProfileContext'
import { useWaitlist } from '../hooks/useWaitlist'
import { PAPER_PHYSICS_PRODUCT } from '../data/paperPhysics'
import './FeatureTiles.css'

// "What's new" tiles above the homepage greeting. One per feature; keep them
// short — the full instructions live where the feature does.
export function FeatureTiles() {
  const endpoint = `${window.location.origin}/api/mcp`
  const [copied, setCopied] = useState(false)
  const [showSteps, setShowSteps] = useState(false)
  const { profile } = useProfileContext()
  const waitlist = useWaitlist(PAPER_PHYSICS_PRODUCT, profile?.id ?? null)

  async function copyEndpoint() {
    try {
      await navigator.clipboard.writeText(endpoint)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch { /* clipboard blocked: the URL is on screen to copy by hand */ }
  }

  return (
    <section className="feature-tiles" aria-label="New features">
      <article className="feature-tile">
        <div className="feature-tile-head">
          <span className="feature-tile-tag">New</span>
          <h2 className="feature-tile-title">Make worksheets in Claude</h2>
        </div>
        <p className="feature-tile-text">
          Plan a sheet in a chat with Claude (or ChatGPT) and it saves straight into your library, ready to print.
        </p>
        <div className="feature-tile-actions">
          <button type="button" className="feature-tile-btn" onClick={() => setShowSteps(v => !v)} aria-expanded={showSteps}>
            {showSteps ? 'Hide steps' : 'How to connect'}
          </button>
          <button type="button" className="feature-tile-btn feature-tile-btn--secondary" onClick={copyEndpoint}>
            {copied ? 'Copied' : 'Copy connector URL'}
          </button>
        </div>
        {showSteps && (
          <div className="feature-tile-more">
            <ol className="feature-tile-steps">
              <li>In Claude, go to <strong>Customize → Connectors → Add custom connector</strong>.</li>
              <li>
                Name it The Worksheet Project and paste this URL:
                <code className="feature-tile-code">{endpoint}</code>
              </li>
              <li>Click <strong>Connect</strong>, then <strong>Allow</strong>. Ask Claude for a worksheet.</li>
            </ol>
            <p className="feature-tile-note">
              ChatGPT works too on paid plans: turn on Developer mode in its settings, then add the same URL as a connector.
              {' '}<Link to="/profile">Claude Code and token setup</Link> is on your profile.
            </p>
          </div>
        )}
      </article>

      <article className="feature-tile feature-tile--soon">
        <div className="feature-tile-head">
          <span className="feature-tile-tag feature-tile-tag--soon">Coming soon</span>
          <h2 className="feature-tile-title">Paper Physics</h2>
        </div>
        <p className="feature-tile-text">
          The full AS and A Level physics workbook on paper, plus extra digital perks for teachers.
        </p>
        <div className="feature-tile-actions">
          <Link className="feature-tile-btn" to="/paper-physics">Find out more</Link>
          {waitlist.joined ? (
            <span className="feature-tile-joined">✓ On the waitlist</span>
          ) : (
            <button type="button" className="feature-tile-btn feature-tile-btn--secondary" onClick={waitlist.join} disabled={waitlist.loading || waitlist.saving}>
              {waitlist.saving ? 'Joining…' : 'Join the waitlist'}
            </button>
          )}
        </div>
        {waitlist.error && <p className="feature-tile-error">{waitlist.error}</p>}
      </article>
    </section>
  )
}
