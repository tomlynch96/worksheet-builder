import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useProfileContext } from '../../context/ProfileContext'
import { Menu } from './Menu'
import './Topbar.css'

const NAV = [
  { label: 'Schemes', to: '/schemes', under: ['/schemes'], adminOnly: true },
  { label: 'Worksheets', to: '/gallery', under: ['/gallery', '/booklet', '/books', '/editor', '/exam'] },
  { label: 'Follow ups', to: '/follow-ups', under: ['/follow-ups', '/quiz'] },
  { label: 'Library', to: '/library', under: ['/library'] },
  { label: 'Insights', to: '/insights', under: ['/insights'] },
]

interface TopbarProps {
  /** Only for account-level prompts such as "Log in". A page's own buttons go in its PageBar. */
  actions?: React.ReactNode
}

export function Topbar({ actions }: TopbarProps) {
  const { pathname } = useLocation()
  const { profile, signOut } = useProfileContext()
  const navigate = useNavigate()
  const initial = (profile?.name ?? 'T').charAt(0).toUpperCase()
  // Phone layout only: the nav and page actions fold into a menu behind this toggle.
  // On desktop the toggle is hidden and the class has no styles, so nothing changes there.
  // Remembers which page the menu was opened on, so it closes itself on navigation
  const [menuOpenOn, setMenuOpenOn] = useState<string | null>(null)
  const menuOpen = menuOpenOn === pathname
  const setMenuOpen = (open: boolean) => setMenuOpenOn(open ? pathname : null)
  const hasMenu = Boolean(profile || actions)

  return (
    <header className={`topbar topbar--app${menuOpen ? ' topbar--menu-open' : ''}`}>
      <Link to="/" className="topbar-brand">
        <span className="topbar-logo-clip">
          <img src="/logo.svg" className="topbar-logo" alt="The Worksheet Project" />
        </span>
      </Link>

      {profile && (
        <nav className="topbar-nav">
          {NAV.filter(n => !n.adminOnly || profile.is_admin).map(n => {
            const active = n.under.some(u => pathname === u || pathname.startsWith(`${u}/`))
            return <Link key={n.to} className={`topbar-nav-link${active ? ' topbar-nav-link--active' : ''}`} to={n.to}>{n.label}</Link>
          })}
        </nav>
      )}

      <div className="topbar-right">
        {hasMenu && (
          <button
            type="button"
            className="topbar-menu-toggle"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? '✕' : '☰'}
          </button>
        )}
        {actions && <div className="topbar-actions" onClick={() => setMenuOpen(false)}>{actions}</div>}
        {profile && (
          <Menu
            trigger={initial}
            triggerClass={`topbar-avatar${pathname === '/profile' ? ' topbar-avatar--active' : ''}`}
            label="Your account"
            heading={profile.name}
            items={[
              { label: 'Your profile', to: '/profile' },
              ...(profile.is_admin ? [{ label: 'Oak lessons', to: '/oak' }, { label: 'Admin', to: '/admin' }] : []),
              { label: 'Sign out', onClick: async () => { await signOut(); navigate('/onboarding', { replace: true }) } },
            ]}
          />
        )}
      </div>
    </header>
  )
}
