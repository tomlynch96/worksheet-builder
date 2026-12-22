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

const marks = (n: number) => n > 0 ? ` <span class="marks">[${n} mark${n === 1 ? '' : 's'}]</span>` : ''

// ── Figures and data ─────────────────────────────────────────────────────────

// As an image, so nothing inside the SVG can run
const svgImage = (svg: string, alt: string) =>
  `<img loading="lazy" alt="${alt}" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg).replace(/'/g, '%27')}">`

function figure(b: Row): string {
  const caption = b.caption ? `<figcaption>${esc(b.caption)}</figcaption>` : ''
  const alt = esc(b.caption || 'Diagram')
  if (b.diagram?.template) {
    const svg = String(b.diagram.template).replace(/\{\{\s*([\w-]+)\s*\}\}/g, (whole, key) => {
      const v = (b.diagram.variables ?? []).find((x: Row) => x.key === key)
      if (!v) return whole
      const unit = String(v.unit ?? '').trim()
      return esc(unit ? `${v.value}${unit.startsWith('°') ? '' : ' '}${unit}` : v.value)
    })
    return `<figure>${svgImage(svg, alt)}${caption}</figure>`
  }
  if (typeof b.imageUrl === 'string' && b.imageUrl.startsWith('https://')) {
    return `<figure><img loading="lazy" alt="${alt}" src="${esc(b.imageUrl)}">${caption}</figure>`
  }
  // Uploaded pictures stay off the open web: we can't tell who owns them.
  return `<figure class="missing"><p>Picture on the printed sheet</p>${caption}</figure>`
}

const axis = (c: Row | undefined) => c ? `${c.label ?? ''}${c.unit ? ` (${c.unit})` : ''}` : ''

function table(b: Row): string {
  const hidden = new Set<string>(b.hiddenCells ?? [])
  const head = (b.columns ?? []).map((c: Row) => `<th>${esc(axis(c))}</th>`).join('')
  const rows = (b.rows ?? []).map((r: string[], i: number) => `<tr>${r.map((c, j) => `<td>${hidden.has(`${i},${j}`) ? '' : esc(c)}</td>`).join('')}</tr>`).join('')
  return `<div class="scroll"><table><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>`
}

const W = 440, H = 300, L = 48, T = 16, PW = W - L - 16, PH = H - T - 44

function graph(b: Row): string {
  const g = b.graph ?? {}
  const rows = b.rows ?? [], cols = b.columns ?? [], omit = g.omitRows ?? []
  const label = (x: number, y: number, s: unknown, extra = 'text-anchor="middle"') => `<text x="${x}" y="${y}" font-size="10" ${extra}>${esc(s)}</text>`
  const line = (x1: number, y1: number, x2: number, y2: number, stroke: string) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}"/>`
  let out = ''
  if (b.display === 'bar') {
    const { categories, yTicks, yMax } = computeBarLayout(rows, g.xCol ?? 0, g.yCol ?? 1, omit)
    const y = (v: number) => T + PH - (v / (yMax || 1)) * PH
    const gap = PW / (categories.length || 1)
    for (const t of yTicks) out += line(L, y(t.value), L + PW, y(t.value), '#d1d5db') + (g.showYScale ? label(L - 4, y(t.value) + 3, t.label, 'text-anchor="end"') : '')
    categories.forEach((c, i) => {
      const cx = L + gap * (i + 0.5), w = Math.min(40, gap * 0.6)
      if (c.visible && c.value > 0) out += `<rect x="${cx - w / 2}" y="${y(c.value)}" width="${w}" height="${T + PH - y(c.value)}" fill="#3b82f6"/>`
      if (g.showXScale) out += label(cx, T + PH + 14, c.label)
    })
  } else {
    const layout = computeGraphLayout(rows, g.xCol ?? 0, g.yCol ?? 1, omit)
    const at = (x: number, y: number) => { const p = toSvgCoords({ x, y }, layout, PW, PH); return { x: p.cx + L, y: p.cy + T } }
    for (const t of layout.xTicks) { const { x } = at(t.value, layout.yMin); out += line(x, T, x, T + PH, '#d1d5db') + (g.showXScale ? label(x, T + PH + 14, t.label) : '') }
    for (const t of layout.yTicks) { const { y } = at(layout.xMin, t.value); out += line(L, y, L + PW, y, '#d1d5db') + (g.showYScale ? label(L - 4, y + 3, t.label, 'text-anchor="end"') : '') }
    if (g.showFitLine !== false && g.fitType === 'linear' && layout.bestFitLine) {
      const f = layout.bestFitLine, p = at(f.x1, f.y1), q = at(f.x2, f.y2)
      out += line(p.x, p.y, q.x, q.y, '#dc2626')
    }
    if (g.showFitLine !== false && g.fitType === 'curve') out += `<path d="${catmullRomPath(layout.points, layout, PW, PH, L, T)}" fill="none" stroke="#dc2626"/>`
    for (const pt of layout.points) { const p = at(pt.x, pt.y); out += line(p.x - 4, p.y - 4, p.x + 4, p.y + 4, '#1e3a5f') + line(p.x + 4, p.y - 4, p.x - 4, p.y + 4, '#1e3a5f') }
  }
  out += line(L, T, L, T + PH, '#374151') + line(L, T + PH, L + PW, T + PH, '#374151')
  if (g.showXLabel) out += label(L + PW / 2, H - 4, axis(cols[g.xCol ?? 0]))
  if (g.showYLabel) out += label(10, T + PH / 2, axis(cols[g.yCol ?? 1]), `text-anchor="middle" transform="rotate(-90,10,${T + PH / 2})"`)
  return `<svg class="graph" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(b.heading || 'Graph')}">${out}</svg>`
}

function data(b: Row, blocks: Row[]): string {
  const linked = b.graph?.linkedDataId && blocks.find(x => x.type === 'data' && x.id === b.graph.linkedDataId)
  const d = linked ? { ...b, columns: linked.columns, rows: linked.rows } : b
  return `<div class="data">${b.heading ? `<p><strong>${esc(plain(b.heading))}</strong></p>` : ''}${b.display === 'graph' || b.display === 'bar' ? graph(d) : table(d)}</div>`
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

export function sheetHtml(blocks: Row[]): string {
  const attached = new Set<string>()
  for (const b of blocks) for (const x of [b, ...(b.parts ?? [])]) {
    if (x.attachedFigureId) attached.add(x.attachedFigureId)
    dataIds(x).forEach(id => attached.add(id))
  }
  const extras = (b: Row) => {
    const fig = blocks.find(x => x.type === 'figure' && x.id === b.attachedFigureId)
    return dataIds(b).map(id => blocks.find(x => x.type === 'data' && x.id === id)).map(d => d ? data(d, blocks) : '').join('') + (fig ? figure(fig) : '')
  }

  let n = 0
  const question = (stem: string, fallback: string, m: number, body: string) =>
    `<section class="q"><div class="stem"><span class="num">${++n}.</span><div>${stem ? rich(stem) : esc(fallback)}${marks(m)}</div></div>${body}</section>`
  const bank = (words: string[], id: string) => `<p class="bank">${seededShuffle(words, id).map(w => `<span>${esc(w)}</span>`).join(' ')}</p>`

  return blocks.filter(b => !attached.has(b.id)).map(b => {
    switch (b.type) {
      case 'information':
        return `<section class="info">${b.heading ? `<h2>${rich(b.heading)}</h2>` : ''}${extras(b)}<div>${rich(b.content)}</div></section>`
      case 'worked_example':
        return `<section class="info"><h2>${b.title ? rich(b.title) : 'Worked example'}</h2>${extras(b)}<ol>${(b.steps ?? []).map((s: string) => `<li>${rich(s)}</li>`).join('')}</ol></section>`
      case 'figure': return figure(b)
      case 'data': return data(b, blocks)
      case 'question': {
        const parts = (b.parts ?? []).map((p: Row) => `<li><div>(${esc(p.label)}) ${rich(p.stem)}${marks(p.marks)}</div>${extras(p)}</li>`).join('')
        return question(b.stem, '', parts ? 0 : b.marks, extras(b) + (parts ? `<ul class="parts">${parts}</ul>` : ''))
      }
      case 'multiple_choice':
        return question(b.stem, '', b.marks, `${extras(b)}<ol class="options" type="A">${(b.options ?? []).map((o: string) => `<li>${rich(o)}</li>`).join('')}</ol>`)
      case 'match_them_up': {
        const items: Row[] = b.items ?? []
        const right = seededShuffle(items.map(i => i.right), b.id)
        return question(b.heading, 'Match each term to its definition.', items.length,
          `${extras(b)}<table class="match"><tbody>${items.map((it, i) => `<tr><td>${rich(it.left)}</td><td>${rich(right[i])}</td></tr>`).join('')}</tbody></table>`)
      }
      case 'cloze': {
        const words = extractClozeWords(b.text ?? '')
        const body = clozeToDisplayParts(b.text ?? '').map(p => p.type === 'blank' ? '<span class="blank">________</span>' : esc(p.value).replace(/\n/g, '<br>')).join('')
        return question(b.heading, 'Fill in the blanks.', words.length, `${extras(b)}${b.showWordBank && words.length ? bank(words, b.id) : ''}<p>${body}</p>`)
      }
      case 'order_steps':
        return question(b.heading, 'Number these steps in the correct order.', (b.steps ?? []).length,
          `${extras(b)}<ul class="order">${seededShuffle(b.steps ?? [], b.id).map(s => `<li>${rich(s)}</li>`).join('')}</ul>`)
      case 'labelled_diagram': {
        const words = (b.labels ?? []).map((l: Row) => plain(l.text)).filter(Boolean)
        return question(b.heading, 'Label the diagram.', words.length, (b.showLabelBank ? bank(words, b.id) : '')
          + (b.svg ? `<figure>${svgImage(renderLabelledDiagram(b.svg, b.labels ?? [], 'question').svg, esc(b.caption || 'Diagram to label'))}</figure>` : ''))
      }
      default: return ''   // header, instructions, spacer and the numerical answers box
    }
  }).join('\n')
}
