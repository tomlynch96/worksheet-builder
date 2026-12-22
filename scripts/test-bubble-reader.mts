// Tests the camera marking against simulated photos of the real printed sheet:
//   npx tsx scripts/test-bubble-reader.mts [photos]
// Each photo is the actual BubbleSheet component, filled in at random, then tilted,
// shaded, blurred and given camera noise. A wrong reading that isn't flagged fails the run.
import * as React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
;(globalThis as { React?: unknown }).React = React
const { BubbleSheet } = await import('../src/components/mcQuiz/BubbleSheet.tsx')
const { computeVersions } = await import('../src/utils/mcQuizVersions.ts')
const { BUBBLE_R, SHEET_W, bubbleCentre, sheetHeight, QR, LETTERS } = await import('../src/utils/omr/layout.ts')
const { readFrame, fitHomography, project } = await import('../src/utils/omr/reader.ts')

const PHOTOS = Number(process.argv[2] ?? 160)
const PX = 8   // px per mm in the flat drawing
let seed = 12345
const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const between = (a: number, b: number) => a + rnd() * (b - a)

interface Flat { data: Float32Array; w: number; h: number }

function drawSheet(count: number, version: number, quizId: string): Flat {
  const questions = Array.from({ length: count }, (_, i) => ({ id: `q${i + 1}`, text: 't', options: ['a', 'b', 'c', 'd'] }))
  const v = computeVersions(questions, 8, quizId, 2)[version - 1]
  const svg = renderToStaticMarkup(React.createElement(BubbleSheet, { version: v, quizTitle: 'Test', quizId, origin: 'https://www.theworksheetproject.com' }))
  const w = SHEET_W * PX, h = sheetHeight(count) * PX
  const f: Flat = { data: new Float32Array(w * h).fill(255), w, h }
  const attr = (tag: string, name: string) => Number(tag.match(new RegExp(`\\s${name}="([^"]+)"`))?.[1] ?? NaN)
  for (const tag of svg.match(/<rect[^>]*fill="#000"[^>]*>/g) ?? []) {
    fill(f, attr(tag, 'x'), attr(tag, 'y'), attr(tag, 'width'), attr(tag, 'height'), 20)
  }
  for (const tag of svg.match(/<circle[^>]*>/g) ?? []) {
    disc(f, attr(tag, 'cx'), attr(tag, 'cy'), BUBBLE_R + 0.2, 30); disc(f, attr(tag, 'cx'), attr(tag, 'cy'), BUBBLE_R - 0.2, 255, 1, true)
  }
  const qr = svg.slice(svg.indexOf('<svg', 5))
  const modules = Number(qr.match(/viewBox="0 0 (\d+)/)![1]), m = QR.size / modules
  const dark = [...qr.matchAll(/<path[^>]*>/g)].map(p => p[0]).find(p => /fill="#000000"/.test(p))!
  for (const cell of dark.matchAll(/M ?(\d+) (\d+)/g)) fill(f, QR.x + Number(cell[1]) * m, QR.y + Number(cell[2]) * m, m, m, 20)
  return f
}
function fill(f: Flat, x: number, y: number, w: number, h: number, v: number) {
  for (let j = Math.round(y * PX); j < Math.round((y + h) * PX); j++) for (let i = Math.round(x * PX); i < Math.round((x + w) * PX); i++) f.data[j * f.w + i] = v
}
function disc(f: Flat, cx: number, cy: number, r: number, v: number, cover = 1, over = false) {
  for (let j = Math.floor((cy - r) * PX); j <= (cy + r) * PX; j++) for (let i = Math.floor((cx - r) * PX); i <= (cx + r) * PX; i++) {
    if (Math.hypot(i / PX - cx, j / PX - cy) <= r && (cover === 1 || rnd() < cover)) f.data[j * f.w + i] = over ? v : Math.min(f.data[j * f.w + i], v)
  }
}

/** Photographs the sheet: perspective, shadow gradient, blur, sensor noise. */
function photograph(f: Flat, hard: number) {
  const W = 720, H = 1280, mmH = f.h / PX
  const scale = between(0.8, 0.95) * W / SHEET_W, a = between(-0.2, 0.2) * hard, j = () => between(-32, 32) * hard
  const cx = W / 2 + between(-10, 10), cy = H / 2 + between(-120, 120)
  const shrink = Math.min(1, 0.97 / (Math.cos(a) + Math.abs(Math.sin(a)) * mmH / SHEET_W) / 0.95)
  const corners = [[0, 0], [SHEET_W, 0], [SHEET_W, mmH], [0, mmH]].map(([x, y]) => {
    const dx = (x - SHEET_W / 2) * scale * shrink, dy = (y - mmH / 2) * scale * shrink
    return { x: cx + dx * Math.cos(a) - dy * Math.sin(a) + j(), y: cy + dx * Math.sin(a) + dy * Math.cos(a) + j() }
  })
  const inv = fitHomography(corners, [[0, 0], [SHEET_W, 0], [SHEET_W, mmH], [0, mmH]].map(([x, y]) => ({ x, y })))!
  const gx = between(-0.35, 0.35) * hard, gy = between(-0.35, 0.35) * hard, light = between(0.6, 0.95)
  const raw = new Float32Array(W * H)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let v = 0
    for (const [ox, oy] of [[.25, .25], [.75, .25], [.25, .75], [.75, .75]]) {
      const p = project(inv, { x: x + ox, y: y + oy })
      const i = Math.floor(p.x * PX), k = Math.floor(p.y * PX)
      v += i >= 0 && k >= 0 && i < f.w && k < f.h ? f.data[k * f.w + i] : (p.x > -12 && p.x < SHEET_W + 12 && p.y > -30 && p.y < mmH + 60 ? 250 : 95)
    }
    raw[y * W + x] = v / 4 * light * (1 + gx * (x / W - .5) + gy * (y / H - .5))
  }
  const blurred = hard > 0.5 ? blur(raw, W, H) : raw
  const data = new Uint8ClampedArray(W * H * 4)
  for (let i = 0; i < W * H; i++) { const v = blurred[i] + between(-9, 9) * hard; data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = v; data[i * 4 + 3] = 255 }
  return { data, width: W, height: H, colorSpace: 'srgb' } as ImageData
}
function blur(src: Float32Array, w: number, h: number) {
  const out = new Float32Array(src)
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    let s = 0
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) s += src[(y + j) * w + x + i] * (2 - Math.abs(i)) * (2 - Math.abs(j))
    out[y * w + x] = s / 16
  }
  return out
}

let read = 0, wrong = 0, flaggedClean = 0, missedSpecial = 0, answersRead = 0, ms = 0
const why: Record<string, number> = {}
for (let n = 0; n < PHOTOS; n++) {
  const count = [4, 10, 10, 13, 20, 30][n % 6], version = 1 + (n % 8), quizId = crypto.randomUUID()
  const sheet = drawSheet(count, version, quizId)
  const truth: { value: string; special: boolean }[] = []
  for (let q = 0; q < count; q++) {
    const kind = rnd()
    const pick = Math.floor(rnd() * 4), other = (pick + 1 + Math.floor(rnd() * 3)) % 4
    const mark = (o: number, shade: number, cover: number) => { const c = bubbleCentre(q, o); disc(sheet, c.x + between(-.5, .5), c.y + between(-.5, .5), BUBBLE_R * between(.8, 1.1), shade, cover) }
    if (kind < 0.05) truth.push({ value: '', special: true })
    else if (kind < 0.1) { mark(pick, 60, .9); mark(other, 60, .9); truth.push({ value: [pick, other].sort().map(i => LETTERS[i]).join(''), special: true }) }
    else {
      if (kind < 0.2) mark(other, 225, .6)            // rubbed out
      mark(pick, between(30, 130), between(.75, 1))   // pen through to light pencil
      truth.push({ value: LETTERS[pick], special: false })
    }
  }
  const img = photograph(sheet, (n % 4) / 3)
  const t = performance.now()
  const { result } = readFrame(img, () => count)
  ms += performance.now() - t
  if (result.kind !== 'read') { const k = result.kind + ('hint' in result ? `:${result.hint}` : ''); why[k] = (why[k] ?? 0) + 1; continue }
  read++
  if (result.read.code.quizId !== quizId || result.read.code.versionNumber !== version) throw new Error('wrong sheet identified')
  result.read.answers.forEach((a, q) => {
    answersRead++
    if (truth[q].special && !a.check) missedSpecial++
    if (a.value !== truth[q].value && !a.check) { wrong++; console.log(`photo ${n} Q${q + 1}: read "${a.value}", was "${truth[q].value}"`) }
    if (!truth[q].special && a.check) flaggedClean++
  })
}
console.log({ photos: PHOTOS, read, notReadYet: why, answersRead, wrongAndNotFlagged: wrong, blankOrDoubleNotFlagged: missedSpecial, clearAnswersFlagged: flaggedClean, msPerFrame: Math.round(ms / PHOTOS) })
if (wrong || missedSpecial || flaggedClean > answersRead * 0.03 || read < PHOTOS * 0.85) { console.error('FAILED'); process.exit(1) }
console.log('ok')
