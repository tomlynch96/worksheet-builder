import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import type { WorksheetEntry } from '../../hooks/useSupabaseWorksheets'
import type { RecallCheckin, SchemeTopic } from '../../types/scheme'
import type { Worksheet, Block, QuestionBlock } from '../../types/worksheet'
import { TOTAL_WEEKS } from '../../utils/schoolYear'
import { plural, topicName } from '../../utils/schemePlan'
import { Dialog } from './Dialog'

// ── Question extraction for recall ───────────────────────────────────────────

const RECALL_TYPES = new Set(['question', 'multiple_choice', 'cloze', 'labelled_diagram', 'match_them_up', 'order_steps'])

interface ExtractedItem { worksheetId: string; block: Block; marks: number; attachedBlocks: Block[] }

type Attachable = { attachedDataId?: string; attachedDataIds?: string[]; attachedFigureId?: string }

// Ids of the data and figure blocks a question (or one of its parts) shows inline.
function attachedIds(o: Attachable): string[] {
  const data = o.attachedDataIds?.length ? o.attachedDataIds : o.attachedDataId ? [o.attachedDataId] : []
  return o.attachedFigureId ? [...data, o.attachedFigureId] : data
}

function extractItems(wsId: string, ws: Worksheet): ExtractedItem[] {
  const blockById = new Map(ws.blocks.map(b => [b.id, b]))
  const out: ExtractedItem[] = []

  for (const block of ws.blocks) {
    if (!RECALL_TYPES.has(block.type)) continue

    const ids = [
      ...attachedIds(block as Attachable),
      ...((block as QuestionBlock).parts ?? []).flatMap(part => attachedIds(part as Attachable)),
    ]
    const attached: Block[] = []
    const add = (id: string | null | undefined) => {
      const found = id ? blockById.get(id) : undefined
      if (!found || attached.some(a => a.id === found.id)) return
      // A graph drawn from a table needs that table on the sheet too.
      if (found.type === 'data' && found.graph?.linkedDataId) add(found.graph.linkedDataId)
      attached.push(found)
    }
    ids.forEach(add)

    const marks = block.type === 'question'
      ? ((block as QuestionBlock).marks || (block as QuestionBlock).parts.reduce((s, p) => s + (p.marks ?? 1), 0) || 1)
      : (block as { marks?: number }).marks ?? 1

    out.push({ worksheetId: wsId, block, marks, attachedBlocks: attached })
  }
  return out
}

// Point a copied block's attachments at the copies made for the check-in.
function remapAttachments<T extends Attachable>(o: T, newId: (id: string) => string): T {
  return {
    ...o,
    ...(o.attachedDataId && { attachedDataId: newId(o.attachedDataId) }),
    ...(o.attachedDataIds && { attachedDataIds: o.attachedDataIds.map(newId) }),
    ...(o.attachedFigureId && { attachedFigureId: newId(o.attachedFigureId) }),
  }
}

// ── Dialog ───────────────────────────────────────────────────────────────────

const WEEKS = Array.from({ length: TOTAL_WEEKS }, (_, i) => i + 1)

interface RecallDialogProps {
  schemeId: string
  profileId: string
  /** Give this component a `key` of the week too, so its choices start again when the week changes. */
  atWeek: number
  topics: SchemeTopic[]
  allEntries: WorksheetEntry[]
  previousCheckins: RecallCheckin[]
  onWeekChange: (week: number) => void
  onSaved: (wsId: string, worksheet: Worksheet) => void
  onClose: () => void
  onCheckinSaved: (c: Omit<RecallCheckin, 'id' | 'created_at'>) => Promise<RecallCheckin | null>
}

export function RecallDialog({ schemeId, profileId, atWeek, topics, allEntries, previousCheckins, onWeekChange, onSaved, onClose, onCheckinSaved }: RecallDialogProps) {
  const [marksTarget, setMarksTarget] = useState(20)
  const [building, setBuilding] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)

  // Current topic = topic that spans atWeek (being taught now)
  const currentTopic = topics.find(t => t.week_start <= atWeek && t.week_end >= atWeek)
  const currentSheets = currentTopic?.worksheets ?? []
  // Default: include all worksheets from current topic
  const [cutoffIdx, setCutoffIdx] = useState(currentSheets.length - 1)

  // Past topics = fully finished before atWeek
  const pastTopics = topics.filter(t => t.week_end < atWeek)
  // Include current topic's worksheets up to cutoff
  const currentIncludedIds = currentSheets.slice(0, cutoffIdx + 1).map(w => w.worksheet_id)
  const pastWsIds = [...new Set(pastTopics.flatMap(t => (t.worksheets ?? []).map(w => w.worksheet_id)))]
  const wsIds = [...new Set([...pastWsIds, ...currentIncludedIds])]

  function lastRecalledWeek(wsId: string) {
    return previousCheckins
      .filter(c => c.at_week < atWeek && c.source_worksheet_ids.includes(wsId))
      .reduce((max, c) => Math.max(max, c.at_week), 0)
  }

  function recallCount(wsId: string) {
    return previousCheckins.filter(c => c.at_week < atWeek && c.source_worksheet_ids.includes(wsId)).length
  }

  const scored = wsIds
    .map(wsId => ({ wsId, entry: allEntries.find(e => e.id === wsId), lastRecalledWeek: lastRecalledWeek(wsId) }))
    .filter(w => w.entry)
    .sort((a, b) => a.lastRecalledWeek - b.lastRecalledWeek)

  async function buildRecall() {
    setBuilding(true)
    setProblem(null)
    const selected: ExtractedItem[] = []
    let total = 0

    // allEntries are summaries (figure images stripped), so fetch the full
    // blocks for just the sheets this check-in draws from.
    const { data: fullRows } = await supabase
      .from('worksheets')
      .select('id, blocks')
      .in('id', scored.map(ws => ws.wsId))
    const fullBlocks = new Map((fullRows ?? []).map(r => [r.id as string, r.blocks as Worksheet['blocks']]))

    const pools = scored.map(ws => {
      const full = fullBlocks.get(ws.wsId)
      const items = extractItems(ws.wsId, full ? { ...ws.entry!.worksheet, blocks: full } : ws.entry!.worksheet)
      const offset = recallCount(ws.wsId) % Math.max(items.length, 1)
      const rotated = [...items.slice(offset), ...items.slice(0, offset)]
      return { wsId: ws.wsId, items: rotated }
    }).filter(p => p.items.length > 0)

    const maxPasses = Math.max(...pools.map(p => p.items.length), 1)
    outer: for (let pass = 0; pass < maxPasses; pass++) {
      for (const pool of pools) {
        if (total >= marksTarget) break outer
        if (pass >= pool.items.length) continue
        const item = pool.items[pass]
        if (total + item.marks > marksTarget + 3) continue
        selected.push(item)
        total += item.marks
      }
    }

    if (selected.length === 0) {
      setBuilding(false)
      setProblem('None of these worksheets has a question that fits. Try a higher number of marks.')
      return
    }

    const existingCheckin = previousCheckins.find(c => c.at_week === atWeek)
    if (existingCheckin) {
      if (existingCheckin.worksheet_id) {
        await supabase.from('worksheets').delete().eq('id', existingCheckin.worksheet_id)
      }
      await supabase.from('recall_checkins').delete().eq('id', existingCheckin.id)
    }

    const wsId = crypto.randomUUID()
    const header = { id: crypto.randomUUID(), type: 'header', title: `Recall Check-In — Week ${atWeek}`, topic: 'Mixed topics', examBoard: 'AQA', tier: 'mixed', showName: false, showDate: false, showClass: false }

    // Each source block gets a fresh id. Keyed by sheet too, because sheets
    // written in Claude reuse short ids such as "fig-001".
    const copiedIds = new Map<string, string>()
    const contentBlocks: Block[] = []
    for (const item of selected) {
      const key = (id: string) => `${item.worksheetId}:${id}`
      const newId = (id: string) => copiedIds.get(key(id)) ?? id

      // Figures, tables and graphs go just before their question, once each.
      for (const ab of item.attachedBlocks) {
        if (copiedIds.has(key(ab.id))) continue
        copiedIds.set(key(ab.id), crypto.randomUUID())
        let copy = { ...ab, id: newId(ab.id) } as Block
        if (copy.type === 'data' && copy.graph?.linkedDataId) {
          copy = { ...copy, graph: { ...copy.graph, linkedDataId: newId(copy.graph.linkedDataId) } }
        }
        contentBlocks.push(copy)
      }

      const q = remapAttachments({ ...item.block, id: crypto.randomUUID() } as Block & Attachable, newId)
      if (q.type === 'question') {
        q.parts = q.parts.map(part => remapAttachments({ ...part, id: crypto.randomUUID() }, newId))
      }
      contentBlocks.push(q)
    }

    const blocks = [header, ...contentBlocks]
    const { data, error } = await supabase
      .from('worksheets')
      .insert({ id: wsId, profile_id: profileId, title: `Recall Check-In — Week ${atWeek}`, topic: 'Recall check-in', exam_board: 'Mixed', tier: 'mixed', is_recall: true, blocks })
      .select()
      .single()

    if (data && !error) {
      await onCheckinSaved({
        scheme_id: schemeId,
        profile_id: profileId,
        at_week: atWeek,
        marks_target: marksTarget,
        worksheet_id: wsId,
        source_worksheet_ids: [...new Set(selected.map(item => item.worksheetId))],
      })
      setBuilding(false)
      onSaved(wsId, { id: wsId, blocks: blocks as unknown as Worksheet['blocks'] })
    } else {
      setBuilding(false)
      setProblem('The check-in could not be saved. Please try again.')
    }
  }

  const taken = new Set(previousCheckins.filter(c => c.worksheet_id && c.at_week !== atWeek).map(c => c.at_week))

  return (
    <Dialog
      title="Make a recall check-in"
      onClose={onClose}
      footer={<>
        <span className="sdialog-note sdialog-note--bad" role="status">{problem}</span>
        <button type="button" className="sbtn sbtn--main" disabled={building || scored.length === 0} onClick={buildRecall}>
          {building ? 'Making it…' : 'Make check-in'}
        </button>
      </>}
    >
      <p className="recall-intro">A short sheet of questions from worksheets you have already taught. The ones not recalled for longest come first.</p>

      <div className="recall-row">
        <label>For week
          <select value={atWeek} onChange={e => onWeekChange(Number(e.target.value))}>
            {WEEKS.map(w => <option key={w} value={w} disabled={taken.has(w)}>{w}{taken.has(w) ? ' (done)' : ''}</option>)}
          </select>
        </label>
        <label>About
          <select value={marksTarget} onChange={e => setMarksTarget(Number(e.target.value))}>
            {[5, 10, 15, 20, 25, 30, 40, 50, 60].map(m => <option key={m} value={m}>{m} marks</option>)}
          </select>
        </label>
      </div>

      {currentTopic && currentSheets.length > 0 && (
        <fieldset className="recall-taught">
          <legend>How far through {topicName(currentTopic)} will you be?</legend>
          {currentSheets.map((stw, i) => (
            <label key={stw.id} className="spick-item">
              <input type="checkbox" checked={i <= cutoffIdx} onChange={() => setCutoffIdx(i <= cutoffIdx ? i - 1 : i)} />
              <span className="spick-name">{stw.title || 'Untitled'}</span>
            </label>
          ))}
        </fieldset>
      )}

      {scored.length === 0 ? (
        <p className="spick-empty">There is nothing to recall by week {atWeek} yet. Add worksheets to an earlier topic first.</p>
      ) : (
        <div className="recall-sources">
          <h3>Questions will come from {plural(scored.length, 'worksheet')}</h3>
          <ul>
            {scored.slice(0, 6).map(ws => (
              <li key={ws.wsId}>
                <span>{ws.entry!.title}</span>
                <small>{ws.lastRecalledWeek === 0 ? 'Not recalled yet' : `Last recalled in week ${ws.lastRecalledWeek}`}</small>
              </li>
            ))}
          </ul>
          {scored.length > 6 && <p>and {scored.length - 6} more</p>}
        </div>
      )}
    </Dialog>
  )
}
