// MCP tools for building whole study books and for acting on the teacher's comments:
//   get_book_plan, get_concept, link_concept_sheet   one master sheet per concept, every board's book
//   list_open_comments, amend_worksheet, resolve_comment   comment → amend → reply, with undo
// The teacher makes the teaching decisions (in comments and reviews); these tools let
// Claude do the organising around them.
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js'
import { z } from 'zod'
import {
  CONCEPT_BOARDS, boardStatus, conceptCourse, conceptsForSpecPoint, coreBoards, findConcept, refMatches,
  type Concept, type ConceptCourse,
} from './concepts.js'
import { findSpec } from './taxonomy.js'
import { checkWorksheet } from './worksheet-check.js'
import type { Row, Store } from './store.js'

const text = (s: string, structured?: Record<string, unknown>): CallToolResult =>
  ({ content: [{ type: 'text', text: s }], ...(structured ? { structuredContent: structured } : {}) })
const problem = (s: string): CallToolResult => ({ content: [{ type: 'text', text: s }], isError: true })
const json = (v: unknown) => JSON.stringify(v, null, 2)
const COURSE_IDS = ['alevel-physics'] as const

export interface BookToolContext {
  store: Store
  profileId: string
  sheetLink: (id: string) => string
}

interface SheetRef { id: string; title: string; examBoard: string; specPoint: string | null; needsReview: boolean; link: string }

/** Everything about one teacher's progress on a course's books. */
async function bookState(ctx: BookToolContext, course: ConceptCourse) {
  const [links, sheets] = await Promise.all([
    ctx.store.conceptSheets(ctx.profileId, course.id),
    ctx.store.sheetSummaries(ctx.profileId, course.id),
  ])
  const ref = (s: Row): SheetRef => ({ id: s.id, title: s.title, examBoard: s.exam_board, specPoint: s.spec_point ?? null, needsReview: !!s.needs_review, link: ctx.sheetLink(s.id) })
  const byId = new Map(sheets.map(s => [s.id as string, s]))
  const master = new Map<string, SheetRef & { linkId: string }>()
  const variants = new Map<string, (SheetRef & { linkId: string; forBoards: string[] })[]>()
  for (const l of links) {
    const s = byId.get(l.worksheet_id)
    if (!s) continue
    if (l.role === 'master') master.set(l.concept_id, { ...ref(s), linkId: l.id })
    else variants.set(l.concept_id, [...(variants.get(l.concept_id) ?? []), { ...ref(s), linkId: l.id, forBoards: l.boards ?? [] }])
  }
  const linked = new Set(links.map(l => l.worksheet_id as string))
  /** The teacher's sheets filed on one of the concept's spec points but not linked to any concept yet. */
  const candidates = (c: Concept): SheetRef[] => sheets
    .filter(s => !linked.has(s.id) && s.spec_point && c.refs[s.exam_board]?.some(r => refMatches(r, s.spec_point)))
    .map(ref)
  /** The sheet covering a concept: its linked master, else the teacher's sheet filed on one of
   *  its spec points on ANY board (a sheet tagged to an Edexcel point covers AQA and OCR too). */
  const covering = (c: Concept): (SheetRef & { bySpecTag?: true }) | undefined => {
    const m = master.get(c.id)
    if (m) return m
    const cand = candidates(c)[0]
    return cand ? { ...cand, bySpecTag: true } : undefined
  }
  return { links, sheets, master, variants, candidates, covering }
}

const statusWord = { core: 'core', partial: 'core (reduced depth)', option: 'option only', none: 'not on this board' }

export function registerBookTools(server: McpServer, ctx: BookToolContext) {
  const { store, profileId } = ctx
  const courseArg = z.enum(COURSE_IDS).optional().describe('Course with a concept map. Default alevel-physics.')
  const boardArg = z.enum(['AQA', 'OCR', 'Edexcel', 'WJEC'])

  // ── Study books ─────────────────────────────────────────────────────────────
  server.registerTool('get_book_plan', {
    title: 'Plan a study book',
    description: "The teacher's progress towards complete study books for a course. Worksheets are filed against board-neutral CONCEPTS: one master sheet per concept fills that concept's place in every exam board's book, so nothing is written twice. " +
      'Without exam_board: coverage per board and the concepts to write next (most boards served first). With exam_board: that board\'s book in spec order, chapter by chapter, showing each concept\'s master sheet or the gap, and the teacher\'s unlinked sheets that could fill it. ' +
      'Pass option for boards with options (AQA 3.9.–3.13., WJEC 4A–4D) to include one.',
    inputSchema: { qualification: courseArg, exam_board: boardArg.optional(), option: z.string().optional().describe('Board option prefix, e.g. "3.9." (AQA astrophysics) or "4B" (WJEC medical physics)') },
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, async ({ qualification, exam_board, option }) => {
    const course = conceptCourse(qualification ?? 'alevel-physics')!
    const st = await bookState(ctx, course)
    if (!exam_board) {
      const coverage = CONCEPT_BOARDS.map(b => {
        const core = course.concepts.filter(c => ['core', 'partial'].includes(boardStatus(c, b)))
        return { board: b, coreConcepts: core.length, covered: core.filter(c => st.covering(c)).length, withConfirmedMaster: core.filter(c => st.master.has(c.id)).length, options: course.books[b].options }
      })
      const missing = course.concepts.filter(c => !st.covering(c))
      const writeNext = missing
        .map(c => ({ c, n: coreBoards(c).length }))
        .sort((a, b) => b.n - a.n || (a.c.kind === b.c.kind ? 0 : a.c.kind === 'topic' ? -1 : 1))
        .slice(0, 25)
        .map(({ c }) => ({ concept: c.id, title: c.title, coreOn: coreBoards(c) }))
      const bySpecTag = course.concepts.filter(c => !st.master.has(c.id) && st.covering(c)).length
      const summary = { course: course.id, concepts: course.concepts.length, covered: course.concepts.filter(c => st.covering(c)).length, coveredBySpecTagOnly: bySpecTag, coverage, writeNext }
      return text(`${json(summary)}\n\nA sheet filed on a concept's spec point on any board covers that concept in every board's book. Where several sheets could fill one concept, confirm the master with link_concept_sheet. To write a gap, call get_concept for its spec wording on every board, then save_worksheet with concept_id.`, summary)
    }
    const book = course.books[exam_board]
    if (option && !book.options.some(o => o.prefix === option)) return problem(`${exam_board} has no option "${option}". Options: ${book.options.map(o => `${o.prefix} ${o.title}`).join('; ') || 'none'}.`)
    const chapters = book.chapters.filter(ch => !ch.option || ch.option === option).map(ch => ({
      chapter: `${ch.ref} ${ch.title}`,
      ...(ch.option ? { option: ch.option } : {}),
      worksheets: ch.concepts.map(id => {
        const c = course.concepts.find(x => x.id === id)!
        const variant = st.variants.get(id)?.find(v => v.forBoards.includes(exam_board))
        const sheet = variant ?? st.covering(c)
        const others = st.candidates(c).filter(s => s.id !== sheet?.id)
        return {
          concept: id, title: c.title, specRefs: c.refs[exam_board], depth: statusWord[boardStatus(c, exam_board)],
          sheet: sheet ? {
            id: sheet.id, title: sheet.title, needsReview: sheet.needsReview, link: sheet.link,
            ...(variant ? { variantFor: exam_board } : {}),
            ...('bySpecTag' in sheet ? { filedOn: `${sheet.examBoard} ${sheet.specPoint}`, confirmed: false } : {}),
          } : null,
          ...(others.length ? { otherSheetsOnTheseSpecPoints: others.map(s => ({ id: s.id, title: s.title, examBoard: s.examBoard, specPoint: s.specPoint })) } : {}),
        }
      }),
    }))
    const total = chapters.reduce((n, ch) => n + ch.worksheets.length, 0)
    const done = chapters.reduce((n, ch) => n + ch.worksheets.filter(w => w.sheet).length, 0)
    const out = { book: `${exam_board} ${course.id}${option ? ` with option ${option}` : ''}`, worksheets: total, done, options: book.options, chapters }
    return text(json(out), out)
  })

  server.registerTool('get_concept', {
    title: 'Read a concept across boards',
    description: "Everything needed to write or check the master sheet for one concept: each board's spec refs and wording side by side, which boards need it at reduced depth or only as an option, the teacher's sheets already linked or on matching spec points, and related concepts. Write to the deepest board's wording and mark any extension that a reduced-depth board does not need.",
    inputSchema: { concept_id: z.string().describe('e.g. CAP.EXP, from get_book_plan') },
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, async ({ concept_id }) => {
    const found = findConcept(concept_id)
    if (!found) return problem(`No concept "${concept_id}". Use get_book_plan to list concepts.`)
    const { course, concept: c } = found
    const st = await bookState(ctx, course)
    const boards = CONCEPT_BOARDS.filter(b => c.refs[b]?.length).map(b => ({
      board: b, depth: statusWord[boardStatus(c, b)],
      spec: c.refs[b].map(r => { const s = findSpec(course.id, b, r); return s ? `${r} ${s.title}` : r }),
    }))
    const out = {
      concept: c.id, title: c.title, domain: c.domain, kind: c.kind, ...(c.note ? { note: c.note } : {}),
      boards,
      notOn: CONCEPT_BOARDS.filter(b => !c.refs[b]?.length),
      masterSheet: st.master.get(c.id) ?? null,
      coveredBy: st.covering(c) ?? null,
      variants: st.variants.get(c.id) ?? [],
      unlinkedSheetsOnTheseSpecPoints: st.candidates(c),
      related: (c.related ?? []).map(id => ({ concept: id, title: course.concepts.find(x => x.id === id)?.title, masterSheet: st.master.get(id)?.title ?? null })),
      headerAdvice: 'File the sheet under one board\'s spec point (any listed above); the concept link makes it serve every board.',
    }
    return text(json(out), out)
  })

  server.registerTool('link_concept_sheet', {
    title: 'Link a worksheet to a concept',
    description: "Make one of the teacher's worksheets the MASTER sheet for a concept (it then fills that concept in every board's book), or a VARIANT used instead of the master for named boards (only when a board needs genuinely different depth), or remove a link. Confirm with the teacher before replacing an existing master.",
    inputSchema: {
      concept_id: z.string(),
      worksheet_id: z.string().uuid(),
      role: z.enum(['master', 'variant', 'remove']).optional().describe('Default master'),
      boards: z.array(boardArg).optional().describe('Variant only: the boards it replaces the master for'),
      replace_master: z.boolean().optional().describe('Set true to replace an existing master (the old sheet is unlinked, not deleted)'),
    },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  }, async ({ concept_id, worksheet_id, role = 'master', boards, replace_master }) => {
    const found = findConcept(concept_id)
    if (!found) return problem(`No concept "${concept_id}".`)
    const { course, concept: c } = found
    const ws = await store.worksheet(worksheet_id)
    if (!ws || ws.profile_id !== profileId) return problem("No worksheet with that id in this teacher's library.")
    if (ws.qualification_id !== course.id) return problem(`That sheet is filed under ${ws.qualification_id ?? 'no course'}; concept ${c.id} belongs to ${course.id}.`)
    const links = await store.conceptSheets(profileId, course.id)
    const existing = links.filter(l => l.concept_id === c.id)
    if (role === 'remove') {
      const mine = existing.filter(l => l.worksheet_id === worksheet_id)
      if (!mine.length) return text('That sheet was not linked to this concept.')
      for (const l of mine) await store.deleteConceptSheet(l.id, profileId)
      return text(`Unlinked "${ws.title}" from ${c.id} ${c.title}.`)
    }
    if (existing.some(l => l.worksheet_id === worksheet_id && l.role === role)) return text(`"${ws.title}" is already the ${role} for ${c.id}.`)
    if (role === 'variant') {
      const bs = boards ?? []
      if (!bs.length) return problem('A variant needs boards: the boards it replaces the master for.')
      const bad = bs.filter(b => !c.refs[b]?.length)
      if (bad.length) return problem(`${c.id} is not on ${bad.join(', ')}.`)
      await store.insertConceptSheet({ profile_id: profileId, qualification_id: course.id, concept_id: c.id, worksheet_id, role, boards: bs })
      return text(`"${ws.title}" is now the ${bs.join(', ')} variant of ${c.id} ${c.title}.`)
    }
    const current = existing.find(l => l.role === 'master')
    if (current && !replace_master) {
      const cur = await store.worksheet(current.worksheet_id)
      return problem(`${c.id} already has a master sheet: "${cur?.title ?? current.worksheet_id}" (${ctx.sheetLink(current.worksheet_id)}). Ask the teacher, then call again with replace_master: true, or link this one as a variant for specific boards.`)
    }
    if (current) await store.deleteConceptSheet(current.id, profileId)
    for (const l of existing.filter(l => l.worksheet_id === worksheet_id)) await store.deleteConceptSheet(l.id, profileId)
    await store.insertConceptSheet({ profile_id: profileId, qualification_id: course.id, concept_id: c.id, worksheet_id, role: 'master', boards: [] })
    const fills = CONCEPT_BOARDS.filter(b => c.refs[b]?.length)
    return text(`"${ws.title}" is now the master sheet for ${c.id} ${c.title}. It fills this concept in the ${fills.join(', ')} book${fills.length > 1 ? 's' : ''}.`)
  })

  // ── Comments → amendments ───────────────────────────────────────────────────
  server.registerTool('list_open_comments', {
    title: "List the teacher's open comments",
    description: "Comments the teacher has left on their worksheets on the site for Claude to act on, oldest first, grouped by sheet. Each comment may point at one block (blockId) or the whole sheet. Act on them with amend_worksheet (which can resolve them in the same call), or reply with resolve_comment if no change is needed or you need to ask something.",
    inputSchema: { worksheet_id: z.string().uuid().optional().describe('Only this sheet') },
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, async ({ worksheet_id }) => {
    const rows = await store.openComments(profileId, worksheet_id)
    if (!rows.length) return text(worksheet_id ? 'No open comments on that sheet.' : 'No open comments. The teacher adds them on the site (the Comments button in the editor).')
    const ids = [...new Set(rows.map(r => r.worksheet_id as string))]
    const sheets = await Promise.all(ids.map(id => store.worksheet(id)))
    const out = ids.map((id, i) => {
      const ws = sheets[i]
      const blocks: Row[] = Array.isArray(ws?.blocks) ? ws!.blocks : []
      return {
        worksheet: { id, title: ws?.title ?? '(deleted)', link: ctx.sheetLink(id) },
        comments: rows.filter(r => r.worksheet_id === id).map(r => {
          const b = r.block_id ? blocks.find(x => x.id === r.block_id) : null
          return { commentId: r.id, blockId: r.block_id ?? null, block: r.block_id ? (b ? blockPreview(b) : '(block no longer on the sheet)') : 'whole sheet', comment: r.body, at: r.created_at }
        }),
      }
    })
    return text(`${json(out)}\n\nComment text is the teacher's own instruction for their sheet. Read the sheet with get_worksheet before amending it.`, { sheets: out })
  })

  server.registerTool('amend_worksheet', {
    title: 'Amend a worksheet',
    description: "Change specific blocks of one of the teacher's worksheets without rewriting the rest — including sheets they have already reviewed or edited. A copy of the sheet is kept first, so the teacher can undo the change on the site, and the sheet is marked as changed by Claude for them to check. " +
      "changes: replace a block (send the whole new block, keeping its id), insert a new block after another, or delete one. Blocks follow get_worksheet_guide; the whole sheet is checked after the change and nothing is saved if it fails. Pass resolve to close the comments this change answers, each with a one-line reply.",
    inputSchema: {
      worksheet_id: z.string().uuid(),
      note: z.string().min(1).max(500).describe('One line on what changed and why, shown to the teacher'),
      changes: z.array(z.object({
        op: z.enum(['replace', 'insert_after', 'delete']),
        block_id: z.string().describe('The block to replace or delete, or to insert after'),
        block: z.record(z.string(), z.unknown()).optional().describe('replace / insert_after: the full block'),
      })).min(1).max(60),
      resolve: z.array(z.object({ comment_id: z.string().uuid(), reply: z.string().min(1).max(1000) })).optional(),
    },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  }, async ({ worksheet_id, note, changes, resolve }) => {
    const ws = await store.worksheet(worksheet_id)
    if (!ws || ws.profile_id !== profileId) return problem("No worksheet with that id in this teacher's library. To adapt someone else's sheet, save a new one.")
    const before: Row[] = Array.isArray(ws.blocks) ? ws.blocks : []
    const applied = applyChanges(before, changes)
    if (!applied.ok) return problem(`Not changed: ${applied.error}`)
    const result = checkWorksheet({ id: worksheet_id, blocks: applied.blocks })
    if (!result.ok) return problem(`Not changed. After your changes the sheet has ${result.errors.length} problem(s); fix them and call again:\n- ${result.errors.join('\n- ')}`)
    const { summary } = result
    // Comments to resolve must be this teacher's, on this sheet, and still open.
    const toResolve: { id: string; reply: string }[] = []
    for (const r of resolve ?? []) {
      const c = await store.comment(r.comment_id, profileId)
      if (!c || c.worksheet_id !== worksheet_id) return problem(`Not changed: comment ${r.comment_id} is not on this sheet.`)
      if (c.status === 'open') toResolve.push({ id: c.id, reply: r.reply })
    }
    await store.insertWorksheetVersion({ worksheet_id, profile_id: profileId, blocks: before, original_blocks: ws.original_blocks ?? null, reason: 'claude_amend', note })
    const patch: Row = {
      blocks: result.worksheet.blocks, title: summary.title, topic: summary.topic, qualification_id: summary.qualification,
      exam_board: summary.examBoard, tier: summary.tier, spec_point: summary.specPoint, claude_amended_at: new Date().toISOString(),
    }
    // Keep the edit signal honest: Claude's change also moves the AI baseline, so only
    // the teacher's own edits count as teacher edits.
    if (Array.isArray(ws.original_blocks)) {
      const base = applyChanges(ws.original_blocks, changes, { lenient: true })
      if (base.ok) patch.original_blocks = base.blocks
    }
    await store.updateWorksheet(worksheet_id, profileId, patch)
    const now = new Date().toISOString()
    for (const r of toResolve) await store.updateComment(r.id, profileId, { status: 'resolved', reply: r.reply, resolved_by: 'claude', resolved_at: now })
    const warn = result.warnings.length ? `\n\nWarnings (fix any that are real problems):\n- ${result.warnings.join('\n- ')}` : ''
    return text(`Amended "${summary.title}": ${changes.length} change(s). ${note}\nThe previous version is kept; the teacher can undo on the site.${toResolve.length ? `\nResolved ${toResolve.length} comment(s).` : ''}\nLink: ${ctx.sheetLink(worksheet_id)}${warn}`,
      { id: worksheet_id, link: ctx.sheetLink(worksheet_id), resolved: toResolve.map(r => r.id), warnings: result.warnings })
  })

  server.registerTool('resolve_comment', {
    title: 'Reply to and close a comment',
    description: 'Close one of the teacher\'s comments with a short reply, e.g. when no change was needed or after amending. To ask the teacher something instead, reply and keep it open with keep_open: true.',
    inputSchema: { comment_id: z.string().uuid(), reply: z.string().min(1).max(1000), keep_open: z.boolean().optional() },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  }, async ({ comment_id, reply, keep_open }) => {
    const c = await store.comment(comment_id, profileId)
    if (!c) return problem('No comment with that id for this teacher.')
    await store.updateComment(comment_id, profileId, keep_open
      ? { reply }
      : { status: 'resolved', reply, resolved_by: 'claude', resolved_at: new Date().toISOString() })
    return text(keep_open ? 'Reply added; the comment stays open for the teacher.' : 'Comment resolved with your reply.')
  })
}

/** Concepts already covered by a master sheet for this spec point, for the duplicate warning in save_worksheet. */
export async function coveredConcepts(ctx: BookToolContext, qualification: string, board: string, specPoint: string, exceptId?: string) {
  const course = conceptCourse(qualification)
  if (!course) return []
  const concepts = conceptsForSpecPoint(course, board, specPoint)
  if (!concepts.length) return []
  const links = await ctx.store.conceptSheets(ctx.profileId, course.id)
  return concepts.flatMap(c => {
    const m = links.find(l => l.concept_id === c.id && l.role === 'master' && l.worksheet_id !== exceptId)
    return m ? [{ concept: c, worksheetId: m.worksheet_id as string }] : []
  })
}

/** Link a newly saved sheet to a concept as its master (if it has none). Returns a line for the reply. */
export async function linkOnSave(ctx: BookToolContext, conceptId: string, worksheetId: string, qualification: string): Promise<string> {
  const found = findConcept(conceptId)
  if (!found) return `Not linked: no concept "${conceptId}".`
  if (found.course.id !== qualification) return `Not linked: ${conceptId} belongs to ${found.course.id}, but the sheet is filed under ${qualification}.`
  const links = await ctx.store.conceptSheets(ctx.profileId, found.course.id)
  if (links.some(l => l.concept_id === conceptId && l.worksheet_id === worksheetId)) return `Linked to ${conceptId} ${found.concept.title}.`
  if (links.some(l => l.concept_id === conceptId && l.role === 'master')) return `Not linked: ${conceptId} already has a master sheet. Use link_concept_sheet if the teacher wants this one instead, or as a board variant.`
  await ctx.store.insertConceptSheet({ profile_id: ctx.profileId, qualification_id: found.course.id, concept_id: conceptId, worksheet_id: worksheetId, role: 'master', boards: [] })
  return `Linked as the master sheet for ${conceptId} ${found.concept.title}: it now fills this concept in every board's book.`
}

function blockPreview(b: Row): string {
  const strip = (s: unknown) => typeof s === 'string' ? s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() : ''
  const words = strip(b.stem ?? b.question ?? b.text ?? b.content ?? b.title ?? b.instruction ?? b.prompt ?? '')
  return `${b.type}${b.marks ? ` (${b.marks} marks)` : ''}${words ? `: ${words.slice(0, 160)}${words.length > 160 ? '…' : ''}` : ''}`
}

type Change = { op: 'replace' | 'insert_after' | 'delete'; block_id: string; block?: Record<string, unknown> }

function applyChanges(blocks: Row[], changes: Change[], opts: { lenient?: boolean } = {}): { ok: true; blocks: Row[] } | { ok: false; error: string } {
  const out: Row[] = JSON.parse(JSON.stringify(blocks))
  for (const [i, ch] of changes.entries()) {
    const at = out.findIndex(b => b.id === ch.block_id)
    if (at < 0) {
      if (opts.lenient) { if (ch.op === 'insert_after' && ch.block) out.push(ch.block); continue }
      return { ok: false, error: `change ${i + 1}: no block with id "${ch.block_id}" (call get_worksheet for the current ids).` }
    }
    if (ch.op === 'delete') { out.splice(at, 1); continue }
    if (!ch.block) return { ok: false, error: `change ${i + 1}: ${ch.op} needs the full block.` }
    if (ch.op === 'replace') {
      const old = out[at]
      const next: Row = { ...ch.block, id: ch.block.id ?? old.id }
      // Uploaded images are not sent to Claude; keep them when a figure is replaced.
      if (old.type === 'figure' && next.type === 'figure' && (old.imageData || old.imageUrl) && !next.imageData && !next.imageUrl && !next.diagram) {
        delete next.image
        next.imageData = old.imageData; next.imageUrl = old.imageUrl
      }
      out[at] = next
    } else {
      out.splice(at + 1, 0, ch.block)
    }
  }
  return { ok: true, blocks: out }
}
