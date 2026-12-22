import type { DiagramLabel, LabelledDiagramBlock } from '../types/worksheet.js'

export interface ViewBox { x: number; y: number; width: number; height: number }

export interface LabelledRender {
  svg: string
  viewBox: ViewBox   // after growing to fit any label box that pokes outside the drawing
}

function escapeXml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

// Label text is plain text, but the editor's rich-text habits can leave tags behind.
export function plainLabel(text: string): string {
  return text.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()
}

function openTag(svg: string): { tag: string; start: number; end: number } | null {
  const start = svg.search(/<svg[\s>]/i)
  if (start < 0) return null
  const end = svg.indexOf('>', start)
  if (end < 0) return null
  return { tag: svg.slice(start, end + 1), start, end }
}

function attr(tag: string, name: string): string | undefined {
  const m = new RegExp(`\\s${name}\\s*=\\s*["']([^"']*)["']`, 'i').exec(tag)
  return m?.[1]
}

export function readViewBox(svg: string): ViewBox {
  const tag = openTag(svg)?.tag ?? ''
  const vb = attr(tag, 'viewBox')?.split(/[\s,]+/).map(Number)
  if (vb && vb.length === 4 && vb.every(Number.isFinite) && vb[2] > 0 && vb[3] > 0) {
    return { x: vb[0], y: vb[1], width: vb[2], height: vb[3] }
  }
  const w = parseFloat(attr(tag, 'width') ?? '')
  const h = parseFloat(attr(tag, 'height') ?? '')
  return { x: 0, y: 0, width: w > 0 ? w : 600, height: h > 0 ? h : 400 }
}

// Label size in viewBox units, matched to the guide's 20–22 px labels on a
// 600–700 px wide drawing, so labels print at the same size as other figures.
export function labelFontSize(vb: ViewBox): number {
  return Math.min(32, Math.max(12, Math.round(vb.width * 0.031)))
}

interface Box { x: number; y: number; w: number; h: number; cx: number; cy: number }

// Every box is the width of the longest label, so a box's size never gives the answer away.
function layoutBoxes(labels: DiagramLabel[], fs: number): Box[] {
  const longest = Math.max(4, ...labels.map(l => plainLabel(l.text).length))
  const w = Math.round(longest * fs * 0.66 + fs * 1.4)
  const h = Math.round(fs * 2)
  return labels.map(l => {
    const left = l.anchor === 'start' ? l.x : l.anchor === 'end' ? l.x - w : l.x - w / 2
    const top = l.y - h / 2
    return { x: left, y: top, w, h, cx: left + w / 2, cy: l.y }
  })
}

// The diagram with a box at every label position: empty for pupils ("question"),
// filled in for the mark scheme and the editor ("answer").
export function renderLabelledDiagram(
  svg: string,
  labels: DiagramLabel[],
  mode: 'question' | 'answer',
): LabelledRender {
  const vb = readViewBox(svg)
  const tag = openTag(svg)
  if (!tag) return { svg, viewBox: vb }
  const fs = labelFontSize(vb)
  const shown = labels.filter(l => Number.isFinite(l.x) && Number.isFinite(l.y))
  const boxes = layoutBoxes(shown, fs)

  const parts = boxes.map((b, i) => {
    const rect = `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="${Math.round(fs * 0.15)}" fill="#fff" stroke="#000" stroke-width="1.5"/>`
    if (mode === 'question') return rect
    const text = escapeXml(plainLabel(shown[i].text))
    return `${rect}<text x="${b.cx}" y="${b.cy}" font-family="Arial, Helvetica, sans-serif" font-size="${fs}" text-anchor="middle" dominant-baseline="central" fill="#000">${text}</text>`
  })

  // Grow the viewBox so a box near the edge isn't clipped.
  const pad = 4
  const minX = Math.min(vb.x, ...boxes.map(b => b.x - pad))
  const minY = Math.min(vb.y, ...boxes.map(b => b.y - pad))
  const maxX = Math.max(vb.x + vb.width, ...boxes.map(b => b.x + b.w + pad))
  const maxY = Math.max(vb.y + vb.height, ...boxes.map(b => b.y + b.h + pad))
  const out: ViewBox = { x: minX, y: minY, width: maxX - minX, height: maxY - minY }

  let open = tag.tag
    .replace(/\s(viewBox|width|height)\s*=\s*["'][^"']*["']/gi, '')
    .replace(/^<svg/i, `<svg viewBox="${out.x} ${out.y} ${out.width} ${out.height}" width="${out.width}" height="${out.height}"`)
  if (!/\sxmlns\s*=/.test(open)) open = open.replace(/^<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"')

  const body = svg.slice(tag.end + 1)
  const close = body.toLowerCase().lastIndexOf('</svg>')
  const inner = close >= 0 ? body.slice(0, close) : body
  const result = `${svg.slice(0, tag.start)}${open}${inner}<g data-labels="${mode}">${parts.join('')}</g></svg>`
  return { svg: result, viewBox: out }
}

export function labelledDiagramMarks(block: Pick<LabelledDiagramBlock, 'labels'>): number {
  return block.labels.filter(l => plainLabel(l.text)).length
}
