import type { WrappedStats } from '../../hooks/useWrappedStats'
import { SECRET_COPY, AI_COPY } from './copy'

// Draws the shareable end-of-Wrapped card onto a canvas and returns it as a PNG data URL.
// Drawn by hand (no html-to-image dependency) so it looks the same in every browser.

const W = 1080
const H = 1350
const FONT = "system-ui, 'Segoe UI', Arial, sans-serif"

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

// Shrinks the font until the text fits on one line
function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, size: number, weight = 800) {
  let s = size
  ctx.font = `${weight} ${s}px ${FONT}`
  while (ctx.measureText(text).width > maxWidth && s > 18) {
    s -= 2
    ctx.font = `${weight} ${s}px ${FONT}`
  }
  return s
}

interface Tile {
  label: string
  value: string
  detail: string
  color: string
}

export function drawSummaryImage(stats: WrappedStats, name: string): string {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''

  // Background
  const bg = ctx.createLinearGradient(0, 0, W, H)
  bg.addColorStop(0, '#1a1a2e')
  bg.addColorStop(0.55, '#312e81')
  bg.addColorStop(1, '#831843')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)

  // Decorative blobs
  const blobs: [number, number, number, string][] = [
    [930, 140, 260, 'rgba(250, 204, 21, 0.18)'],
    [120, 1230, 300, 'rgba(34, 211, 238, 0.16)'],
    [980, 1100, 180, 'rgba(244, 114, 182, 0.2)'],
  ]
  for (const [x, y, r, c] of blobs) {
    ctx.fillStyle = c
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }

  const pad = 80
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = 'rgba(255,255,255,0.7)'
  ctx.font = `600 30px ${FONT}`
  ctx.fillText('THE WORKSHEET PROJECT', pad, 130)

  ctx.fillStyle = '#ffffff'
  ctx.font = `900 108px ${FONT}`
  ctx.fillText('Wrapped', pad, 240)
  const wrappedWidth = ctx.measureText('Wrapped ').width
  ctx.fillStyle = '#facc15'
  ctx.fillText(stats.allTime ? '∞' : String(stats.year), pad + wrappedWidth, 240)

  ctx.fillStyle = 'rgba(255,255,255,0.85)'
  fitText(ctx, `${name} · ${stats.totalSheets} worksheets · ${stats.totalQuestions} questions`, W - pad * 2, 34, 500)
  ctx.fillText(`${name} · ${stats.totalSheets} worksheets · ${stats.totalQuestions} questions`, pad, 300)

  const tiles: Tile[] = [
    {
      label: 'Favourite subject',
      value: stats.subject?.name ?? '—',
      detail: stats.subject ? `${stats.subject.sheets} sheets · ${Math.round(stats.subject.share * 100)}% of your year` : '',
      color: '#22d3ee',
    },
    {
      label: 'Favourite block',
      value: stats.block?.name ?? '—',
      detail: stats.block ? `${stats.block.count} used · ${stats.block.perSheet.toFixed(1)} per sheet` : '',
      color: '#a3e635',
    },
    {
      label: 'Secret keeper',
      value: SECRET_COPY[stats.secrets.verdict].tag,
      detail: `${Math.round(stats.secrets.rate * 100)}% kept private · ${stats.secrets.shared} shared`,
      color: '#f472b6',
    },
    {
      label: 'AI trust',
      value: AI_COPY[stats.ai.verdict].tag,
      detail: stats.ai.verdict === 'none'
        ? 'Every sheet made by hand'
        : `${Math.round(stats.ai.editRate * 100)}% of AI drafts edited`,
      color: '#facc15',
    },
  ]

  const gap = 32
  const tileW = (W - pad * 2 - gap) / 2
  const tileH = 380
  const top = 370
  tiles.forEach((t, i) => {
    const x = pad + (i % 2) * (tileW + gap)
    const y = top + Math.floor(i / 2) * (tileH + gap)
    ctx.fillStyle = 'rgba(255,255,255,0.09)'
    roundRect(ctx, x, y, tileW, tileH, 32)
    ctx.fill()

    ctx.fillStyle = t.color
    roundRect(ctx, x + 40, y + 44, 64, 10, 5)
    ctx.fill()

    ctx.fillStyle = 'rgba(255,255,255,0.7)'
    ctx.font = `600 28px ${FONT}`
    ctx.fillText(t.label.toUpperCase(), x + 40, y + 110)

    // Value: up to two lines, large
    ctx.fillStyle = '#ffffff'
    const words = t.value.split(' ')
    const lines: string[] = []
    ctx.font = `800 60px ${FONT}`
    let line = ''
    for (const w of words) {
      const test = line ? `${line} ${w}` : w
      if (ctx.measureText(test).width > tileW - 80 && line) { lines.push(line); line = w }
      else line = test
    }
    if (line) lines.push(line)
    lines.slice(0, 2).forEach((l, li) => {
      fitText(ctx, l, tileW - 80, 60)
      ctx.fillText(l, x + 40, y + 200 + li * 68)
    })

    ctx.fillStyle = t.color
    fitText(ctx, t.detail, tileW - 80, 26, 600)
    ctx.fillText(t.detail, x + 40, y + tileH - 44)
  })

  ctx.fillStyle = 'rgba(255,255,255,0.6)'
  ctx.font = `500 28px ${FONT}`
  ctx.fillText('Taught on paper. Made better by teachers.', pad, H - 70)

  return canvas.toDataURL('image/png')
}
