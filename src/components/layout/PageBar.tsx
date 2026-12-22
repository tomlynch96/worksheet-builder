import { Link } from 'react-router-dom'
import { useProfileContext } from '../../context/ProfileContext'
import { Menu, type MenuItem } from './Menu'
import './PageBar.css'

export interface PageTab { label: string; active: boolean; to?: string; onClick?: () => void }

export interface PageAction extends MenuItem {
  /** 'bar' shows it as a button (in the ⋯ menu on a phone); 'menu' always keeps it in the ⋯ menu. */
  place: 'bar' | 'menu'
  active?: boolean
  title?: string
  /** Stays a button on a phone too. There is room for one at most. */
  pinned?: boolean
}

/**
 * The strip under the top bar: what page this is, its tabs, and what you can do here.
 * Each page gets one main button, a few plain ones, and a ⋯ menu for the rest.
 */
export function PageBar({ title, back, tabs = [], actions = [], main, status, compact = false }: {
  title: string
  back?: { to: string; label: string }
  tabs?: PageTab[]
  actions?: PageAction[]
  /** `short` is the label on a phone. */
  main?: { label: string; short?: string; onClick: () => void; disabled?: boolean }
  status?: React.ReactNode
  /** One row, for pages that need the height. */
  compact?: boolean
}) {
  const inBar = actions.filter(a => a.place === 'bar')
  const inMenu = actions.filter(a => a.place === 'menu')
  return (
    <div className={`pagebar${compact ? ' pagebar--compact' : ''}`}>
      <div className="pagebar-heading">
        {back && <Link className="pagebar-back" to={back.to}>← {back.label}</Link>}
        <h1 className="pagebar-title" title={title}>{title}</h1>
      </div>
      {tabs.length > 0 && (
        <div className="pagebar-tabs">
          {tabs.map(t => {
            const cls = `pagebar-tab${t.active ? ' pagebar-tab--active' : ''}`
            return t.to
              ? <Link key={t.label} className={cls} to={t.to} aria-current={t.active ? 'page' : undefined}>{t.label}</Link>
              : <button key={t.label} type="button" className={cls} aria-pressed={t.active} onClick={t.onClick}>{t.label}</button>
          })}
        </div>
      )}
      <div className="pagebar-actions">
        {status}
        {inBar.map(a => (
          <button
            key={a.label}
            type="button"
            className={`pagebar-btn pagebar-btn--plain${a.pinned ? ' pagebar-btn--pinned' : ''}${a.active ? ' pagebar-btn--active' : ''}`}
            title={a.title}
            disabled={a.disabled}
            onClick={a.onClick}
          >{a.label}</button>
        ))}
        {main && <button type="button" className="pagebar-btn pagebar-btn--main" disabled={main.disabled} onClick={main.onClick} aria-label={main.label}>
          <span className={main.short ? 'pagebar-wide' : undefined}>{main.label}</span>
          {main.short && <span className="pagebar-narrow">{main.short}</span>}
        </button>}
        {actions.length > 0 && (
          <div className={inMenu.length ? undefined : 'pagebar-more--phone'}>
            <Menu
              trigger="⋯"
              triggerClass="pagebar-btn pagebar-btn--more"
              label="More actions"
              items={[...inBar.filter(a => !a.pinned).map(a => ({ ...a, phoneOnly: true })), ...inMenu]}
            />
          </div>
        )}
      </div>
    </div>
  )
}

/** Heading shared by the pages that live under Worksheets. */
export function WorksheetsBar({ page, ...rest }: {
  page: 'gallery' | 'booklet' | 'books'
  actions?: PageAction[]
  main?: { label: string; onClick: () => void }
}) {
  const { profile } = useProfileContext()
  return (
    <PageBar
      title="Worksheets"
      tabs={[
        { label: 'My worksheets', to: '/gallery', active: page === 'gallery' },
        { label: 'Booklet', to: '/booklet', active: page === 'booklet' },
        ...(profile?.is_admin ? [{ label: 'Books', to: '/books', active: page === 'books' }] : []),
      ]}
      {...rest}
    />
  )
}
