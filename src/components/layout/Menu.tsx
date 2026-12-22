import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import './Menu.css'

export interface MenuItem {
  label: string
  to?: string
  onClick?: () => void
  danger?: boolean
  disabled?: boolean
  /** Shown as a button in the page bar on wide screens, so only listed here on a phone. */
  phoneOnly?: boolean
}

/** A button that opens a short list of links and actions. */
export function Menu({ trigger, triggerClass, label, heading, items }: {
  trigger: React.ReactNode
  triggerClass: string
  label: string
  heading?: string
  items: MenuItem[]
}) {
  const [open, setOpen] = useState(false)
  const boxRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointer = (e: PointerEvent) => { if (!boxRef.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      boxRef.current?.querySelector('button')?.focus()
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className="menu" ref={boxRef}>
      <button type="button" className={triggerClass} aria-label={label} title={label} aria-expanded={open} onClick={() => setOpen(o => !o)}>
        {trigger}
      </button>
      {open && (
        <div className="menu-list" onClick={() => setOpen(false)}>
          {heading && <div className="menu-heading">{heading}</div>}
          {items.map(item => {
            const cls = `menu-item${item.danger ? ' menu-item--danger' : ''}${item.phoneOnly ? ' menu-item--phone' : ''}`
            return item.to
              ? <Link key={item.label} className={cls} to={item.to}>{item.label}</Link>
              : <button key={item.label} type="button" className={cls} disabled={item.disabled} onClick={item.onClick}>{item.label}</button>
          })}
        </div>
      )}
    </div>
  )
}
