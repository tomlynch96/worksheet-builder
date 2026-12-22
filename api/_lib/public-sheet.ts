// Turns a worksheet into plain, readable HTML for its public page (/worksheets/<slug>).
// Questions only: every answer (mark schemes, cloze words, correct options, hidden table
// cells, the numerical answers box) stays off the page. Pupils can find these pages too.
import katex from 'katex'
import 'katex/contrib/mhchem'
import { catmullRomPath, computeBarLayout, computeGraphLayout, toSvgCoords } from '../../src/utils/graphLayout.js'
import { extractClozeWords, clozeToDisplayParts, seededShuffle } from '../../src/utils/shuffle.js'
import { renderLabelledDiagram } from '../../src/utils/labelledDiagram.js'
import type { Row } from './store.js'

export const esc = (s: unknown) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')

const ALLOWED = new Set(['p', 'strong', 'em', 'b', 'i', 'u', 's', 'sub', 'sup', 'ul', 'ol', 'li'])
const TAG = /<(\/?)([a-z][a-z0-9]*)\b((?:"[^"]*"|'[^']*'|[^'">])*)>/gi
const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }

function decode(s: string): string {
  return s.replace(/&(?:#x([\da-f]{1,6})|#(\d{1,7})|([a-z]+));/gi, (whole, hex, dec, name) => {
    if (name) return NAMED[name.toLowerCase()] ?? whole
    const code = hex ? parseInt(hex, 16) : Number(dec)
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole
  })
}

const text = (s: string) => esc(decode(s))
const math = (latex: string) => katex.renderToString(latex, { throwOnError: false, output: 'mathml' })

/** Editor HTML → safe HTML: a short list of tags with no attributes, and maths as MathML. */
export function rich(html: unknown): string {
  const src = String(html ?? '')
  if (!src.includes('<')) return esc(src)
  const open: string[] = []
  let out = ''
  let last = 0
  for (const m of src.matchAll(TAG)) {
    out += text(src.slice(last, m.index))
    last = m.index + m[0].length
    const name = m[2].toLowerCase()
    if (name === 'br') { out += '<br>'; continue }
    if (name === 'span' && !m[1]) {
      const attr = (key: string) => new RegExp(`\\s${key}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i').exec(m[3])
      const latex = attr('data-latex') ?? attr('latex')
      const chem = attr('data-chem')
      if (latex) out += math(decode(latex[1] ?? latex[2]))
      else if (chem) out += math(`\\ce{${decode(chem[1] ?? chem[2])}}`)
      continue
    }
    if (!ALLOWED.has(name)) continue
    if (!m[1]) { open.push(name); out += `<${name}>`; continue }
    if (!open.includes(name)) continue
    for (let t = open.pop(); t; t = open.pop()) { out += `</${t}>`; if (t === name) break }
  }
  out += text(src.slice(last))
  while (open.length) out += `</${open.pop()}>`
  return out
}

export const plain = (html: unknown) => decode(String(html ?? '').replace(TAG, ' ')).replace(/\s+/g, ' ').trim()

const marks = (n: number) => n > 0 ? `<span class="pr-marks">[${n} mark${n === 1 ? '' : 's'}]</span>` : ''

// The markup below copies src/components/preview/WorksheetPreview.tsx class for class, and the
// page loads that component's own stylesheet, so a sheet looks the same here as in the app.
// Change the two together. public/public-sheet.js then splits the sheet into A4 pages.

const span = (html: unknown) => `<span>${rich(html)}</span>`

// ── Figures and data ─────────────────────────────────────────────────────────

// As an image, so nothing inside the SVG can run
const svgImage = (svg: string, alt: string, maxHeight: number) => image(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg).replace(/'/g, '%27')}`, alt, maxHeight)
const image = (src: string, alt: string, maxHeight: number) => `<img src="${esc(src)}" alt="${esc(alt)}" class="pr-figure-image" style="max-height:${maxHeight}px">`

type PictureUrl = (b: Row) => string

const FIGURE_HEIGHTS: Record<string, number> = { small: 100, medium: 180, large: 300 }
const LABELLED_HEIGHTS: Record<string, number> = { small: 200, medium: 300, large: 440 }

/** An uploaded picture's type and bytes, or null. Only plain image types are served. */
export function picture(b: Row): { type: string; bytes: Buffer } | null {
  const m = /^data:(image\/(?:png|jpeg|gif|webp));base64,/.exec(String(b.imageData ?? '').slice(0, 40))
  return m ? { type: m[1], bytes: Buffer.from(b.imageData.slice(m[0].length), 'base64') } : null
}

function figure(b: Row, pictureUrl: PictureUrl): string {
  const caption = b.caption ? `<span class="pr-figure-label">${esc(b.caption)}</span>` : ''
  const alt = b.caption || 'Diagram'
  const height = FIGURE_HEIGHTS[b.size] ?? 180
  let img = ''
  if (b.diagram?.template) {
    const svg = String(b.diagram.template).replace(/\{\{\s*([A-Za-z][A-Za-z0-9_]*)\s*\}\}/g, (whole, key) => {
      const v = (b.diagram.variables ?? []).find((x: Row) => x.key === key)
      if (!v) return whole
      const unit = String(v.unit ?? '').trim()
      return esc(unit ? `${v.value}${unit.startsWith('°') ? '' : ' '}${unit}` : v.value)
    })
    img = svgImage(svg, alt, height)
  } else if (typeof b.imageUrl === 'string' && b.imageUrl.startsWith('https://') && !b.imageData) {
    img = image(b.imageUrl, alt, height)
  } else if (picture(b)) {
    img = image(pictureUrl(b), alt, height)
  }
  return `<div class="pr-figure">${img}${caption}</div>`
}

const axis = (c: Row | undefined) => c ? `${c.label ?? ''}${c.unit ? ` (${c.unit})` : ''}` : ''
const dataHeading = (b: Row) => b.heading ? `<p class="pr-data-heading">${esc(b.heading)}</p>` : ''

function table(b: Row): string {
  const hidden = new Set<string>(b.hiddenCells ?? [])
  const head = (b.columns ?? []).map((c: Row) => `<th class="pr-th">${esc(axis(c))}</th>`).join('')
  const rows = (b.rows ?? []).map((r: string[], i: number) => `<tr>${r.map((c, j) => `<td class="pr-td">${hidden.has(`${i},${j}`) ? '' : esc(c)}</td>`).join('')}</tr>`).join('')
  return `<div class="pr-data-table">${dataHeading(b)}<table class="pr-table"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>`
}

const W = 440, L = 48, T = 16, PW = W - L - 16

// Small gridlines: five to each labelled step, leaving out the labelled ones
function minorLines(ticks: { value: number }[], min: number, max: number): number[] {
  const step = Math.max((ticks.length > 1 ? ticks[1].value - ticks[0].value : Math.max(max - min, 1)) / 5, 1e-10)
  const out: number[] = []
  for (let v = min; v <= max + step * 0.01; v += step) if (!ticks.some(t => Math.abs(t.value - v) < step * 0.01)) out.push(v)
  return out
}

function graph(b: Row): string {
  const g = b.graph ?? {}
  const rows = b.rows ?? [], cols = b.columns ?? [], omit = g.omitRows ?? []
  const bar = b.display === 'bar'
  const H = bar ? 280 : 300, PH = H - T - (bar ? 48 : 44)
  const label = (x: number, y: number, s: unknown, anchor = 'middle') => `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="9" fill="#374151">${esc(s)}</text>`
  const title = (x: number, y: number, s: string, extra = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-size="10" font-weight="600" fill="#1f2937"${extra}>${esc(s)}</text>`
  const line = (x1: number, y1: number, x2: number, y2: number, stroke: string, width: number) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${width}"/>`
  const across = (y: number, minor: boolean) => line(L, y, L + PW, y, minor ? '#e5e7eb' : '#d1d5db', minor ? 0.5 : 1)
  const down = (x: number, minor: boolean) => line(x, T, x, T + PH, minor ? '#e5e7eb' : '#d1d5db', minor ? 0.5 : 1)
  const axes = line(L, T, L, T + PH, '#374151', 1.5) + line(L, T + PH, L + PW, T + PH, '#374151', 1.5)
  let out = ''
  if (bar) {
    const { categories, yTicks, yMax } = computeBarLayout(rows, g.xCol ?? 0, g.yCol ?? 1, omit)
    const y = (v: number) => T + PH - (v / (yMax || 1)) * PH
    const gap = PW / (categories.length || 1), w = Math.min(40, gap * 0.6)
    if (yTicks.length > 1) out += minorLines(yTicks, 0, yMax).map(v => across(y(v), true)).join('')
    out += yTicks.map(t => across(y(t.value), false)).join('') + axes
    if (g.showYScale) out += yTicks.map(t => label(L - 4, y(t.value) + 3, t.label, 'end')).join('')
    categories.forEach((c, i) => {
      const cx = L + gap * (i + 0.5)
      if (c.visible && c.value > 0) out += `<rect x="${cx - w / 2}" y="${y(c.value)}" width="${w}" height="${T + PH - y(c.value)}" fill="#3b82f6" opacity="0.8"/>`
      if (g.showXScale) out += label(cx, T + PH + 14, c.label)
    })
  } else {
    const layout = computeGraphLayout(rows, g.xCol ?? 0, g.yCol ?? 1, omit)
    const { xTicks, yTicks, xMin, xMax, yMin, yMax } = layout
    const at = (x: number, y: number) => { const p = toSvgCoords({ x, y }, layout, PW, PH); return { x: p.cx + L, y: p.cy + T } }
    out += minorLines(xTicks, xMin, xMax).map(v => down(at(v, yMin).x, true)).join('') + minorLines(yTicks, yMin, yMax).map(v => across(at(xMin, v).y, true)).join('')
    out += xTicks.map(t => down(at(t.value, yMin).x, false)).join('') + yTicks.map(t => across(at(xMin, t.value).y, false)).join('') + axes
    if (g.showXScale) out += xTicks.map(t => label(at(t.value, yMin).x, T + PH + 14, t.label)).join('')
    if (g.showYScale) out += yTicks.map(t => label(L - 4, at(xMin, t.value).y + 3, t.label, 'end')).join('')
    if (g.showFitLine !== false && g.fitType === 'linear' && layout.bestFitLine) {
      const f = layout.bestFitLine, p = at(f.x1, f.y1), q = at(f.x2, f.y2)
      out += line(p.x, p.y, q.x, q.y, '#dc2626', 1.5)
    }
    if (g.showFitLine !== false && g.fitType === 'curve') out += `<path d="${catmullRomPath(layout.points, layout, PW, PH, L, T)}" fill="none" stroke="#dc2626" stroke-width="1.5"/>`
    for (const pt of layout.points) { const p = at(pt.x, pt.y); out += line(p.x - 4, p.y - 4, p.x + 4, p.y + 4, '#1e3a5f', 1.5) + line(p.x + 4, p.y - 4, p.x - 4, p.y + 4, '#1e3a5f', 1.5) }
  }
  if (g.showXLabel) out += title(L + PW / 2, H - 3, axis(cols[g.xCol ?? 0]))
  if (g.showYLabel) out += title(10, T + PH / 2, axis(cols[g.yCol ?? 1]), ` transform="rotate(-90, 10, ${T + PH / 2})"`)
  return `<div class="pr-data-graph">${dataHeading(b)}<svg width="${W}" height="${H}" class="pr-graph-svg" role="img" aria-label="${esc(b.heading || 'Graph')}">${out}</svg></div>`
}

function data(b: Row, blocks: Row[]): string {
  const linked = b.graph?.linkedDataId && blocks.find(x => x.type === 'data' && x.id === b.graph.linkedDataId)
  const d = linked ? { ...b, columns: linked.columns, rows: linked.rows } : b
  return b.display === 'graph' || b.display === 'bar' ? graph(d) : table(d)
}

// ── Blocks ───────────────────────────────────────────────────────────────────

const NUMBERED = new Set(['question', 'multiple_choice', 'match_them_up', 'cloze', 'labelled_diagram', 'order_steps'])
const dataIds = (b: Row): string[] => b.attachedDataIds?.length ? b.attachedDataIds : b.attachedDataId ? [b.attachedDataId] : []

/** What the page says about the sheet: how many questions, and whether it has answers to offer. */
export function sheetFacts(blocks: Row[]) {
  const answered = (b: Row) => plain(b.markScheme) !== '' || String(b.numericalAnswer ?? '').trim() !== ''
  return {
    questions: blocks.filter(b => NUMBERED.has(b.type)).length,
    workedExamples: blocks.filter(b => b.type === 'worked_example').length,
    hasMarkScheme: blocks.some(b => answered(b) || (b.parts ?? []).some(answered)),
    usesOak: blocks.some(b => b.type === 'figure' && !b.diagram && String(b.imageUrl ?? '').includes('thenational.academy')),
  }
}

function header(b: Row, blocks: Row[]): string {
  const total = b.showTotalMarks ? blocks.reduce((sum, x) => sum + blockMarks(x), 0) : 0
  const tier = b.tier && b.tier !== 'both' ? `<span class="pr-badge pr-badge--tier">${b.tier === 'higher' ? 'Higher Tier' : 'Foundation Tier'}</span>` : ''
  const field = (name: string, short: boolean) => `<span class="pr-field-line">${name}: <span class="pr-underline${short ? ' pr-underline--short' : ''}"></span></span>`
  const fields = (b.showName ? field('Name', false) : '') + (b.showDate ? field('Date', true) : '') + (b.showClass ? field('Class', true) : '')
  return `<div class="pr-header"><div class="pr-header-top-row"><div class="pr-header-badges"><span class="pr-badge pr-badge--board">${esc(b.examBoard)}</span>${tier}</div>${total ? `<span class="pr-total-marks">${total} marks</span>` : ''}</div>
<h2 class="pr-title">${esc(b.title || 'Worksheet')}</h2>${b.topic ? `<p class="pr-topic">${esc(b.topic)}</p>` : ''}${fields ? `<div class="pr-student-fields">${fields}</div>` : ''}<div class="pr-header-rule"></div></div>`
}

const labelWords = (b: Row): string[] => (b.labels ?? []).map((l: Row) => plain(l.text)).filter(Boolean)

function blockMarks(b: Row): number {
  switch (b.type) {
    case 'question': return b.parts?.length ? b.parts.reduce((n: number, p: Row) => n + (p.marks ?? 0), 0) : b.marks ?? 0
    case 'multiple_choice': return b.marks ?? 0
    case 'match_them_up': return b.items?.length ?? 0
    case 'cloze': return extractClozeWords(b.text ?? '').length
    case 'labelled_diagram': return labelWords(b).length
    case 'order_steps': return b.steps?.length ?? 0
    default: return 0
  }
}

/** The sheet's blocks in order, as the children of one A4 page. Answer lines are always hidden. */
export function sheetHtml(blocks: Row[], pictureUrl: PictureUrl): string {
  const attached = new Set<string>()
  for (const b of blocks) for (const x of [b, ...(b.parts ?? [])]) {
    if (x.attachedFigureId) attached.add(x.attachedFigureId)
    dataIds(x).forEach(id => attached.add(id))
  }
  const inline = (html: string) => `<div class="pr-inline-data">${html}</div>`
  const extras = (b: Row) => {
    const fig = blocks.find(x => x.type === 'figure' && x.id === b.attachedFigureId)
    return dataIds(b).map(id => blocks.find(x => x.type === 'data' && x.id === id)).map(d => d ? inline(data(d, blocks)) : '').join('') + (fig ? inline(figure(fig, pictureUrl)) : '')
  }

  let n = 0
  const stem = (html: string, fallback: string, m: number, activity = false) =>
    `<div class="pr-question-stem"${activity ? ' style="margin-bottom:8px"' : ''}><span class="pr-q-num">${++n}.</span><span class="pr-q-text">${html ? span(html) : esc(fallback)}</span>${marks(m)}</div>`
  const bank = (words: string[], id: string) => `<div class="pr-word-bank">${seededShuffle(words, id).map(w => `<span class="pr-word-bank-word">${esc(w)}</span>`).join('')}</div>`

  return blocks.filter(b => !attached.has(b.id)).map(b => {
    switch (b.type) {
      case 'header': return header(b, blocks)
      case 'instructions':
        return b.items?.length ? `<div class="pr-instructions"><ul class="pr-instructions-list">${b.items.map((i: string) => `<li>${span(i)}</li>`).join('')}</ul></div>` : ''
      case 'information':
        return `<div class="pr-information${b.heading ? ' pr-information--headed' : ''}">${b.heading ? `<div class="pr-information-heading">${span(b.heading)}</div>` : ''}${extras(b)}<div class="pr-information-content">${span(b.content)}</div></div>`
      case 'worked_example':
        return `<div class="pr-worked-example"><div class="pr-worked-title">${b.title ? span(b.title) : 'Worked example'}</div>${extras(b)}<div class="pr-worked-steps">${(b.steps ?? []).map((s: string) => `<div class="pr-worked-step">${span(s)}</div>`).join('')}</div></div>`
      case 'figure': return figure(b, pictureUrl)
      case 'data': return data(b, blocks)
      case 'spacer': return `<div style="height:${({ small: 16, medium: 32, large: 56 } as Record<string, number>)[b.size] ?? 16}px"></div>`
      case 'question': {
        const parts = (b.parts ?? []).map((p: Row) => `<div class="pr-part" data-part-id="${esc(p.id)}"><div class="pr-part-stem"><span class="pr-part-label">(${esc(p.label)})</span><span class="pr-q-text">${span(p.stem)}</span>${marks(p.marks)}</div>${extras(p)}</div>`).join('')
        return `<div class="pr-question">${stem(b.stem, '', parts ? 0 : b.marks)}${extras(b)}${parts ? `<div class="pr-parts">${parts}</div>` : ''}</div>`
      }
      case 'multiple_choice':
        return `<div class="pr-question">${stem(b.stem, '', b.marks)}${extras(b)}<div class="pr-mc-options">${(b.options ?? []).map((o: string, i: number) => `<div class="pr-mc-option"><span class="pr-mc-label">${'ABCDEF'[i] ?? i + 1}</span>${span(o)}</div>`).join('')}</div></div>`
      case 'match_them_up': {
        const items: Row[] = b.items ?? []
        const cells = (side: string, texts: string[]) => `<div class="pr-match-col">${texts.map(t => `<div class="pr-match-cell pr-match-cell--${side}">${span(t)}</div>`).join('')}</div>`
        return `<div class="pr-match">${stem(b.heading, 'Match each term to its definition.', blockMarks(b), true)}${extras(b)}<div class="pr-match-table">${cells('left', items.map(i => i.left))}<div class="pr-match-gap"></div>${cells('right', seededShuffle(items.map(i => i.right), b.id))}</div></div>`
      }
      case 'cloze': {
        const words = extractClozeWords(b.text ?? '')
        const body = clozeToDisplayParts(b.text ?? '').map(p => p.type === 'blank'
          ? `<span class="pr-cloze-blank" style="width:${Math.max(p.value.length * 0.55 + 2, 4)}em"></span>`
          : `<span>${esc(p.value).replace(/\n/g, '<br>')}</span>`).join('')
        return `<div class="pr-cloze">${stem(b.heading, 'Fill in the blanks.', words.length, true)}${extras(b)}${b.showWordBank && words.length ? bank(words, b.id) : ''}<p class="pr-cloze-text">${body}</p></div>`
      }
      case 'order_steps':
        return `<div class="pr-order-steps">${stem(b.heading, 'Number these steps in the correct order.', blockMarks(b), true)}${extras(b)}<div class="pr-steps-list">${seededShuffle<string>(b.steps ?? [], b.id).map(s => `<div class="pr-step-row"><span class="pr-step-box"></span>${span(s)}</div>`).join('')}</div></div>`
      case 'labelled_diagram': {
        const words = labelWords(b)
        const svg = b.svg ? svgImage(renderLabelledDiagram(b.svg, b.labels ?? [], 'question').svg, b.caption || 'Diagram to label', LABELLED_HEIGHTS[b.size] ?? 300) : ''
        return `<div class="pr-labelled">${stem(b.heading, 'Label the diagram.', words.length, true)}${b.showLabelBank && words.length ? bank(words, b.id) : ''}<div class="pr-figure pr-labelled-figure">${svg}${b.caption ? `<span class="pr-figure-label">${esc(b.caption)}</span>` : ''}</div></div>`
      }
      default: return ''   // the numerical answers box
    }
  }).join('\n')
}
