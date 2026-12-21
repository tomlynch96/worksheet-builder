import type { HeaderBlock, Worksheet } from '../types/worksheet'

/**
 * Whether answer lines print. The choice lives on the header block so it is saved
 * with the sheet. `worksheet.showLines` is an unsaved override (the booklet's
 * "hide lines" tickbox, or a sheet with no header). Sheets that say nothing keep
 * their lines, so sheets made before lines went off by default are unchanged.
 */
export function answerLinesShown(ws: Worksheet): boolean {
  const header = ws.blocks.find((b): b is HeaderBlock => b.type === 'header')
  return ws.showLines ?? header?.showLines ?? true
}

export function withAnswerLines(ws: Worksheet, show: boolean): Worksheet {
  if (!ws.blocks.some(b => b.type === 'header')) return { ...ws, showLines: show }
  return {
    ...ws,
    showLines: undefined,
    blocks: ws.blocks.map(b => b.type === 'header' ? { ...b, showLines: show } : b),
  }
}
