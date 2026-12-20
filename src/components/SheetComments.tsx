import { useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Block } from '../types/worksheet'
import { blockLabel, type SheetComment } from '../hooks/useSheetComments'
import './SheetComments.css'

// Comments a teacher leaves on a sheet for Claude to act on. In Claude (with the
// connector) they say "work through my worksheet comments"; Claude amends the sheet
// and replies here. See api/_lib/book-tools.ts.

interface Props {
  worksheetId: string
  profileId: string
  blocks: Block[]
  selectedId: string | null
  comments: SheetComment[]
  onChanged: () => void
  onSelectBlock: (id: string) => void
  onClose: () => void
}

export function SheetCommentsPanel({ worksheetId, profileId, blocks, selectedId, comments, onChanged, onSelectBlock, onClose }: Props) {
  const [body, setBody] = useState('')
  const [aboutBlock, setAboutBlock] = useState(true)
  const [busy, setBusy] = useState(false)
  const target = aboutBlock && selectedId && selectedId !== blocks.find(b => b.type === 'header')?.id ? selectedId : null
  const open = comments.filter(c => c.status === 'open')
  const resolved = comments.filter(c => c.status === 'resolved').slice(-10).reverse()

  async function add() {
    const text = body.trim()
    if (!text) return
    setBusy(true)
    const { error } = await supabase.from('worksheet_comments').insert({ worksheet_id: worksheetId, profile_id: profileId, block_id: target, body: text })
    setBusy(false)
    if (error) { alert(`Couldn't save the comment: ${error.message}`); return }
    setBody('')
    onChanged()
  }
  async function setStatus(c: SheetComment, status: 'open' | 'resolved') {
    await supabase.from('worksheet_comments').update(status === 'resolved'
      ? { status, resolved_by: 'teacher', resolved_at: new Date().toISOString() }
      : { status, resolved_by: null, resolved_at: null }).eq('id', c.id)
    onChanged()
  }
  async function remove(c: SheetComment) {
    await supabase.from('worksheet_comments').delete().eq('id', c.id)
    onChanged()
  }

  const card = (c: SheetComment) => (
    <li key={c.id} className={`scm-card${c.status === 'resolved' ? ' scm-card--done' : ''}`}>
      <button type="button" className="scm-about" onClick={() => c.block_id && onSelectBlock(c.block_id)} disabled={!c.block_id}>
        {blockLabel(blocks, c.block_id)}
      </button>
      <p className="scm-body">{c.body}</p>
      {c.reply && <p className="scm-reply"><strong>{c.resolved_by === 'teacher' ? 'Note' : 'Claude'}:</strong> {c.reply}</p>}
      <div className="scm-actions">
        {c.status === 'open'
          ? <>
              <button type="button" onClick={() => setStatus(c, 'resolved')}>Resolve</button>
              {!c.reply && <button type="button" onClick={() => remove(c)}>Delete</button>}
            </>
          : <button type="button" onClick={() => setStatus(c, 'open')}>Reopen</button>}
      </div>
    </li>
  )

  return (
    <aside className="scm-panel" aria-label="Comments for Claude">
      <div className="scm-head">
        <h2>Comments for Claude</h2>
        <button type="button" className="scm-close" onClick={onClose} aria-label="Close comments">×</button>
      </div>
      <p className="scm-hint">Note what to change. Then, in Claude, say <em>"work through my worksheet comments"</em>. Claude changes only what you asked, replies here, and you can undo its change.</p>

      <div className="scm-new">
        <label className="scm-target">
          <input type="checkbox" checked={aboutBlock} onChange={e => setAboutBlock(e.target.checked)} />
          {' '}About: {target ? blockLabel(blocks, target) : 'whole sheet (select a block to point at it)'}
        </label>
        <textarea value={body} onChange={e => setBody(e.target.value)} rows={3} placeholder="e.g. Make this a two-step calculation; use 'explain' not 'describe'" />
        <button type="button" className="scm-add" onClick={add} disabled={busy || !body.trim()}>Add comment</button>
      </div>

      {open.length > 0 && <><h3>Open ({open.length})</h3><ul className="scm-list">{open.map(card)}</ul></>}
      {resolved.length > 0 && <><h3>Resolved</h3><ul className="scm-list">{resolved.map(card)}</ul></>}
      {!comments.length && <p className="scm-empty">No comments on this sheet yet.</p>}
    </aside>
  )
}

/** Shown when Claude has amended the sheet since the teacher last looked. */
export function ClaudeAmendBar({ note, onUndo, onKeep, busy }: { note: string | null; onUndo: () => void; onKeep: () => void; busy: boolean }) {
  return (
    <div className="scm-amend-bar" role="status">
      <span><strong>Claude changed this sheet</strong>{note ? ` · ${note}` : ''}</span>
      <span className="scm-amend-actions">
        <button type="button" onClick={onUndo} disabled={busy}>Undo change</button>
        <button type="button" onClick={onKeep} disabled={busy}>Keep</button>
      </span>
    </div>
  )
}
