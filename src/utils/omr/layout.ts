// Geometry of the machine-readable bubble sheet, in millimetres.
// The printed sheet (BubbleSheet.tsx) and the camera reader (reader.ts) both use
// this file, so any change here changes what already-printed sheets look like to
// the reader. If the geometry has to change, bump SHEET_FORMAT and keep the old one.

export const SHEET_FORMAT = 2   // 1 = the original HTML sheet, which only AI can read

export const SHEET_W = 170
export const MARKER_SIZE = 6
export const BUBBLE_R = 3.2
export const PITCH = 10          // between bubbles, both ways
export const ROWS_PER_COL = 10
export const MAX_QUESTIONS = 30
export const LETTERS = ['A', 'B', 'C', 'D']

const FIRST_ROW_Y = 58
const FIRST_BUBBLE_X = 24
const COL_PITCH = 50

export interface Pt { x: number; y: number }

export const QR = { x: 124, y: 13, size: 30 }

export function sheetHeight(questionCount: number): number {
  const rows = Math.min(questionCount, ROWS_PER_COL)
  return FIRST_ROW_Y + (rows - 1) * PITCH + 16
}

/** Centres of the four black corner squares: TL, TR, BR, BL. */
export function markerCentres(questionCount: number): Pt[] {
  const h = sheetHeight(questionCount)
  return [{ x: 6, y: 6 }, { x: SHEET_W - 6, y: 6 }, { x: SHEET_W - 6, y: h - 6 }, { x: 6, y: h - 6 }]
}

/** QR corners: TL, TR, BR, BL. */
export function qrCorners(): Pt[] {
  const { x, y, size } = QR
  return [{ x, y }, { x: x + size, y }, { x: x + size, y: y + size }, { x, y: y + size }]
}

export function bubbleCentre(question: number, option: number): Pt {
  const col = Math.floor(question / ROWS_PER_COL)
  const row = question % ROWS_PER_COL
  return { x: FIRST_BUBBLE_X + col * COL_PITCH + option * PITCH, y: FIRST_ROW_Y + row * PITCH }
}

/** What the sheet's QR code says. The version and format let a camera mark it with no other input. */
export function sheetUrl(origin: string, quizId: string, versionNumber: number): string {
  return `${origin}/mark/${quizId}/${versionNumber}?f=${SHEET_FORMAT}`
}

export interface SheetCode { quizId: string; versionNumber: number | null; format: number }

export function parseSheetUrl(text: string): SheetCode | null {
  const m = text.match(/\/mark\/([0-9a-f]{8}-[0-9a-f-]{27})(?:\/(\d+))?(?:\?f=(\d+))?$/i)
  if (!m) return null
  return { quizId: m[1].toLowerCase(), versionNumber: m[2] ? Number(m[2]) : null, format: m[3] ? Number(m[3]) : 1 }
}
