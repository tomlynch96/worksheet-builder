import type { Block, FigureBlock, LabelledDiagramBlock, QuestionBlock, QuestionPart, SpacerBlock } from '../types/worksheet'

// A4 at 96dpi = 1123px. Margins 68px top/bottom = 987px content area.
export const PAGE_CONTENT_HEIGHT = 987

// Approximate height taken by the question stem row (number + text line).
const QUESTION_STEM_OVERHEAD = 48

// Heights are derived from PDF pt values × 1.333 (96dpi px-per-pt) to keep
// pagination estimates in sync with what react-pdf actually renders.
export function estimateBlockHeight(block: Block): number {
  switch (block.type) {
    case 'header': return block.exam ? PAGE_CONTENT_HEIGHT : 150
    case 'instructions': return 44 + block.items.length * 22
    case 'question':
      if (block.parts.length === 0) return 60 + block.lines * 28
      return QUESTION_STEM_OVERHEAD + block.parts.reduce((acc: number, p: { lines: number }) => acc + 40 + p.lines * 28, 0)
    case 'multiple_choice': return 48 + block.options.length * 26
    case 'worked_example': return 72 + block.steps.length * 25
    case 'information': return 72
    case 'match_them_up': return 44 + block.items.length * 46
    case 'cloze': return 120
    case 'labelled_diagram':
      return 48 + (block.showLabelBank && block.labels.length ? 48 : 0) + ({ small: 200, medium: 300, large: 440 } as Record<LabelledDiagramBlock['size'], number>)[block.size] + 20
    case 'order_steps': return 44 + block.steps.length * 30
    case 'figure': return ({ small: 114, medium: 174, large: 234 } as Record<FigureBlock['size'], number>)[block.size]
    case 'spacer': return ({ small: 16, medium: 32, large: 56 } as Record<SpacerBlock['size'], number>)[block.size]
    case 'data': {
      if (block.display === 'table') return 62 + block.rows.length * 22
      if (block.display === 'bar') return 320
      return 340  // graph: SVG 300px + heading 22px + margin 12px + buffer 6px
    }
    case 'numerical_answers': return 80
  }
}

function resolveAttachedDataIds(b: { attachedDataId?: string | null; attachedDataIds?: string[] | null }): string[] {
  if (b.attachedDataIds?.length) return b.attachedDataIds
  return b.attachedDataId ? [b.attachedDataId] : []
}

function attachedDataHeight(ids: string[], allBlocks: Block[]): number {
  return ids.reduce((acc, id) => {
    const found = allBlocks.find(b => b.id === id)
    return acc + (found ? estimateBlockHeight(found) : 0)
  }, 0)
}

// Estimate the rendered height of a mark scheme answer box.
// 28px base (margins + padding) + ~20px per line of content.
// Uses the larger of paragraph count or wrapped-line count, not both summed,
// to avoid double-counting short paragraphs that also contribute to char length.
function estimateMSAnswerHeight(html?: string): number {
  if (!html) return 28
  const text = html.replace(/<[^>]+>/g, '').trim()
  if (!text) return 28
  const paraCount = (html.match(/<\/p>/gi) ?? []).length
  const wrappedLines = Math.ceil(text.length / 90) // ~90 chars fit per line at 10.5pt
  const lines = Math.max(1, paraCount, wrappedLines)
  return 28 + lines * 20
}

function attachedIds(b: { attachedDataId?: string | null; attachedDataIds?: string[] | null; attachedFigureId?: string | null }): string[] {
  const ids = resolveAttachedDataIds(b)
  return b.attachedFigureId ? [...ids, b.attachedFigureId] : ids
}

function estimatePartHeight(
  part: QuestionPart,
  showLines: boolean,
  allBlocks?: Block[],
  markScheme = false,
): number {
  let h = 40
  if (showLines) h += part.lines * 28
  if (markScheme) h += estimateMSAnswerHeight(part.markScheme)
  if (allBlocks) h += attachedDataHeight(attachedIds(part), allBlocks)
  return h
}

// A block that may represent a continuation of a question across a page break.
export type PageBlock = Block & { _isContinuation?: boolean }

export function splitIntoPages(
  blocks: Block[],
  heightOf?: (block: Block) => number,
  showLines = true,
  markScheme = false,
  allBlocks?: Block[],
  // Measured height of one question part, when the caller has rendered it.
  // Falls back to an estimate, which can't know how tall an image will be.
  partHeightOf?: (block: QuestionBlock, part: QuestionPart) => number | undefined
): PageBlock[][] {
  const h = heightOf ?? estimateBlockHeight
  const pages: PageBlock[][] = [[]]
  let used = 0

  const currentPage = () => pages[pages.length - 1]
  const newPage = () => { pages.push([]); used = 0 }

  for (const block of blocks) {
    if (block.type === 'question' && (block as QuestionBlock).parts.length > 0) {
      const q = block as QuestionBlock
      const partH = (p: QuestionPart) =>
        partHeightOf?.(q, p) ?? estimatePartHeight(p, showLines, allBlocks, markScheme)

      // Estimate part heights including any attached data blocks
      const partsEstimate = q.parts.reduce((acc, p) => acc + partH(p), 0)

      // Question-level attached data (rendered before the parts)
      const qDataH = allBlocks ? attachedDataHeight(attachedIds(q), allBlocks) : 0

      // stemOverhead = question number + stem text + question-level inline data.
      // Use max(QUESTION_STEM_OVERHEAD, measured - partsEstimate) so we don't go
      // below the bare minimum when measurements aren't yet available.
      // When every part was measured, the remainder of the measured block is exact.
      const allMeasured = !!partHeightOf && heightOf !== undefined && q.parts.every(p => partHeightOf(q, p) !== undefined)
      const stemOverhead = allMeasured
        ? h(block) - partsEstimate
        : Math.max(QUESTION_STEM_OVERHEAD + qDataH, h(block) - partsEstimate)

      let partIdx = 0
      let isContinuation = false

      while (partIdx < q.parts.length) {
        // Continuation pages only need a small label (~20px); no stem/figure re-render.
        const overhead = isContinuation ? 20 : stemOverhead

        // Start a new page unless the stem and at least the first part fit,
        // so a part (and its figure) is never pushed off the bottom of the page.
        if (used + overhead + partH(q.parts[partIdx]) > PAGE_CONTENT_HEIGHT && currentPage().length > 0) {
          newPage()
        }

        // Greedily fit as many parts as possible on this page
        let pageUsed = used + overhead
        let batchEnd = partIdx

        while (batchEnd < q.parts.length) {
          const ph = partH(q.parts[batchEnd])
          if (pageUsed + ph > PAGE_CONTENT_HEIGHT && batchEnd > partIdx) break
          pageUsed += ph
          batchEnd++
        }

        // Guarantee progress to prevent infinite loops
        if (batchEnd === partIdx) batchEnd = partIdx + 1

        const pageBlock: PageBlock = {
          ...q,
          parts: q.parts.slice(partIdx, batchEnd),
          _isContinuation: isContinuation,
        }

        currentPage().push(pageBlock)
        used = pageUsed

        partIdx = batchEnd
        isContinuation = true

        if (partIdx < q.parts.length) newPage()
      }
    } else {
      const blockH = h(block)
      if (used + blockH > PAGE_CONTENT_HEIGHT && currentPage().length > 0) {
        newPage()
      }
      currentPage().push(block as PageBlock)
      used += blockH
      // An exam front page fills page 1 on its own; questions start on page 2
      if (!markScheme && block.type === 'header' && block.exam) newPage()
    }
  }

  if (pages.length > 1 && pages[pages.length - 1].length === 0) pages.pop()
  return pages
}


