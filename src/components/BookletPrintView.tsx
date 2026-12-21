import { forwardRef, useState, useCallback, useMemo } from 'react'
import { WorksheetPreview } from './preview/WorksheetPreview'
import { answerLinesShown } from '../utils/answerLines'
import { splitIntoPages } from '../utils/pagination'
import { getPDFRenderableBlocks } from './pdf/WorksheetPDF'
import type { BookletEntry } from './pdf/BookletPDF'

export interface CoverArt { src: string; alt: string }
import './BookletPrintView.css'

interface Props {
  bookletTitle: string
  bookletSubtitle?: string
  entries: BookletEntry[]
  /** When true, answer lines are hidden on every worksheet in the booklet (saved sheets are untouched). */
  hideLines?: boolean
  /** Front-cover artwork (an AI design, or up to 4 of the booklet's figures). When set it replaces the plain title page. */
  coverArt?: CoverArt[] | null
}

function estimatePageCount(entry: BookletEntry): number {
  const blocks = getPDFRenderableBlocks(entry.worksheet)
  const pages = splitIntoPages(blocks, undefined, answerLinesShown(entry.worksheet))
  return Math.max(1, pages.length)
}

export const BookletPrintView = forwardRef<HTMLDivElement, Props>(function BookletPrintView(
  { bookletTitle, bookletSubtitle, entries: rawEntries, hideLines = false, coverArt = null },
  ref,
) {
  const entries = useMemo(
    () => hideLines
      ? rawEntries.map(e => ({ ...e, worksheet: { ...e.worksheet, showLines: false } }))
      : rawEntries,
    [rawEntries, hideLines],
  )

  // Track actual page counts as WorksheetPreview reports them after measurement.
  // Falls back to estimates until measured values arrive.
  const [actualPageCounts, setActualPageCounts] = useState<(number | null)[]>(
    () => entries.map(() => null),
  )

  const handlePageCount = useCallback((index: number, count: number) => {
    setActualPageCounts(prev => {
      if (prev[index] === count) return prev
      const next = [...prev]
      next[index] = count
      return next
    })
  }, [])

  const pageCounts = entries.map((e, i) => actualPageCounts[i] ?? estimatePageCount(e))

  // Page 1 = title, page 2 = contents, worksheets start at 3
  const contentsRows = entries.map((entry, i) => ({
    entry,
    startPage: 3 + pageCounts.slice(0, i).reduce((a, b) => a + b, 0),
  }))
  const totalWorksheetPages = pageCounts.reduce((a, b) => a + b, 0)
  const markSchemesStartPage = 3 + totalWorksheetPages

  return (
    <div ref={ref} className="booklet-print-root">

      {/* ── Page 1: Front cover or title page ──────────── */}
      {coverArt && coverArt.length > 0 ? (
        <div className="a4-page booklet-cover-page">
          <div className="booklet-cover-head">
            <h1 className="booklet-cover-title">{bookletTitle}</h1>
            {bookletSubtitle && <p className="booklet-cover-subtitle">{bookletSubtitle}</p>}
          </div>
          <div className={`booklet-cover-art booklet-cover-grid booklet-cover-grid--${coverArt.length}`}>
            {coverArt.map((a, i) => <img key={i} src={a.src} alt={a.alt} />)}
          </div>
          <div className="booklet-cover-name">
            <span className="booklet-cover-name-label">Name</span>
            <span className="booklet-cover-name-line" />
          </div>
        </div>
      ) : (
        <div className="a4-page booklet-title-page">
          <div className="booklet-title-inner">
            <div className="booklet-title-eyebrow">Worksheet Booklet</div>
            <div className="booklet-title-divider" />
            <h1 className="booklet-title-text">{bookletTitle}</h1>
            {bookletSubtitle && (
              <p className="booklet-subtitle-text">{bookletSubtitle}</p>
            )}
          </div>
          <div className="booklet-title-footer">Worksheet Booklet</div>
        </div>
      )}

      {/* ── Page 2: Contents page ──────────────────────── */}
      <div className="a4-page booklet-contents-page">
        <div className="booklet-contents-inner">
          <h2 className="booklet-contents-heading">Contents</h2>
          <div className="booklet-contents-rule" />

          {contentsRows.map(({ entry, startPage }, i) => (
            <div key={entry.id} className="booklet-contents-row">
              <span className="booklet-contents-index">{i + 1}.</span>
              <div className="booklet-contents-text">
                <div className="booklet-contents-entry-title">{entry.title || 'Untitled'}</div>
                {entry.qualLabel && (
                  <div className="booklet-contents-qual">{entry.qualLabel}</div>
                )}
              </div>
              <div className="booklet-contents-dots" />
              <span className="booklet-contents-pagenum">{startPage}</span>
            </div>
          ))}

          {entries.length > 0 && (
            <div className="booklet-contents-row booklet-contents-row--ms">
              <span className="booklet-contents-index" />
              <div className="booklet-contents-text">
                <div className="booklet-contents-entry-title booklet-contents-entry-title--ms">
                  Mark Schemes
                </div>
              </div>
              <div className="booklet-contents-dots" />
              <span className="booklet-contents-pagenum">{markSchemesStartPage}</span>
            </div>
          )}
        </div>
        <div className="a4-page-number" />
      </div>

      {/* ── Worksheet pages ────────────────────────────── */}
      {entries.map((entry, i) => (
        <WorksheetPreview
          key={entry.id}
          worksheet={entry.worksheet}
          mode="worksheet"
          startPage={contentsRows[i].startPage}
          onPageCountChange={count => handlePageCount(i, count)}
        />
      ))}

      {/* ── Mark scheme pages ──────────────────────────── */}
      {entries.map((entry, i) => (
        <WorksheetPreview
          key={`ms-${entry.id}`}
          worksheet={entry.worksheet}
          mode="markscheme"
          startPage={markSchemesStartPage + i}
        />
      ))}
    </div>
  )
})
