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
        <span className="feature-tile-tag">New</span>
        <h2 className="feature-tile-title">Make worksheets in Claude</h2>
        <p className="feature-tile-text">
          Plan a sheet in a chat with Claude and it saves straight into your library, tagged to the spec, ready to print.
        </p>
        <ol className="feature-tile-steps">
          <li>In Claude, go to <strong>Customize → Connectors → Add custom connector</strong>.</li>
          <li>
            Name it The Worksheet Project and paste this URL:
            <span className="feature-tile-code-row">
              <code className="feature-tile-code">{endpoint}</code>
              <button type="button" className="feature-tile-copy" onClick={copyEndpoint}>
                {copied ? 'Copied' : 'Copy'}
              </button>
            </span>
          </li>
          <li>Click <strong>Connect</strong>, then <strong>Allow</strong>. Ask Claude for a worksheet.</li>
        </ol>
        <p className="feature-tile-note">
          ChatGPT works too on paid plans: turn on Developer mode in its settings, then add the same URL as a connector.
        </p>
        <Link className="feature-tile-link" to="/profile">Claude Code and token setup on your profile</Link>
        <img className="feature-tile-doodle" src="/doodles/bulb.svg" alt="" />
      </article>

      <article className="feature-tile feature-tile--soon">
        <span className="feature-tile-tag feature-tile-tag--soon">Coming soon</span>
        <h2 className="feature-tile-title">Paper Physics</h2>
        <p className="feature-tile-text">
          The full AS and A Level physics workbook, on paper, for every lesson of the course.
        </p>
        <p className="feature-tile-text">
          Plus extra digital perks for teachers who use it.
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
        <img className="feature-tile-doodle" src="/doodles/rocket.svg" alt="" />
      </article>
    </section>
  )
}
