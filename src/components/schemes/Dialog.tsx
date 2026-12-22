import { useEffect, useRef } from 'react'
import './Dialog.css'

/** A pop-up window. The browser's own dialog keeps the keyboard inside it and closes it on Escape. */
export function Dialog({ title, onClose, children, footer }: {
  title: string
  onClose: () => void
  children: React.ReactNode
  footer?: React.ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal() }, [])

  return (
    <dialog
      ref={ref}
      className="sdialog"
      aria-label={title}
      onCancel={e => { e.preventDefault(); onClose() }}
      onMouseDown={e => { if (e.target === ref.current) onClose() }}
    >
      <div className="sdialog-inner">
        <header className="sdialog-head">
          <h2 className="sdialog-title">{title}</h2>
          <button type="button" className="sdialog-close" aria-label="Close" onClick={onClose}>✕</button>
        </header>
        <div className="sdialog-body">{children}</div>
        {footer && <footer className="sdialog-foot">{footer}</footer>}
      </div>
    </dialog>
  )
}
