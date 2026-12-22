import QRCode from 'react-qr-code'
import type { MCQuizVersion } from '../../types/mcQuiz'
import {
  BUBBLE_R, LETTERS, MARKER_SIZE, QR, ROWS_PER_COL, SHEET_W,
  bubbleCentre, markerCentres, sheetHeight, sheetUrl,
} from '../../utils/omr/layout'

function wrapTitle(title: string, max = 44, lines = 2): string[] {
  const out: string[] = ['']
  for (const word of title.split(/\s+/)) {
    const line = out[out.length - 1]
    if (line && (line + ' ' + word).length > max) out.push(word)
    else out[out.length - 1] = line ? `${line} ${word}` : word
  }
  if (out.length > lines) return [...out.slice(0, lines - 1), out[lines - 1].slice(0, max - 1) + '…']
  return out.map(l => l.length > max ? l.slice(0, max - 1) + '…' : l)
}

/**
 * The answer sheet, drawn as one SVG in millimetres so that the camera reader
 * knows exactly where every bubble is, however the page is scaled or printed.
 */
export function BubbleSheet({ version, quizTitle, quizId, origin }: {
  version: MCQuizVersion
  quizTitle: string
  quizId: string
  origin: string
}) {
  const count = version.questionOrder.length
  const h = sheetHeight(count)
  const cols = Math.ceil(count / ROWS_PER_COL)
  return (
    <svg className="mcq-bubble-svg" viewBox={`0 0 ${SHEET_W} ${h}`} role="img" aria-label={`Answer sheet, version ${version.code}`}>
      <rect width={SHEET_W} height={h} fill="#fff" />
      {markerCentres(count).map((m, i) => (
        <rect key={i} x={m.x - MARKER_SIZE / 2} y={m.y - MARKER_SIZE / 2} width={MARKER_SIZE} height={MARKER_SIZE} fill="#000" />
      ))}

      <g fill="#111827">
        {wrapTitle(quizTitle).map((line, i) => (
          <text key={i} x={14} y={9 + i * 5.2} fontSize={4.4} fontWeight={700}>{line}</text>
        ))}
        <text x={14} y={21.5} fontSize={3.8}>Version <tspan fontWeight={700} fontFamily="monospace">{version.code}</tspan></text>
        <text x={14} y={29} fontSize={3.3}>Fill in ONE bubble for each question. Fill it in fully and dark.</text>
        <text x={14} y={33.6} fontSize={3.3}>Changed your mind? Rub the old one out completely.</text>
        <text x={14} y={43} fontSize={5} fontWeight={700}>Score</text>
        <rect x={30} y={36.8} width={26} height={9} rx={1.5} fill="none" stroke="#111827" strokeWidth={0.4} />
        <text x={58} y={43} fontSize={5} fontWeight={700}>/ {count}</text>
      </g>

      <QRCode value={sheetUrl(origin, quizId, version.versionNumber)} level="L" size={QR.size} x={QR.x} y={QR.y} />

      {Array.from({ length: cols }, (_, c) => LETTERS.map((l, o) => {
        const p = bubbleCentre(c * ROWS_PER_COL, o)
        return <text key={`${c}${l}`} x={p.x} y={p.y - 5.4} fontSize={3.8} fontWeight={700} textAnchor="middle" fill="#111827">{l}</text>
      }))}
      {Array.from({ length: count }, (_, q) => {
        const first = bubbleCentre(q, 0)
        return (
          <g key={q}>
            <text x={first.x - 6.8} y={first.y + 1.4} fontSize={4} fontWeight={700} textAnchor="end" fill="#111827">{q + 1}</text>
            {LETTERS.map((l, o) => {
              const p = bubbleCentre(q, o)
              return <circle key={l} cx={p.x} cy={p.y} r={BUBBLE_R} fill="#fff" stroke="#111827" strokeWidth={0.4} />
            })}
          </g>
        )
      })}
    </svg>
  )
}
