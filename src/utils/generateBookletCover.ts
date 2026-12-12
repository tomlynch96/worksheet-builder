import { sanitizeSvg } from './diagramSvg'

export interface BookletCover {
  /** Sanitised SVG markup for the cover artwork (no title or name line — the page adds those). */
  svg: string
  description: string
}

export interface BookletCoverRequest {
  title: string
  subtitle?: string
  courses: string[]
  topics: string[]
  worksheets: string[]
  style?: string
  /** Description of the previous design, so a regenerate comes out different. */
  previous?: string
}

/** Removes anything from the artwork that could reach outside the image. */
export function sanitizeCoverSvg(raw: string): string {
  const base = sanitizeSvg(raw)
  const doc = new DOMParser().parseFromString(base, 'image/svg+xml')
  const root = doc.documentElement
  root.querySelectorAll('style, image, a').forEach(el => el.remove())
  // Fit the panel to the box on the page rather than a fixed pixel size
  if (!root.getAttribute('viewBox')) {
    const w = parseFloat(root.getAttribute('width') ?? '') || 600
    const h = parseFloat(root.getAttribute('height') ?? '') || 640
    root.setAttribute('viewBox', `0 0 ${w} ${h}`)
  }
  root.setAttribute('width', '100%')
  root.setAttribute('height', '100%')
  root.setAttribute('preserveAspectRatio', 'xMidYMid meet')
  return new XMLSerializer().serializeToString(root)
}

/** The artwork as an image URL. Showing it through <img> keeps its styles and ids away from the page. */
export function coverDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

export async function generateBookletCover(params: BookletCoverRequest): Promise<BookletCover> {
  const res = await fetch('/api/generate-booklet-cover', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  })
  const json = await res.json().catch(() => ({})) as { result?: { svg?: string; description?: string }; error?: string }
  if (!res.ok || json.error || !json.result?.svg) throw new Error(json.error ?? `HTTP ${res.status}`)
  return {
    svg: sanitizeCoverSvg(json.result.svg),
    description: json.result.description ?? '',
  }
}
