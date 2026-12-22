// Checks the pages search engines read: npm run test:pages
import assert from 'node:assert/strict'
import { publicPage, sheetPath, type PublicPagesStore } from '../api/_lib/public-pages.js'
import { rich } from '../api/_lib/public-sheet.js'

const id = '4ec6650b-9e6c-4998-afcf-a558ac473cb6'
const sheet = {
  id, title: 'Photons & “waves”', topic: 'Light', qualification_id: 'alevel-physics', exam_board: 'Edexcel', spec_point: '95', tier: 'both', updated_at: '2026-12-01T00:00:00Z',
  blocks: [
    { id: 'h', type: 'header' },
    { id: 'q', type: 'question', stem: 'State the unit.', marks: 1, lines: 3, parts: [{ lines: 4, id: 'p', label: 'a', stem: 'Work out x < 5', marks: 2, markScheme: 'SECRET1', numericalAnswer: 'SECRET2' }], markScheme: 'SECRET3' },
    { id: 'c', type: 'cloze', heading: '', text: 'A [SECRET4] of light', showWordBank: false },
    { id: 'm', type: 'multiple_choice', stem: 'Pick', options: ['one', 'two'], correctIndex: 1, markScheme: 'SECRET5', marks: 1 },
    { id: 't', type: 'data', heading: 'Table', columns: [{ label: 'V', unit: 'V' }, { label: 'I' }], rows: [['1', 'SECRET6']], hiddenCells: ['0,1'], display: 'table' },
    { id: 'n', type: 'numerical_answers', heading: 'SECRET7' },
    { id: 'l', type: 'labelled_diagram', heading: '', svg: '<svg viewBox="0 0 9 9"></svg>', labels: [{ id: 'a', text: 'SECRET8', x: 1, y: 1 }], showLabelBank: false },
    { id: 'u', type: 'figure', caption: 'Upload', size: 'medium', imageData: 'data:image/png;base64,iVBORw0KGgo=' },
  ],
}
const store: PublicPagesStore = {
  list: async () => [sheet, { ...sheet, id: '790e6f37-4be8-4cf7-a4bc-bd59e8d9c606', title: 'Other' }],
  sheet: async s => id.startsWith(s) ? sheet : null,
  shared: async s => s === id ? sheet : null,
}

const path = sheetPath(sheet)
assert.equal(path, '/worksheets/photons-waves-4ec6650b')
const ok = await publicPage('sheet', path.split('/')[2], store)
assert.equal(ok.status, 200)
assert.doesNotMatch(decodeURIComponent((ok.body as string).replace(/%(?![\da-f]{2})/gi, '%25')), /SECRET/, 'answers must stay off the page')
assert.match(ok.body as string, /Work out x &lt; 5/)
assert.match(ok.body as string, /worksheet with answers \| Edexcel A Level Physics<\/title>/)
assert.match(ok.body as string, /\/worksheets\/other-790e6f37/)
JSON.parse(/ld\+json">(.*?)<\/script>/.exec(ok.body as string)![1])

assert.doesNotMatch(ok.body as string, /answer-line/)
assert.equal((ok.body as string).split(`/onboarding?return=%2Flibrary%2F${id}"`).length - 1, 3, 'every log-in link comes back to the sheet')
assert.match(ok.body as string, /src="\/worksheets\/pictures\/4ec6650b\/u"/)
const pic = await publicPage('picture', '4ec6650b/u', store)
assert.deepEqual([pic.status, pic.type, (pic.body as Buffer).toString('latin1', 1, 4)], [200, 'image/png', 'PNG'])
assert.equal((await publicPage('picture', '4ec6650b/q', store)).status, 404)

const moved = await publicPage('sheet', 'old-title-4ec6650b', store)
assert.deepEqual([moved.status, moved.location], [308, path])
assert.equal((await publicPage('sheet', 'nope-00000000', store)).status, 404)
assert.equal((await publicPage('sheet', 'nope', store)).status, 404)
assert.equal((await publicPage('sheet', 'science-4ec6650b', { ...store, sheet: async () => ({ ...sheet, title: '', topic: '' }) })).status, 404, 'untitled sheets have no page')
assert.match((await publicPage('sitemap', '', store)).body as string, /photons-waves-4ec6650b<\/loc><lastmod>2026/)
const share = await publicPage('share', id, store)
assert.match(share.body as string, /og:title" content="Photons &amp; “waves” worksheet/)
assert.match(share.body as string, /noindex/)
assert.equal((await publicPage('share', '"><script>', store)).body.includes('"><script>'), false)

assert.equal(rich('<p onclick="x()">a<script>b</script><img src=x onerror=y><strong>c</p>'), '<p>ab<strong>c</strong></p>')
assert.equal(rich('a &amp; b'), 'a &amp;amp; b')          // no tags: plain text, as the app shows it
assert.equal(rich('<p>a &amp; b</p>'), '<p>a &amp; b</p>')
assert.match(rich('<span data-type="math" data-latex="a > b"></span>'), /<math/)
console.log('Public pages: all checks passed')
