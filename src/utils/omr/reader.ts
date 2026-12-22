// Reads a printed bubble sheet from a camera frame, entirely on the device.
//
// 1. The QR code says which quiz and version this is and roughly where the sheet lies.
// 2. That rough position is used to find the four black corner squares, nearest first.
// 3. The corners give an exact perspective mapping from sheet mm to image pixels.
// 4. Each bubble's darkness is measured against the paper right next to it, so
//    shadows and uneven lighting cancel out.
import jsQR from 'jsqr'
import {
  BUBBLE_R, LETTERS, MARKER_SIZE, PITCH, SHEET_FORMAT, SHEET_W,
  bubbleCentre, markerCentres, parseSheetUrl, qrCorners, sheetHeight,
  type Pt, type SheetCode,
} from './layout'

/** 3×3 matrix (row-major, last entry 1) mapping sheet mm to image pixels. */
export type Homography = number[]

export interface ReadAnswer {
  /** '' when blank, one letter, or several (e.g. 'AC') when more than one is filled. */
  value: string
  /** True when a teacher should look: blank, more than one bubble, or a faint mark. */
  check: boolean
}

export interface SheetRead { code: SheetCode; answers: ReadAnswer[]; h: Homography }

export type FrameResult =
  | { kind: 'none' }                              // no quiz QR code in view
  | { kind: 'old-format'; code: SheetCode }       // printed before live marking existed
  | { kind: 'partial'; code: SheetCode; hint: 'closer' | 'corners' }
  | { kind: 'read'; read: SheetRead }

export interface Gray { data: Uint8Array; width: number; height: number }
export interface Box { x: number; y: number; w: number; h: number }

const FILLED = 0.36   // share of full black at which a bubble counts as filled
const FAINT = 0.14    // below this it is just paper, rubbings-out or noise
const MIN_PX_PER_MM = 2.4

export function toGray(img: { data: Uint8ClampedArray; width: number; height: number }): Gray {
  const out = new Uint8Array(img.width * img.height)
  for (let i = 0, p = 0; i < out.length; i++, p += 4) {
    out[i] = (img.data[p] * 77 + img.data[p + 1] * 150 + img.data[p + 2] * 29) >> 8
  }
  return { data: out, width: img.width, height: img.height }
}

export function project(h: Homography, p: Pt): Pt {
  const w = h[6] * p.x + h[7] * p.y + h[8]
  return { x: (h[0] * p.x + h[1] * p.y + h[2]) / w, y: (h[3] * p.x + h[4] * p.y + h[5]) / w }
}

/** Least-squares homography from 4 or more point pairs. */
export function fitHomography(from: Pt[], to: Pt[]): Homography | null {
  const S = 1 / 100, T = 1 / 1000   // keep the numbers near 1 so the solve is stable
  const a = Array.from({ length: 8 }, () => new Array<number>(9).fill(0))
  const add = (row: number[], rhs: number) => {
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 8; j++) a[i][j] += row[i] * row[j]
      a[i][8] += row[i] * rhs
    }
  }
  from.forEach((f, i) => {
    const x = f.x * S, y = f.y * S, u = to[i].x * T, v = to[i].y * T
    add([x, y, 1, 0, 0, 0, -u * x, -u * y], u)
    add([0, 0, 0, x, y, 1, -v * x, -v * y], v)
  })
  for (let c = 0; c < 8; c++) {
    let best = c
    for (let r = c + 1; r < 8; r++) if (Math.abs(a[r][c]) > Math.abs(a[best][c])) best = r
    if (Math.abs(a[best][c]) < 1e-12) return null
    ;[a[c], a[best]] = [a[best], a[c]]
    for (let r = 0; r < 8; r++) {
      if (r === c) continue
      const k = a[r][c] / a[c][c]
      for (let j = c; j < 9; j++) a[r][j] -= k * a[c][j]
    }
  }
  const s = a.map((row, i) => row[8] / row[i])
  return [s[0] * S / T, s[1] * S / T, s[2] / T, s[3] * S / T, s[4] * S / T, s[5] / T, s[6] * S, s[7] * S, 1]
}

function pxPerMm(h: Homography, at: Pt): number {
  const c = project(h, at), dx = project(h, { x: at.x + 1, y: at.y }), dy = project(h, { x: at.x, y: at.y + 1 })
  return Math.sqrt(Math.abs((dx.x - c.x) * (dy.y - c.y) - (dx.y - c.y) * (dy.x - c.x)))
}

/** Finds the solid black square nearest to where it is expected. */
function findMarker(g: Gray, expected: Pt, scale: number, searchMm: number): { centre: Pt; black: number } | null {
  const half = Math.round((searchMm + MARKER_SIZE) * scale)
  const x0 = Math.max(0, Math.round(expected.x) - half), x1 = Math.min(g.width - 1, Math.round(expected.x) + half)
  const y0 = Math.max(0, Math.round(expected.y) - half), y1 = Math.min(g.height - 1, Math.round(expected.y) + half)
  const w = x1 - x0 + 1, hh = y1 - y0 + 1
  if (w < 8 || hh < 8) return null

  const hist = new Array<number>(256).fill(0)
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) hist[g.data[y * g.width + x]]++
  const pct = (p: number) => {
    let n = 0
    for (let v = 0; v < 256; v++) { n += hist[v]; if (n >= p * w * hh) return v }
    return 255
  }
  const lo = pct(0.005), hi = pct(0.8)
  if (hi - lo < 40) return null
  const cut = lo + (hi - lo) * 0.45

  const area = (MARKER_SIZE * scale) ** 2
  const seen = new Uint8Array(w * hh)
  const stack: number[] = []
  let best: { centre: Pt; black: number } | null = null
  let bestDist = Infinity
  for (let start = 0; start < seen.length; start++) {
    if (seen[start]) continue
    seen[start] = 1
    if (g.data[(y0 + Math.floor(start / w)) * g.width + x0 + (start % w)] > cut) continue
    let n = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0, sum = 0
    stack.push(start)
    while (stack.length) {
      const i = stack.pop()!
      const x = i % w, y = (i - x) / w, v = g.data[(y0 + y) * g.width + x0 + x]
      n++; sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y; sum += v
      const visit = (j: number, vx: number, vy: number) => {
        if (seen[j]) return
        seen[j] = 1
        if (g.data[(y0 + vy) * g.width + x0 + vx] <= cut) stack.push(j)
      }
      if (x > 0) visit(i - 1, x - 1, y)
      if (x < w - 1) visit(i + 1, x + 1, y)
      if (y > 0) visit(i - w, x, y - 1)
      if (y < hh - 1) visit(i + w, x, y + 1)
    }
    if (n < area * 0.5 || n > area * 1.7) continue
    // A solid square has variance area/12 along both axes, whichever way it is turned
    const mx = sx / n, my = sy / n
    const vx = sxx / n - mx * mx, vy = syy / n - my * my, cxy = sxy / n - mx * my
    const spread = Math.sqrt(((vx - vy) / 2) ** 2 + cxy * cxy)
    const big = (vx + vy) / 2 + spread, small = (vx + vy) / 2 - spread
    if (small <= 0 || big / small > 4.5) continue
    const solidity = n / (12 * Math.sqrt(big * small))
    if (solidity < 0.85) continue
    const cx = x0 + mx, cy = y0 + my
    const dist = Math.hypot(cx - expected.x, cy - expected.y)
    if (dist < bestDist && dist < searchMm * scale) {
      bestDist = dist
      best = { centre: { x: cx, y: cy }, black: sum / n }
    }
  }
  return best
}

function pixel(g: Gray, p: Pt): number {
  const x = Math.min(g.width - 2, Math.max(0, p.x)), y = Math.min(g.height - 2, Math.max(0, p.y))
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, i = yi * g.width + xi
  return (g.data[i] * (1 - fx) + g.data[i + 1] * fx) * (1 - fy)
    + (g.data[i + g.width] * (1 - fx) + g.data[i + g.width + 1] * fx) * fy
}

const median = (v: number[]) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)]

const DISC: Pt[] = []
for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) {
  if (x * x + y * y <= 17) DISC.push({ x: x / 4 * 0.62 * BUBBLE_R, y: y / 4 * 0.62 * BUBBLE_R })
}
const RING: Pt[] = Array.from({ length: 16 }, (_, i) => ({ x: Math.cos(i * Math.PI / 8), y: Math.sin(i * Math.PI / 8) }))
const HALF = PITCH / 2
const PAPER: Pt[] = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]].map(([x, y]) => ({ x: x * HALF, y: y * HALF }))

export function classify(darkness: number[]): ReadAnswer {
  const max = Math.max(...darkness)
  if (max < FAINT) return { value: '', check: true }
  // A second mark counts when it is dark in its own right, or nearly as dark as the first
  const chosen = darkness
    .map((d, i) => ({ d, letter: LETTERS[i] }))
    .filter(o => o.d >= FAINT && (o.d >= FILLED || o.d >= max * 0.6))
  return { value: chosen.map(o => o.letter).join(''), check: chosen.length > 1 || max < FILLED }
}

/** Reads the answers once the QR code has been located in the frame. */
export function readAnswers(g: Gray, qrInImage: Pt[], questionCount: number): { answers: ReadAnswer[]; h: Homography } | 'closer' | 'corners' {
  const qr = qrCorners()
  let h = fitHomography(qr, qrInImage)
  if (!h) return 'corners'
  if (pxPerMm(h, { x: 139, y: 28 }) < MIN_PX_PER_MM) return 'closer'

  const centres = markerCentres(questionCount)
  const found: { centre: Pt; black: number }[] = new Array(4)
  const from = [...qr], to = [...qrInImage]
  // Nearest to the QR code first; each one found sharpens the guess for the next
  for (const i of [1, 2, 0, 3]) {
    const expected = project(h, centres[i])
    const marker = findMarker(g, expected, pxPerMm(h, centres[i]), i === 1 ? 5 : 14)
    if (!marker) return 'corners'
    found[i] = marker
    from.push(centres[i]); to.push(marker.centre)
    const next = fitHomography(from, to)
    if (!next) return 'corners'
    h = next
  }
  h = fitHomography(centres, found.map(f => f.centre))
  if (!h) return 'corners'
  // The QR code must land where the corners say it should, or a corner was misidentified
  const scale = pxPerMm(h, { x: SHEET_W / 2, y: sheetHeight(questionCount) / 2 })
  for (let i = 0; i < 4; i++) {
    const p = project(h, qr[i])
    if (Math.hypot(p.x - qrInImage[i].x, p.y - qrInImage[i].y) > 3.5 * scale) return 'corners'
  }

  const black = median(found.map(f => f.black))
  const answers: ReadAnswer[] = []
  let ringTotal = 0
  for (let q = 0; q < questionCount; q++) {
    const darkness: number[] = []
    for (let o = 0; o < LETTERS.length; o++) {
      const c = bubbleCentre(q, o)
      const at = (d: Pt) => pixel(g, project(h!, { x: c.x + d.x, y: c.y + d.y }))
      const paper = median(PAPER.map(at))
      const range = Math.max(30, paper - black)
      let sum = 0
      for (const d of DISC) sum += at(d)
      darkness.push((paper - sum / DISC.length) / range)
      let ring = 0
      for (const r of RING) {
        ring += Math.max(...[0.94, 1, 1.06].map(k => paper - at({ x: r.x * BUBBLE_R * k, y: r.y * BUBBLE_R * k })))
      }
      ringTotal += ring / RING.length / range
    }
    answers.push(classify(darkness))
  }
  // The printed circles should be under the points being sampled. If not, the sheet
  // is bent, covered or blurred, so wait for a better frame rather than guess.
  if (ringTotal / (questionCount * LETTERS.length) < 0.12) return 'corners'
  return { answers, h }
}

function crop(img: ImageData, box: Box): ImageData {
  const out = new Uint8ClampedArray(box.w * box.h * 4)
  for (let y = 0; y < box.h; y++) {
    const s = ((box.y + y) * img.width + box.x) * 4
    out.set(img.data.subarray(s, s + box.w * 4), y * box.w * 4)
  }
  return { data: out, width: box.w, height: box.h, colorSpace: 'srgb' } as ImageData
}

/**
 * Reads one camera frame. `questionCountFor` returns null while a quiz is still loading.
 * Pass the previous result's `qrBox` as `near` to search a small area first, which is far quicker.
 */
export function readFrame(
  img: ImageData,
  questionCountFor: (code: SheetCode) => number | null,
  near?: Box | null,
): { result: FrameResult; qrBox: Box | null } {
  let qr = null
  let offset = { x: 0, y: 0 }
  if (near) {
    qr = jsQR(crop(img, near).data, near.w, near.h, { inversionAttempts: 'dontInvert' })
    offset = near
  }
  if (!qr) {
    offset = { x: 0, y: 0 }
    qr = jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' })
  }
  const code = qr ? parseSheetUrl(qr.data) : null
  if (!qr || !code) return { result: { kind: 'none' }, qrBox: null }

  const l = qr.location
  const corners = [l.topLeftCorner, l.topRightCorner, l.bottomRightCorner, l.bottomLeftCorner]
    .map(p => ({ x: p.x + offset.x, y: p.y + offset.y }))
  const xs = corners.map(p => p.x), ys = corners.map(p => p.y)
  const pad = Math.max(...xs) - Math.min(...xs)
  const bx = Math.max(0, Math.floor(Math.min(...xs) - pad * 0.6)), by = Math.max(0, Math.floor(Math.min(...ys) - pad * 0.6))
  const qrBox = {
    x: bx, y: by,
    w: Math.min(img.width, Math.ceil(Math.max(...xs) + pad * 0.6)) - bx,
    h: Math.min(img.height, Math.ceil(Math.max(...ys) + pad * 0.6)) - by,
  }

  if (code.format !== SHEET_FORMAT || !code.versionNumber) return { result: { kind: 'old-format', code }, qrBox }
  const count = questionCountFor(code)
  if (!count) return { result: { kind: 'none' }, qrBox }
  const out = readAnswers(toGray(img), corners, count)
  if (typeof out === 'string') return { result: { kind: 'partial', code, hint: out }, qrBox }
  return { result: { kind: 'read', read: { code, ...out } }, qrBox }
}
