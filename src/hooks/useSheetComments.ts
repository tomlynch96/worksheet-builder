import { useCallback, useEffect, useState } from 'react'
import { supabase, isConfigured } from '../lib/supabase'
import type { Block } from '../types/worksheet'

// Comments a teacher leaves on a sheet for Claude to act on through the connector
// (list_open_comments / amend_worksheet / resolve_comment in api/_lib/book-tools.ts).

export interface SheetComment {
  id: string
  block_id: string | null
  body: string
  status: 'open' | 'resolved'
  reply: string | null
  resolved_by: 'teacher' | 'claude' | null
  created_at: string
}

/** A short human label for a block, e.g. "Question 3: A water wave has…". */
export function blockLabel(blocks: Block[], id: string | null): string {
  if (!id) return 'Whole sheet'
  const i = blocks.findIndex(b => b.id === id)
  if (i < 0) return 'A block that has since been removed'
  const b = blocks[i] as Block & Record<string, unknown>
  const qNum = blocks.slice(0, i + 1).filter(x => ['question', 'multiple_choice', 'cloze', 'labelled_diagram', 'match_them_up', 'order_steps'].includes(x.type)).length
  const kind = ['question', 'multiple_choice', 'cloze', 'labelled_diagram', 'match_them_up', 'order_steps'].includes(b.type) ? `Question ${qNum}` : b.type.replace(/_/g, ' ')
  const raw = [b.stem, b.question, b.text, b.title, b.content].find(v => typeof v === 'string') as string | undefined
  const words = raw ? raw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() : ''
  return words ? `${kind}: ${words.slice(0, 60)}${words.length > 60 ? '…' : ''}` : kind.charAt(0).toUpperCase() + kind.slice(1)
}

export function useSheetComments(worksheetId: string | null, profileId: string | null) {
  const [comments, setComments] = useState<SheetComment[]>([])
  const reload = useCallback(async () => {
    if (!worksheetId || !profileId || !isConfigured) return
    const { data } = await supabase.from('worksheet_comments')
      .select('id, block_id, body, status, reply, resolved_by, created_at')
      .eq('worksheet_id', worksheetId).order('created_at', { ascending: true })
    setComments((data ?? []) as SheetComment[])
  }, [worksheetId, profileId])
  useEffect(() => {
    if (!worksheetId || !profileId || !isConfigured) return
    let cancelled = false
    supabase.from('worksheet_comments')
      .select('id, block_id, body, status, reply, resolved_by, created_at')
      .eq('worksheet_id', worksheetId).order('created_at', { ascending: true })
      .then(({ data }) => { if (!cancelled) setComments((data ?? []) as SheetComment[]) })
    return () => { cancelled = true }
  }, [worksheetId, profileId])
  return { comments: worksheetId && profileId ? comments : [], reload }
}

