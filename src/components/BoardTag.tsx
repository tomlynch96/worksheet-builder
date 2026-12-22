import { boardTint } from '../utils/pastels'
import './BoardTag.css'

/** An exam board's name on its own pastel colour. The label can say more, such as "AQA GCSE Physics". */
export function BoardTag({ board, label }: { board: string | null | undefined; label?: string }) {
  const text = label || board
  if (!text) return null
  return <span className="board-tag" style={{ background: boardTint(board) }}>{text}</span>
}
