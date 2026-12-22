/** The site's pastel colours. All are light enough for ink text on top. */
const PASTEL = {
  yellow: '#f7df8e',
  green: '#c5dfb8',
  blue: '#bcd9ea',
  peach: '#f4c6b0',
  sand: '#d9d2bd',
  aqua: '#b9ded6',
}

/** Topics in a scheme take these in turn. */
export const TOPIC_TINTS = [PASTEL.yellow, PASTEL.green, PASTEL.blue, PASTEL.peach, PASTEL.sand, PASTEL.aqua]

const BOARD_TINTS: Record<string, string> = {
  AQA: PASTEL.blue,
  OCR: PASTEL.green,
  Edexcel: PASTEL.peach,
  Pearson: PASTEL.peach,
  WJEC: PASTEL.yellow,
  IB: PASTEL.aqua,
}

/** Each exam board keeps one colour across the site. Any other board is sand. */
export function boardTint(board: string | null | undefined): string {
  return BOARD_TINTS[board ?? ''] ?? PASTEL.sand
}
