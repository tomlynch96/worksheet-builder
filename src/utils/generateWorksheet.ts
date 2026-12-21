import type { Worksheet, Block, HeaderBlock, QuestionBlock, MatchThemUpBlock, MatchItem, QuestionPart, OakContext } from '../types/worksheet'
import type { WorksheetExemplar } from './generationGuidance'

const API_URL = '/api/generate-worksheet'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const toUUID = (id: string | undefined) => (id && UUID_RE.test(id)) ? id : crypto.randomUUID()

async function callAPI(body: object): Promise<string> {
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const json = await res.json() as { result?: string; error?: string }
  if (!res.ok || json.error) throw new Error(json.error ?? `HTTP ${res.status}`)
  return json.result!
}

// Ensure blocks from AI have correct IDs and required fields on nested items
function sanitiseBlock(block: Block): Block {
  const id = toUUID(block.id)
  const labels = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']

  if (block.type === 'question') {
    const q = block as QuestionBlock & { attachedDataIds?: string[] | null }
    const attachedDataIds = Array.isArray(q.attachedDataIds) && q.attachedDataIds.length > 0
      ? q.attachedDataIds : undefined
    return {
      ...q,
      id,
      attachedDataId: q.attachedDataId ?? undefined,
      attachedDataIds,
      parts: (q.parts ?? []).map((p, i) => {
        const pp = p as typeof p & { attachedDataIds?: string[] | null }
        const partDataIds = Array.isArray(pp.attachedDataIds) && pp.attachedDataIds.length > 0
          ? pp.attachedDataIds : undefined
        return {
          ...pp,
          id: pp.id || crypto.randomUUID(),
          label: pp.label || labels[i] || String(i + 1),
          attachedDataId: pp.attachedDataId ?? undefined,
          attachedDataIds: partDataIds,
        }
      }),
    }
  }

  if (block.type === 'match_them_up') {
    const m = block as MatchThemUpBlock
    return {
      ...m,
      id,
      items: (m.items ?? []).map((item: MatchItem) => ({
        ...item,
        id: item.id || crypto.randomUUID(),
        left: item.left ?? '',
        right: item.right ?? '',
      })),
    }
  }

  return { ...block, id }
}

export function sanitiseWorksheet(ws: Worksheet): Worksheet {
  // Build old→new ID map before sanitising so we can remap cross-references.
  // For valid UUIDs keep as-is; for short placeholder IDs (e.g. "data-001") generate
  // exactly one new UUID here so that sanitiseBlock and the cross-reference remapping
  // both see the same UUID. (sanitiseBlock calls toUUID internally which would produce
  // a second, different random UUID if we passed the short id directly.)
  const idMap = new Map<string, string>()
  ws.blocks.forEach(b => { idMap.set(b.id, UUID_RE.test(b.id) ? b.id : crypto.randomUUID()) })

  const blocks = ws.blocks.map(b => {
    // Pre-replace block id with the mapped UUID so sanitiseBlock preserves it
    const sanitised = sanitiseBlock({ ...b, id: idMap.get(b.id)! })

    // Remap cross-references on data blocks (linkedDataId)
    if (sanitised.type === 'data') {
      const d = sanitised as Block & { graph?: { linkedDataId?: string | null } }
      if (d.graph?.linkedDataId) {
        const mapped = idMap.get(d.graph.linkedDataId)
        if (mapped) d.graph = { ...d.graph, linkedDataId: mapped }
      }
    }

    // Remap figure attachments on any block type that carries one
    const withFig = sanitised as Block & { attachedFigureId?: string; parts?: { attachedFigureId?: string }[] }
    if (withFig.attachedFigureId) withFig.attachedFigureId = idMap.get(withFig.attachedFigureId) ?? withFig.attachedFigureId
    for (const part of withFig.parts ?? []) {
      if (part.attachedFigureId) part.attachedFigureId = idMap.get(part.attachedFigureId) ?? part.attachedFigureId
    }

    // Remap cross-references on question/multiple_choice blocks
    if (sanitised.type === 'question' || sanitised.type === 'multiple_choice') {
      const q = sanitised as QuestionBlock & { attachedDataIds?: string[] }
      if (q.attachedDataId) q.attachedDataId = idMap.get(q.attachedDataId) ?? q.attachedDataId
      if (q.attachedDataIds?.length) {
        q.attachedDataIds = q.attachedDataIds.map(id => idMap.get(id) ?? id)
      }
      for (const part of q.parts ?? []) {
        const p = part as typeof part & { attachedDataIds?: string[] }
        if (p.attachedDataId) p.attachedDataId = idMap.get(p.attachedDataId) ?? p.attachedDataId
        if (p.attachedDataIds?.length) {
          p.attachedDataIds = p.attachedDataIds.map(id => idMap.get(id) ?? id)
        }
      }
    }

    return sanitised
  })

  return { ...ws, id: toUUID(ws.id), blocks }
}

export type { OakContext }

export async function generateWorksheet(params: {
  topic: string
  examBoard: string
  tier: string
  qualification?: string
  specPoint?: string
  specPointDescription?: string   // "ref — title", for the prompt only; the header keeps the bare ref
  worksheetType: 'maths' | 'knowledge' | 'practical' | 'custom'
  extraNotes?: string
  difficulty?: number
  equations?: string[]
  teachingPhilosophy?: string
  oakContext?: OakContext
  priorAnnotations?: Array<{ topic: string; rating: number | null; annotation: string }>
  priorBlockAnnotations?: Array<{ block_type: string; topic: string; annotation: string; change_summary?: string; insight?: string }>
  exemplars?: WorksheetExemplar[]
  profileInsight?: string
}): Promise<Worksheet> {
  const raw = await callAPI({ mode: 'worksheet', ...params })
  const parsed = JSON.parse(raw) as Worksheet
  if (!parsed.id || !Array.isArray(parsed.blocks)) throw new Error('Invalid worksheet returned by AI.')
  const sanitised = sanitiseWorksheet(parsed)
  // Ensure spec metadata is always present in the header block
  const blocks = sanitised.blocks.map(b => {
    if (b.type === 'header') {
      const h = b as { qualification?: string; specPoint?: string; showLines?: boolean }
      return { ...b, qualification: h.qualification || params.qualification, specPoint: h.specPoint || params.specPoint, showLines: h.showLines ?? false }
    }
    return b
  })
  return { ...sanitised, blocks }
}

export async function generateBlock(params: {
  blockType: string
  context?: string
  request: string
  currentBlock?: Block
  oakContext?: OakContext
}): Promise<{ block: Block; attachedBlocks: Block[] }> {
  const raw = await callAPI({ mode: 'block', ...params })
  const parsed = JSON.parse(raw)

  // The AI may return an array [table, graph, question] when a data block is needed
  if (Array.isArray(parsed)) {
    if (parsed.length < 2) throw new Error('Invalid block array returned by AI.')
    const blocks = parsed as Block[]

    // Build old-id → new-id map. Keep valid UUIDs as-is; replace short placeholder IDs.
    // This preserves cross-references fixed by the server (linkedDataId, attachedDataIds).
    const idMap = new Map<string, string>()
    blocks.forEach(b => { idMap.set(b.id, UUID_RE.test(b.id) ? b.id : crypto.randomUUID()) })

    // Sanitise all blocks using mapped IDs
    const sanitisedAll = blocks.map(b => sanitiseBlock({ ...b, id: idMap.get(b.id)! }))

    // Remap all cross-references so they point to the (possibly new) block IDs
    for (const b of sanitisedAll) {
      if (b.type === 'data') {
        const d = b as Block & { graph?: { linkedDataId?: string | null } }
        if (d.graph?.linkedDataId) {
          d.graph = { ...d.graph, linkedDataId: idMap.get(d.graph.linkedDataId) ?? d.graph.linkedDataId }
        }
      }
      if (b.type === 'question' || b.type === 'multiple_choice') {
        const q = b as QuestionBlock & { attachedDataIds?: string[] }
        if (q.attachedDataId) q.attachedDataId = idMap.get(q.attachedDataId) ?? q.attachedDataId
        if (q.attachedDataIds?.length) {
          q.attachedDataIds = q.attachedDataIds.map(id => idMap.get(id) ?? id)
        }
        for (const part of q.parts ?? []) {
          const p = part as typeof part & { attachedDataIds?: string[] }
          if (p.attachedDataId) p.attachedDataId = idMap.get(p.attachedDataId) ?? p.attachedDataId
          if (p.attachedDataIds?.length) {
            p.attachedDataIds = p.attachedDataIds.map(id => idMap.get(id) ?? id)
          }
        }
      }
    }

    const attachedBlocks = sanitisedAll.slice(0, -1)
    const block = sanitisedAll[sanitisedAll.length - 1]

    // Fallback: if question still has no data attachment, wire up the data blocks directly
    if (block.type === 'question') {
      const q = block as QuestionBlock & { attachedDataIds?: string[] }
      const dataBlocks = attachedBlocks.filter(b => b.type === 'data')
      if (dataBlocks.length >= 2 && !q.attachedDataIds?.length) {
        q.attachedDataIds = dataBlocks.map(b => b.id)
        q.attachedDataId = undefined
      } else if (dataBlocks.length === 1 && !q.attachedDataId && !q.attachedDataIds?.length) {
        q.attachedDataId = dataBlocks[0].id
      }
    }

    return { block, attachedBlocks }
  }

  if (!parsed.type) throw new Error('Invalid block returned by AI.')
  return { block: sanitiseBlock({ ...parsed, id: crypto.randomUUID() }), attachedBlocks: [] }
}

export async function generateVariation(block: Block, context: string, oakContext?: OakContext): Promise<Block> {
  const raw = await callAPI({ mode: 'vary', block, context, oakContext })
  const parsed = JSON.parse(raw) as Block
  if (!parsed.type) throw new Error('Invalid block returned by AI.')
  return sanitiseBlock({ ...parsed, id: crypto.randomUUID() })
}

export async function generateWorkedExample(block: Block, context: string, oakContext?: OakContext): Promise<Block> {
  // For multi-part questions, only demonstrate part a — simpler and more useful as a model answer
  let blockForWE = block
  if (block.type === 'question') {
    const q = block as QuestionBlock
    if (q.parts.length > 1) {
      blockForWE = { ...q, parts: q.parts.slice(0, 1) }
    }
  }
  const raw = await callAPI({
    mode: 'block',
    blockType: 'worked_example',
    context,
    oakContext,
    request: `Generate a worked example demonstrating how to answer a question like this. Use similar but slightly different numbers or values so pupils cannot simply copy the answer directly: ${JSON.stringify(blockForWE)}`,
  })
  const parsed = JSON.parse(raw) as Block
  if (!parsed.type) throw new Error('Invalid block returned by AI.')
  return sanitiseBlock({ ...parsed, id: crypto.randomUUID() })
}

export async function generateExtraPart(block: QuestionBlock, context: string, oakContext?: OakContext): Promise<{ parts: QuestionPart[] }> {
  const raw = await callAPI({ mode: 'add_part', block, context, oakContext })
  const parsed = JSON.parse(raw) as QuestionBlock
  if (!parsed.type || !Array.isArray(parsed.parts)) throw new Error('Invalid response from AI.')
  const sanitised = sanitiseBlock({ ...parsed, id: block.id }) as QuestionBlock
  return { parts: sanitised.parts }
}

export async function editWorksheetWithAI(params: {
  worksheet: Worksheet
  request: string
}): Promise<Worksheet> {
  const raw = await callAPI({ mode: 'edit', ...params })
  const parsed = JSON.parse(raw) as Worksheet
  if (!parsed.id || !Array.isArray(parsed.blocks)) throw new Error('Invalid worksheet returned by AI.')
  // The AI may drop the header's answer-lines setting; keep the sheet's own
  const edited = sanitiseWorksheet(parsed)
  const before = params.worksheet.blocks.find((b): b is HeaderBlock => b.type === 'header')?.showLines
  if (before === undefined) return edited
  return { ...edited, blocks: edited.blocks.map(b => b.type === 'header' ? { ...b, showLines: b.showLines ?? before } : b) }
}
