// End-to-end test of the MCP server: the real /api/mcp handler on a local HTTP server with an
// in-memory store, driven by the official MCP client exactly as Claude would. Run: npm run test:mcp
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { readFileSync } from 'node:fs'
import { createMemoryStore, startServer, checker, ME, TOKEN, TEACHER_TOKEN } from './test-support.mts'

const { db, store } = createMemoryStore()
const wave = JSON.parse(readFileSync(new URL('./fixtures/wave-equation.json', import.meta.url), 'utf8'))
const server = await startServer(store)
const url = server.url
const { ok, done } = checker()
const txt = (r: any) => r.content?.map((c: any) => c.text).join('\n') ?? ''

// Auth
for (const [name, headers, status] of [
  ['no token', {}, 401],
  ['bad token', { Authorization: 'Bearer nope' }, 401],
  ['non-admin teacher token', { Authorization: `Bearer ${TEACHER_TOKEN}` }, 403],
  ['bad x-api-key', { 'x-api-key': 'nope' }, 401],
] as const) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream', ...headers }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }) })
  ok(r.status === status, `${name} → ${status}`, r.status)
}

// claude.ai request-header connectors: the bare token in x-api-key or x-auth-token
for (const [name, headers] of [
  ['x-api-key', { 'x-api-key': TOKEN }],
  ['x-auth-token', { 'x-auth-token': TOKEN }],
  ['x-api-key with "Bearer "', { 'x-api-key': `Bearer ${TOKEN}` }],
] as const) {
  const c = new Client({ name: 'e2e-header', version: '1.0.0' })
  await c.connect(new StreamableHTTPClientTransport(url, { requestInit: { headers } }))
  ok((await c.listTools()).tools.length === 18, `token accepted in ${name}`)
  await c.close()
}

const client = new Client({ name: 'e2e', version: '1.0.0' })
await client.connect(new StreamableHTTPClientTransport(url, { requestInit: { headers: { Authorization: `Bearer ${TOKEN}` } } }))
console.log('\nServer instructions present:', !!client.getInstructions())

const tools = (await client.listTools()).tools.map(t => t.name)
ok(tools.length === 18, `18 tools: ${tools.join(', ')}`)
const prompts = (await client.listPrompts()).prompts.map(p => p.name)
ok(prompts.includes('make-worksheet') && prompts.includes('plan-unit'), `prompts: ${prompts.join(', ')}`)

const call = (name: string, args: Record<string, unknown> = {}) => client.callTool({ name, arguments: args }) as Promise<any>

const guide = await call('get_worksheet_guide')
ok(txt(guide).includes('save_worksheet') && !txt(guide).includes('Editor → **Open**'), 'guide is the MCP wording')

const courses = await call('list_my_courses')
ok(courses.structuredContent.myCourses[0].qualification === 'gcse-physics', 'list_my_courses returns the teacher\'s course')

const spec = await call('search_spec', { query: 'wave equation', qualification: 'gcse-physics', exam_board: 'AQA' })
ok(spec.structuredContent.results[0].ref === '4.6.1.2', 'search_spec "wave equation" → 4.6.1.2', spec.structuredContent?.results?.[0])
const byRef = await call('search_spec', { query: '4.6.2.1', qualification: 'gcse-physics', exam_board: 'AQA' })
ok(byRef.structuredContent.results[0].ref === '4.6.2.1', 'search_spec by ref')

const topics = await call('get_spec_topics', { qualification: 'gcse-physics', exam_board: 'AQA', topic_ref: '4.6.1' })
ok(topics.structuredContent.topic.points.length === 5, 'get_spec_topics 4.6.1 has 5 points')

const lib = await call('search_library', { spec_point: '4.6.1.2' })
ok(lib.structuredContent.results.length === 1 && lib.structuredContent.results[0].totalMarks === 34, 'search_library finds the public sheet with its marks')

const other = await call('get_worksheet', { id: '44444444-4444-4444-8444-444444444444' })
ok(txt(other).includes('Save changes as a new worksheet'), 'get_worksheet on someone else\'s public sheet says save as new')

// Save: errors first
const bad = JSON.parse(JSON.stringify(wave)); delete bad.id; bad.blocks[0].specPoint = '4.6.1.9'
const badRes = await call('save_worksheet', { worksheet: bad })
ok(badRes.isError && txt(badRes).includes('4.6.1.2 ('), 'bad spec ref rejected with suggestions')
ok(db.worksheets.length === 1, 'nothing saved on error')

// Save a new sheet
const good = JSON.parse(JSON.stringify(wave)); delete good.id
const saved = await call('save_worksheet', { worksheet: good, worksheet_type: 'maths' })
ok(!saved.isError, 'valid sheet saved', txt(saved))
const newId = saved.structuredContent.id
const row = db.worksheets.find(w => w.id === newId)!
ok(row.profile_id === ME && row.source === 'mcp' && row.needs_review === true && row.is_public === false && row.share_enabled === false, 'row is private, from MCP, needs review')
ok(row.ai_generated === true && row.worksheet_type === 'maths' && JSON.stringify(row.original_blocks) === JSON.stringify(row.blocks), 'AI baseline recorded')
ok(row.spec_point === '4.6.1.2' && row.qualification_id === 'gcse-physics' && row.exam_board === 'AQA', 'taxonomy columns filled from header')
ok(txt(saved).includes(`/share/${newId}`), 'link returned', txt(saved))

ok(row.blocks[0].showLines === false, 'new sheets have answer lines off')
const lined = JSON.parse(JSON.stringify(good)); lined.blocks[0].showLines = true
const linedRes = await call('save_worksheet', { worksheet: lined })
const linedAt = db.worksheets.findIndex(w => w.id === linedRes.structuredContent.id)
ok(db.worksheets[linedAt].blocks[0].showLines === true, 'answer lines stay on when asked for')
db.worksheets.splice(linedAt, 1)

// Revise the unreviewed draft
good.id = newId; good.blocks[0].title = 'The wave equation (revised)'
const revised = await call('save_worksheet', { worksheet: good })
ok(!revised.isError && db.worksheets.find(w => w.id === newId)!.title === 'The wave equation (revised)', 'revising an unreviewed draft replaces it')

// After the teacher reviews it on the site, Claude can't overwrite it
row.needs_review = false
const blocked = await call('save_worksheet', { worksheet: good })
ok(blocked.isError && txt(blocked).includes('new worksheet'), 'reviewed sheet cannot be overwritten')

// Someone else's id
const stolen = JSON.parse(JSON.stringify(wave)); stolen.id = '44444444-4444-4444-8444-444444444444'
const st = await call('save_worksheet', { worksheet: stolen })
ok(st.isError && txt(st).includes('does not own'), 'cannot overwrite another teacher\'s sheet')

const mine = await call('list_my_worksheets', {})
ok(mine.structuredContent.results.length === 1 && mine.structuredContent.results[0].fromClaude, 'list_my_worksheets shows only mine')

// Schemes
const schemes = await call('list_schemes')
const schemeId = schemes.structuredContent.schemes[0].id
const pointNotTopic = await call('add_scheme_topic', { scheme_id: schemeId, topic_ref: '4.6.1.2', week_start: 12 })
ok(pointNotTopic.isError && txt(pointNotTopic).includes('"4.6.1"'), 'scheme rejects a point ref and suggests the topic')
const added = await call('add_scheme_topic', { scheme_id: schemeId, topic_ref: '4.6.1', week_start: 12, week_end: 14 })
ok(!added.isError, 'topic 4.6.1 added for weeks 12–14', txt(added))
const att = await call('add_worksheet_to_scheme', { scheme_topic_id: added.structuredContent.schemeTopicId, worksheet_id: newId })
ok(!att.isError, 'worksheet attached to scheme topic', txt(att))
const again = await call('add_worksheet_to_scheme', { scheme_topic_id: added.structuredContent.schemeTopicId, worksheet_id: newId })
ok(!again.isError && txt(again).includes('already attached'), 'duplicate attach handled')
const scheme = await call('get_scheme', { scheme_id: schemeId })
ok(txt(scheme).includes('12–14') && txt(scheme).includes('revised'), 'get_scheme shows the week and the sheet')

const p = await client.getPrompt({ name: 'make-worksheet', arguments: { request: 'Higher sheet on the wave equation' } })
ok((p.messages[0].content as any).text.includes('get_worksheet_guide'), 'make-worksheet prompt')

// ── Study books ──────────────────────────────────────────────────────────────
const alevel = (title: string, specPoint = '3.3.1.1') => {
  const w = JSON.parse(JSON.stringify(wave)); delete w.id
  Object.assign(w.blocks[0], { title, qualification: 'alevel-physics', examBoard: 'AQA', specPoint })
  return w
}
const plan0 = await call('get_book_plan')
ok(!plan0.isError && plan0.structuredContent.concepts > 150 && plan0.structuredContent.writeNext[0].coreOn.length === 4, 'get_book_plan summary lists concepts and puts all-board gaps first', plan0.structuredContent?.writeNext?.[0])

const s1 = await call('save_worksheet', { worksheet: alevel('Wave basics'), concept_id: 'WAV.BASICS' })
const s1Id = s1.structuredContent.id
ok(!s1.isError && txt(s1).includes('master sheet for WAV.BASICS') && db.conceptSheets.length === 1, 'save_worksheet with concept_id links the master', txt(s1))
const s2 = await call('save_worksheet', { worksheet: alevel('Waves again') })
const s2Id = s2.structuredContent.id
ok(txt(s2).includes('WAV.BASICS') && txt(s2).includes('already has a master'), 'saving on a covered spec point warns about the existing master', txt(s2))

const aqaBook = await call('get_book_plan', { exam_board: 'AQA' })
const allW = aqaBook.structuredContent.chapters.flatMap((c: any) => c.worksheets)
ok(allW.find((w: any) => w.concept === 'WAV.BASICS')?.sheet?.id === s1Id, 'AQA book shows the master in its chapter')
ok(allW.find((w: any) => w.concept === 'WAV.GRAPHS')?.candidates?.some((c: any) => c.id === s2Id), 'unlinked sheet offered as a candidate for a matching gap')
ok(!aqaBook.structuredContent.chapters.some((c: any) => c.option), 'no option chapters unless an option is chosen')
const astro = await call('get_book_plan', { exam_board: 'AQA', option: '3.9.' })
ok(astro.structuredContent.chapters.some((c: any) => c.option === '3.9.'), 'option 3.9. adds astrophysics chapters')
const badOpt = await call('get_book_plan', { exam_board: 'OCR', option: '3.9.' })
ok(badOpt.isError, 'unknown option rejected')
const ocrBook = await call('get_book_plan', { exam_board: 'OCR' })
ok(ocrBook.structuredContent.chapters.flatMap((c: any) => c.worksheets).find((w: any) => w.concept === 'WAV.BASICS')?.sheet?.id === s1Id, 'the same master fills the OCR book')

const cap = await call('get_concept', { concept_id: 'CAP.EXP' })
ok(cap.structuredContent.boards.length === 4 && cap.structuredContent.boards.some((b: any) => b.spec.some((x: string) => x.startsWith('6.1.3 '))), 'get_concept gives every board\'s spec wording')

const dup = await call('link_concept_sheet', { concept_id: 'WAV.BASICS', worksheet_id: s2Id })
ok(dup.isError && txt(dup).includes('already has a master'), 'a second master is refused')
const noBoards = await call('link_concept_sheet', { concept_id: 'WAV.BASICS', worksheet_id: s2Id, role: 'variant' })
ok(noBoards.isError, 'variant needs boards')
const variant = await call('link_concept_sheet', { concept_id: 'WAV.BASICS', worksheet_id: s2Id, role: 'variant', boards: ['OCR'] })
ok(!variant.isError, 'variant linked for OCR')
const ocr2 = await call('get_book_plan', { exam_board: 'OCR' })
ok(ocr2.structuredContent.chapters.flatMap((c: any) => c.worksheets).find((w: any) => w.concept === 'WAV.BASICS')?.sheet?.id === s2Id, 'OCR book uses the OCR variant')
const notMine = await call('link_concept_sheet', { concept_id: 'WAV.BASICS', worksheet_id: '44444444-4444-4444-8444-444444444444' })
ok(notMine.isError, 'cannot link another teacher\'s sheet')

// ── Comments → amend ─────────────────────────────────────────────────────────
db.worksheets.find(w => w.id === s1Id)!.needs_review = false   // reviewed on the site
const cId = '77777777-7777-4777-8777-000000000001'
db.comments.push({ id: cId, worksheet_id: s1Id, profile_id: ME, block_id: 'q-001', body: 'Make Q1 a two-step calculation', status: 'open', created_at: new Date().toISOString() })
db.comments.push({ id: '77777777-7777-4777-8777-000000000002', worksheet_id: s1Id, profile_id: ME, block_id: null, body: 'Is the title right?', status: 'open', created_at: new Date().toISOString() })
const open = await call('list_open_comments')
ok(open.structuredContent.sheets[0].comments.length === 2 && open.structuredContent.sheets[0].comments[0].block.includes('water wave'), 'list_open_comments shows the comment and its block')
const gw = await call('get_worksheet', { id: s1Id })
ok(txt(gw).includes('openComments') && txt(gw).includes('amend_worksheet'), 'get_worksheet shows open comments and how to amend')

const before = JSON.stringify(db.worksheets.find(w => w.id === s1Id)!.blocks)
const badId = await call('amend_worksheet', { worksheet_id: s1Id, note: 'x', changes: [{ op: 'delete', block_id: 'nope' }] })
ok(badId.isError && JSON.stringify(db.worksheets.find(w => w.id === s1Id)!.blocks) === before, 'unknown block id: nothing changed')
const badBlock = await call('amend_worksheet', { worksheet_id: s1Id, note: 'x', changes: [{ op: 'replace', block_id: 'q-001', block: { type: 'question' } }] })
ok(badBlock.isError && db.versions.length === 0, 'invalid block: refused, no version saved', txt(badBlock))
const q1 = JSON.parse(before).find((b: any) => b.id === 'q-001')
const newQ1 = { ...q1, stem: 'A water wave travels 0.60 m in 2.0 s. Its wavelength is 0.15 m. Calculate its frequency.', marks: 3, markScheme: 'v = 0.60/2.0 = 0.30 m/s [1]; f = v/λ [1]; f = 2.0 Hz [1]', numericalAnswer: '2' }
const amended = await call('amend_worksheet', { worksheet_id: s1Id, note: 'Q1 is now a two-step calculation', changes: [{ op: 'replace', block_id: 'q-001', block: newQ1 }], resolve: [{ comment_id: cId, reply: 'Now two steps: speed first, then frequency.' }] })
const row1 = db.worksheets.find(w => w.id === s1Id)!
ok(!amended.isError && row1.blocks.find((b: any) => b.id === 'q-001').marks === 3, 'amend_worksheet changes the one block on a reviewed sheet', txt(amended))
ok(row1.blocks.length === JSON.parse(before).length, 'other blocks untouched')
ok(db.versions.length === 1 && JSON.stringify(db.versions[0].blocks) === before, 'previous version kept for undo')
ok(row1.original_blocks.find((b: any) => b.id === 'q-001').marks === 3, 'AI baseline moved with Claude\'s change')
ok(!!row1.claude_amended_at, 'sheet marked as changed by Claude')
ok(db.comments[0].status === 'resolved' && db.comments[0].resolved_by === 'claude', 'comment resolved with the reply')
const ask = await call('resolve_comment', { comment_id: '77777777-7777-4777-8777-000000000002', reply: 'Do you want it to say "speed" or "wave equation"?', keep_open: true })
ok(!ask.isError && db.comments[1].status === 'open' && db.comments[1].reply.includes('speed'), 'resolve_comment can reply and keep it open')
const theirs = await call('amend_worksheet', { worksheet_id: '44444444-4444-4444-8444-444444444444', note: 'x', changes: [{ op: 'delete', block_id: 'q-001' }] })
ok(theirs.isError, 'cannot amend another teacher\'s sheet')

// Labelled diagram: labels hidden on the sheet, one mark each
const ldSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="360" viewBox="0 0 600 360"><circle cx="300" cy="180" r="100" fill="none" stroke="#000"/><line x1="300" y1="180" x2="470" y2="60" stroke="#000"/><line x1="200" y1="180" x2="120" y2="300" stroke="#000"/></svg>'
const ldBlock = { id: 'lbl-001', type: 'labelled_diagram', heading: 'Label the diagram.', svg: ldSvg, labels: [
  { text: 'nucleus', x: 470, y: 60, anchor: 'start' }, { text: 'cell membrane', x: 120, y: 300, anchor: 'end' }] }
const withLd = JSON.parse(JSON.stringify(wave)); delete withLd.id; withLd.blocks.splice(2, 0, ldBlock)
const ldSaved = await call('save_worksheet', { worksheet: withLd })
ok(!ldSaved.isError, 'labelled_diagram saved', txt(ldSaved))
const ldRow = db.worksheets.find(w => w.id === ldSaved.structuredContent?.id)
const ldStored = ldRow?.blocks.find((b: any) => b.type === 'labelled_diagram')
ok(ldStored?.showLabelBank === true && ldStored.size === 'medium' && ldStored.labels.every((l: any) => l.id), 'labelled_diagram defaults filled in (label bank shown)')
ok(ldSaved.structuredContent?.summary?.totalMarks === 36 || txt(ldSaved).includes('36 marks'), 'labelled_diagram adds a mark per label', ldSaved.structuredContent?.summary)
const ldBad = JSON.parse(JSON.stringify(withLd)); ldBad.blocks[2].labels[0].x = 900
const ldBadRes = await call('save_worksheet', { worksheet: ldBad })
ok(ldBadRes.isError && txt(ldBadRes).includes('outside the viewBox'), 'label outside the viewBox rejected')

const bp = await client.getPrompt({ name: 'build-book', arguments: { board: 'WJEC' } })
ok((bp.messages[0].content as any).text.includes('get_book_plan'), 'build-book prompt')

await client.close(); server.close()
done()
