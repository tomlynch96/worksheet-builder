import { useState, useRef, useEffect, useMemo } from 'react'
import { useReactToPrint } from 'react-to-print'
import { useLocation } from 'react-router-dom'
import { Topbar } from '../components/layout/Topbar'
import { WorksheetsBar } from '../components/layout/PageBar'
import { useProfileContext } from '../context/ProfileContext'
import { useSupabaseWorksheets, type WorksheetEntry } from '../hooks/useSupabaseWorksheets'
import { offeringLabel, getSpecTopics } from '../data/qualifications'
import { type BookletEntry } from '../components/pdf/BookletPDF'
import { BookletPrintView } from '../components/BookletPrintView'
import type { Worksheet, FigureBlock, HeaderBlock } from '../types/worksheet'
import { renderDiagram, svgDataUrl } from '../utils/diagramSvg'
import { generateBookletCover, coverDataUrl, type BookletCover } from '../utils/generateBookletCover'
import type { CoverArt } from '../components/BookletPrintView'
import './BookletPage.css'

const bookletPrintStyle = `
  @page { size: A4; margin: 0; }
  html, body { margin: 0; padding: 0; background: white; }
  .booklet-print-root { display: block !important; gap: 0 !important; }
  .a4-page {
    width: 794px !important;
    height: 1123px !important;
    box-shadow: none !important;
    page-break-after: always;
    break-after: page;
  }
  [aria-hidden="true"] { display: none !important; }
  .preview-block-wrap { outline: none !important; cursor: default !important; }
  .preview-block-wrap::after { display: none !important; }
  .ws-pages { display: block !important; }
`

const BOARD_COLORS: Record<string, string> = {
  AQA: '#1e3a5f', OCR: '#1d4ed8', Edexcel: '#7c2d12', WJEC: '#166534', Pearson: '#0052cc', IB: '#00447c',
}
const BLOCK_TYPE_COLORS: Record<string, string> = {
  question: '#16a34a', multiple_choice: '#0891b2', worked_example: '#c2410c',
  information: '#b45309', match_them_up: '#7c3aed', cloze: '#db2777', labelled_diagram: '#a21caf',
  order_steps: '#4338ca', data: '#0d9488',
}

const UNTAGGED = '__untagged__'
const MAX_COVER_FIGURES = 4

interface CoverFigure extends CoverArt { key: string; sheet: string }

function figureSrc(f: FigureBlock): string | undefined {
  if (f.diagram) {
    try { return svgDataUrl(renderDiagram(f.diagram.template, f.diagram.variables)) } catch { /* fall back to the stored image */ }
  }
  return f.imageData ?? f.imageUrl
}

interface SpecTopicInfo { key: string; ref: string; title: string; order: number }

/** The spec topic a worksheet's spec point sits under, looked up in the current spec data for its course. */
function specTopicOf(e: WorksheetEntry): SpecTopicInfo | null {
  if (!e.qualification_id || !e.spec_point) return null
  const topics = getSpecTopics(e.qualification_id, e.exam_board)
  if (!topics) return null
  const index = topics.findIndex(t => t.ref === e.spec_point || t.points.some(p => p.ref === e.spec_point))
  if (index < 0) return null
  const t = topics[index]
  return { key: `${e.exam_board}:${e.qualification_id}|${t.ref}`, ref: t.ref, title: t.title, order: index }
}

function MiniPage({ worksheet, boardColor }: { worksheet: Worksheet; boardColor: string }) {
  return (
    <div className="booklet-minipage">
      {worksheet.blocks.slice(0, 20).map((block, i) => (
        <div key={i} className="booklet-miniblock" style={{
          background: block.type === 'header'
            ? boardColor
            : (BLOCK_TYPE_COLORS[block.type] ?? '#9ca3af') + '33',
          height: block.type === 'header' ? 10 : block.type === 'spacer' ? 3 : 5,
          width: block.type === 'header' ? '100%' : block.type === 'spacer' ? '40%' : undefined,
        }} />
      ))}
    </div>
  )
}

function WorksheetBrowserCard({ entry, inBooklet, onAdd, onRemove }: {
  entry: WorksheetEntry
  inBooklet: boolean
  onAdd: () => void
  onRemove: () => void
}) {
  const color = BOARD_COLORS[entry.exam_board] ?? '#374151'
  const qualLabel = offeringLabel(entry.qualification_id, entry.exam_board)

  return (
    <div className={`booklet-browser-card${inBooklet ? ' booklet-browser-card--added' : ''}`}>
      <div className="booklet-browser-card-color" style={{ background: color }} />
      <div className="booklet-browser-card-body">
        <div className="booklet-browser-card-title">{entry.title || 'Untitled'}</div>
        {entry.topic && <div className="booklet-browser-card-topic">{entry.topic}</div>}
        {qualLabel && <div className="booklet-browser-card-qual">{qualLabel}</div>}
        <MiniPage worksheet={entry.worksheet} boardColor={color} />
      </div>
      <button
        type="button"
        className={`booklet-browser-card-btn${inBooklet ? ' booklet-browser-card-btn--remove' : ''}`}
        onClick={inBooklet ? onRemove : onAdd}
        title={inBooklet ? 'Remove from booklet' : 'Add to booklet'}
      >
        {inBooklet ? '−' : '+'}
      </button>
    </div>
  )
}

function BookletItem({ item, index, status, onRetry, onRemove, onDragStart, onDragOver, onDrop }: {
  item: BookletEntry
  index: number
  status?: 'loading' | 'error'
  onRetry: () => void
  onRemove: () => void
  onDragStart: (i: number) => void
  onDragOver: (e: React.DragEvent, i: number) => void
  onDrop: (i: number) => void
}) {
  const color = BOARD_COLORS[item.worksheet.blocks.find(b => b.type === 'header') ?
    (item.worksheet.blocks.find(b => b.type === 'header') as { examBoard?: string })?.examBoard ?? 'AQA'
    : 'AQA'] ?? '#374151'

  return (
    <div
      className="booklet-item"
      draggable
      onDragStart={() => onDragStart(index)}
      onDragOver={e => onDragOver(e, index)}
      onDrop={() => onDrop(index)}
    >
      <div className="booklet-item-handle" title="Drag to reorder">⠿</div>
      <div className="booklet-item-num" style={{ background: color }}>{index + 1}</div>
      <div className="booklet-item-info">
        <div className="booklet-item-title">{item.title || 'Untitled'}</div>
        {item.topic && <div className="booklet-item-topic">{item.topic}</div>}
        {item.qualLabel && <div className="booklet-item-qual">{item.qualLabel}</div>}
        {status === 'loading' && <div className="booklet-item-status">Loading…</div>}
        {status === 'error' && (
          <div className="booklet-item-status booklet-item-status--error">
            Couldn't load this worksheet. <button type="button" onClick={onRetry}>Retry</button>
          </div>
        )}
      </div>
      <button type="button" className="booklet-item-remove" onClick={onRemove} title="Remove">×</button>
    </div>
  )
}

export function BookletPage() {
  const { profile } = useProfileContext()
  // Summaries only (no figure images): full sheets are fetched one at a time as they're added
  const { entries, loading, fetchFullWorksheet } = useSupabaseWorksheets(profile?.id ?? null, { summary: true })
  const location = useLocation()
  // From the Books page: relabel says which board's spec ref each sheet's header shows in this booklet
  const preload = (location.state as { preloadIds?: string[]; title?: string; relabel?: { examBoard: string; specPoints: Record<string, string> } } | null)

  // Booklet state
  const [bookletTitle, setBookletTitle] = useState(preload?.title ?? 'Revision Booklet')
  const [bookletSubtitle, setBookletSubtitle] = useState('')
  const [bookletEntries, setBookletEntries] = useState<BookletEntry[]>([])
  const [hideLines, setHideLines] = useState(false)
  const preloaded = useRef(false)

  // Booklet entries hold summary blocks until their full worksheet arrives
  const [pendingIds, setPendingIds] = useState<Set<string>>(() => new Set())
  const [loadErrors, setLoadErrors] = useState<Set<string>>(() => new Set())

  function toBookletEntry(e: WorksheetEntry): BookletEntry {
    return {
      id: e.id,
      title: e.title,
      topic: e.topic,
      qualLabel: offeringLabel(e.qualification_id, e.exam_board) ?? '',
      worksheet: e.worksheet,
    }
  }

  async function loadFull(ids: string[]) {
    if (ids.length === 0) return
    setPendingIds(prev => new Set([...prev, ...ids]))
    setLoadErrors(prev => { const next = new Set(prev); ids.forEach(id => next.delete(id)); return next })
    await Promise.all(ids.map(async id => {
      let full = await fetchFullWorksheet(id).catch(() => null)
      const ref = preload?.relabel?.specPoints[id]
      if (full && ref) {
        full = { ...full, blocks: full.blocks.map(b => b.type === 'header' ? { ...b, examBoard: preload!.relabel!.examBoard as HeaderBlock['examBoard'], specPoint: ref } : b) }
      }
      if (full) setBookletEntries(prev => prev.map(b => b.id === id ? { ...b, worksheet: full } : b))
      else setLoadErrors(prev => new Set(prev).add(id))
      setPendingIds(prev => { const next = new Set(prev); next.delete(id); return next })
    }))
  }

  // Pre-populate booklet when navigated from scheme with worksheet IDs
  useEffect(() => {
    if (preloaded.current || !preload?.preloadIds?.length || entries.length === 0) return
    preloaded.current = true
    const toAdd = preload.preloadIds
      .map(id => entries.find(e => e.id === id))
      .filter((e): e is WorksheetEntry => !!e)
    setBookletEntries(toAdd.map(toBookletEntry))
    loadFull(toAdd.map(e => e.id))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries, preload])

  // Browser filter state
  const [search, setSearch] = useState('')
  const [courseFilter, setCourseFilter] = useState('all')
  const [topicFilter, setTopicFilter] = useState('all')

  // Front cover
  const [useCover, setUseCover] = useState(false)
  const [coverMode, setCoverMode] = useState<'figures' | 'ai'>('figures')
  const [coverFigureKeys, setCoverFigureKeys] = useState<string[]>([])
  const [cover, setCover] = useState<BookletCover | null>(null)
  const [coverIdeas, setCoverIdeas] = useState('')
  const [coverBusy, setCoverBusy] = useState(false)
  const [coverError, setCoverError] = useState<string | null>(null)

  // Drag state
  const dragIndex = useRef<number | null>(null)

  // Print
  const printRef = useRef<HTMLDivElement>(null)
  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: bookletTitle || 'booklet',
    pageStyle: bookletPrintStyle,
  })

  const courseTabs = (profile?.user_courses ?? []).map(uc => ({
    key: `${uc.exam_board}:${uc.qualification_id}`,
    label: offeringLabel(uc.qualification_id, uc.exam_board),
  }))

  const topicById = useMemo(() => {
    const m = new Map<string, SpecTopicInfo | null>()
    for (const e of entries) m.set(e.id, specTopicOf(e))
    return m
  }, [entries])

  const inCourse = (e: WorksheetEntry) =>
    courseFilter === 'all' || `${e.exam_board}:${e.qualification_id}` === courseFilter

  // Topic options: the spec topics the teacher has sheets for, grouped by course, in spec order
  const topicGroups = useMemo(() => {
    const groups = new Map<string, { label: string; topics: Map<string, SpecTopicInfo & { count: number }> }>()
    let untagged = 0
    for (const e of entries) {
      if (courseFilter !== 'all' && `${e.exam_board}:${e.qualification_id}` !== courseFilter) continue
      const t = topicById.get(e.id)
      if (!t) { untagged++; continue }
      const courseKey = `${e.exam_board}:${e.qualification_id}`
      if (!groups.has(courseKey)) groups.set(courseKey, { label: offeringLabel(e.qualification_id, e.exam_board), topics: new Map() })
      const g = groups.get(courseKey)!
      const existing = g.topics.get(t.key)
      if (existing) existing.count++
      else g.topics.set(t.key, { ...t, count: 1 })
    }
    return {
      groups: [...groups.entries()]
        .sort((a, b) => a[1].label.localeCompare(b[1].label))
        .map(([key, g]) => ({ key, label: g.label, topics: [...g.topics.values()].sort((a, b) => a.order - b.order) })),
      untagged,
    }
  }, [entries, topicById, courseFilter])

  // A topic choice that no longer exists under the chosen course counts as "all"
  const activeTopic = topicFilter === 'all' ? 'all'
    : (topicFilter === UNTAGGED ? topicGroups.untagged > 0
      : topicGroups.groups.some(g => g.topics.some(t => t.key === topicFilter))) ? topicFilter : 'all'

  const q = search.trim().toLowerCase()
  const filtered = entries.filter(e => {
    if (!inCourse(e)) return false
    if (activeTopic !== 'all') {
      const t = topicById.get(e.id)
      if (activeTopic === UNTAGGED ? !!t : t?.key !== activeTopic) return false
    }
    if (q) {
      const match = (e.title ?? '').toLowerCase().includes(q) || (e.topic ?? '').toLowerCase().includes(q)
      if (!match) return false
    }
    return true
  })

  const bookletIds = new Set(bookletEntries.map(e => e.id))

  function addToBooklet(entry: WorksheetEntry) {
    addManyToBooklet([entry])
  }

  function addManyToBooklet(list: WorksheetEntry[]) {
    const toAdd = list.filter(e => !bookletIds.has(e.id))
    if (toAdd.length === 0) return
    setBookletEntries(prev => [...prev, ...toAdd.map(toBookletEntry)])
    loadFull(toAdd.map(e => e.id))
  }

  const notYetAdded = filtered.filter(e => !bookletIds.has(e.id))

  async function designCover() {
    setCoverBusy(true)
    setCoverError(null)
    try {
      const summaries = bookletEntries.map(b => entries.find(e => e.id === b.id)).filter((e): e is WorksheetEntry => !!e)
      const unique = (xs: string[]) => [...new Set(xs.map(x => x.trim()).filter(Boolean))]
      const result = await generateBookletCover({
        title: bookletTitle,
        subtitle: bookletSubtitle || undefined,
        courses: unique(bookletEntries.map(b => b.qualLabel)),
        topics: unique([
          ...summaries.map(e => topicById.get(e.id)?.title ?? ''),
          ...bookletEntries.map(b => b.topic),
        ]),
        worksheets: unique(bookletEntries.map(b => b.title)),
        style: coverIdeas || undefined,
        previous: cover?.description || undefined,
      })
      setCover(result)
    } catch (err) {
      setCoverError(err instanceof Error ? err.message : String(err))
    } finally {
      setCoverBusy(false)
    }
  }

  function removeFromBooklet(id: string) {
    setBookletEntries(prev => prev.filter(e => e.id !== id))
    setLoadErrors(prev => { if (!prev.has(id)) return prev; const next = new Set(prev); next.delete(id); return next })
  }

  function handleDragStart(i: number) { dragIndex.current = i }

  function handleDragOver(e: React.DragEvent, i: number) {
    e.preventDefault()
    if (dragIndex.current === null || dragIndex.current === i) return
  }

  function handleDrop(targetIndex: number) {
    const from = dragIndex.current
    if (from === null || from === targetIndex) return
    setBookletEntries(prev => {
      const updated = [...prev]
      const [moved] = updated.splice(from, 1)
      updated.splice(targetIndex, 0, moved)
      return updated
    })
    dragIndex.current = null
  }

  const stillLoading = pendingIds.size > 0
  const canDownload = bookletEntries.length > 0 && !!bookletTitle.trim() && !stillLoading && loadErrors.size === 0
  // Every figure in the booklet's worksheets (full sheets only: summaries have no images)
  const bookletFigures = useMemo<CoverFigure[]>(() => bookletEntries.flatMap(b => {
    if (pendingIds.has(b.id)) return []
    return b.worksheet.blocks
      .filter((blk): blk is FigureBlock => blk.type === 'figure')
      .flatMap(f => {
        const src = figureSrc(f)
        return src ? [{ key: `${b.id}:${f.id}`, src, alt: f.caption || b.title, sheet: b.title }] : []
      })
  }), [bookletEntries, pendingIds])

  const chosenFigures = coverFigureKeys
    .map(k => bookletFigures.find(f => f.key === k))
    .filter((f): f is CoverFigure => !!f)

  function toggleCoverFigure(key: string) {
    setCoverFigureKeys(prev => {
      const live = prev.filter(k => bookletFigures.some(f => f.key === k))
      if (live.includes(key)) return live.filter(k => k !== key)
      return live.length >= MAX_COVER_FIGURES ? live : [...live, key]
    })
  }

  const coverArt: CoverArt[] | null = !useCover ? null
    : coverMode === 'ai'
      ? (cover ? [{ src: coverDataUrl(cover.svg), alt: cover.description }] : null)
      : (chosenFigures.length > 0 ? chosenFigures : null)
  const showCover = !!coverArt

  return (
    <div className="booklet-layout">
      <Topbar />
      <WorksheetsBar page="booklet" />

      <div className="booklet-page">
        {/* ── Left: worksheet browser ─────────────────────────── */}
        <aside className="booklet-browser">
          <div className="booklet-browser-header">
            <h2 className="booklet-browser-title">Worksheets</h2>
            <p className="booklet-browser-hint">Click + to add to your booklet</p>
          </div>

          <div className="booklet-browser-filters">
            <input
              className="booklet-search"
              type="search"
              placeholder="Search…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            {courseTabs.length > 0 && (
              <div className="booklet-tabs">
                <button
                  className={`booklet-tab${courseFilter === 'all' ? ' booklet-tab--active' : ''}`}
                  onClick={() => { setCourseFilter('all'); setTopicFilter('all') }}
                >All</button>
                {courseTabs.map(ct => (
                  <button
                    key={ct.key}
                    className={`booklet-tab${courseFilter === ct.key ? ' booklet-tab--active' : ''}`}
                    onClick={() => { setCourseFilter(ct.key); setTopicFilter('all') }}
                  >{ct.label}</button>
                ))}
              </div>
            )}
            {(topicGroups.groups.length > 0 || topicGroups.untagged > 0) && (
              <select
                className="booklet-topic-select"
                value={activeTopic}
                onChange={e => setTopicFilter(e.target.value)}
                aria-label="Filter by topic"
              >
                <option value="all">All topics</option>
                {topicGroups.groups.map(g => (
                  courseFilter === 'all' ? (
                    <optgroup key={g.key} label={g.label}>
                      {g.topics.map(t => (
                        <option key={t.key} value={t.key}>{t.title} ({t.count})</option>
                      ))}
                    </optgroup>
                  ) : g.topics.map(t => (
                    <option key={t.key} value={t.key}>{t.title} ({t.count})</option>
                  ))
                ))}
                {topicGroups.untagged > 0 && (
                  <option value={UNTAGGED}>No spec topic ({topicGroups.untagged})</option>
                )}
              </select>
            )}
            {activeTopic !== 'all' && notYetAdded.length > 0 && (
              <button
                type="button"
                className="booklet-add-all"
                onClick={() => addManyToBooklet(notYetAdded)}
              >
                + Add all {notYetAdded.length} to booklet
              </button>
            )}
          </div>

          <div className="booklet-browser-list">
            {loading ? (
              <div className="booklet-browser-empty">Loading…</div>
            ) : filtered.length === 0 ? (
              <div className="booklet-browser-empty">
                {entries.length === 0
                  ? 'No saved worksheets yet. Create some in the editor first.'
                  : 'No worksheets match your filter.'}
              </div>
            ) : (
              filtered.map(e => (
                <WorksheetBrowserCard
                  key={e.id}
                  entry={e}
                  inBooklet={bookletIds.has(e.id)}
                  onAdd={() => addToBooklet(e)}
                  onRemove={() => removeFromBooklet(e.id)}
                />
              ))
            )}
          </div>
        </aside>

        {/* ── Right: booklet composer ──────────────────────────── */}
        <main className="booklet-composer">
          <div className="booklet-composer-inner">
            {/* Title page editor */}
            <section className="booklet-section">
              <h3 className="booklet-section-heading">Title page</h3>
              <div className="booklet-title-fields">
                <div className="booklet-field">
                  <label className="booklet-label">Booklet title</label>
                  <input
                    className="booklet-input"
                    value={bookletTitle}
                    onChange={e => setBookletTitle(e.target.value)}
                    placeholder="e.g. GCSE Physics Revision Booklet"
                  />
                </div>
                <div className="booklet-field">
                  <label className="booklet-label">Subtitle <span className="booklet-optional">(optional)</span></label>
                  <input
                    className="booklet-input"
                    value={bookletSubtitle}
                    onChange={e => setBookletSubtitle(e.target.value)}
                    placeholder="e.g. Year 11 — AQA Higher Tier"
                  />
                </div>
              </div>

              <label className="booklet-checkbox booklet-cover-toggle">
                <input
                  type="checkbox"
                  checked={useCover}
                  onChange={e => setUseCover(e.target.checked)}
                />
                <span>
                  Design a front cover
                  <span className="booklet-checkbox-hint">
                    Title at the top, artwork in the middle and a space for the student's name at the bottom.
                  </span>
                </span>
              </label>

              {useCover && (
                <div className="booklet-cover">
                  <div className="booklet-cover-preview">
                    {coverArt ? (
                      <div className="booklet-cover-mini">
                        <div className="booklet-cover-mini-title">{bookletTitle || 'Booklet title'}</div>
                        <div className={`booklet-cover-mini-art booklet-cover-grid booklet-cover-grid--${coverArt.length}`}>
                          {coverArt.map((a, i) => <img key={i} src={a.src} alt={a.alt} />)}
                        </div>
                        <div className="booklet-cover-mini-name">Name ______________</div>
                      </div>
                    ) : (
                      <div className="booklet-cover-mini booklet-cover-mini--empty">
                        {coverBusy ? 'Designing…' : coverMode === 'figures' ? 'Pick a figure' : 'No design yet'}
                      </div>
                    )}
                  </div>
                  <div className="booklet-cover-controls">
                    <div className="booklet-cover-modes" role="radiogroup" aria-label="Cover artwork">
                      <button
                        type="button"
                        role="radio"
                        aria-checked={coverMode === 'figures'}
                        className={`booklet-tab${coverMode === 'figures' ? ' booklet-tab--active' : ''}`}
                        onClick={() => setCoverMode('figures')}
                      >Use figures from the booklet</button>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={coverMode === 'ai'}
                        className={`booklet-tab${coverMode === 'ai' ? ' booklet-tab--active' : ''}`}
                        onClick={() => setCoverMode('ai')}
                      >Design with AI</button>
                    </div>

                    {coverMode === 'figures' ? (
                      bookletFigures.length === 0 ? (
                        <p className="booklet-cover-hint">
                          {stillLoading
                            ? 'Loading figures…'
                            : bookletEntries.length === 0
                              ? 'Add worksheets first. Their diagrams and images will appear here.'
                              : 'None of the worksheets in this booklet have figures. Try Design with AI instead.'}
                        </p>
                      ) : (
                        <>
                          <p className="booklet-cover-hint">
                            Pick up to {MAX_COVER_FIGURES} figures for the cover. Selected {chosenFigures.length} of {MAX_COVER_FIGURES}.
                          </p>
                          <div className="booklet-figure-library">
                            {bookletFigures.map(f => {
                              const picked = coverFigureKeys.includes(f.key)
                              const full = !picked && chosenFigures.length >= MAX_COVER_FIGURES
                              return (
                                <button
                                  key={f.key}
                                  type="button"
                                  className={`booklet-figure-option${picked ? ' booklet-figure-option--picked' : ''}`}
                                  onClick={() => toggleCoverFigure(f.key)}
                                  disabled={full}
                                  title={`${f.alt} (${f.sheet})`}
                                  aria-pressed={picked}
                                >
                                  <img src={f.src} alt={f.alt} />
                                  {picked && <span className="booklet-figure-option-num">{coverFigureKeys.indexOf(f.key) + 1}</span>}
                                </button>
                              )
                            })}
                          </div>
                        </>
                      )
                    ) : (
                      <>
                        <div className="booklet-field">
                          <label className="booklet-label">Ideas for the design <span className="booklet-optional">(optional)</span></label>
                          <input
                            className="booklet-input"
                            value={coverIdeas}
                            onChange={e => setCoverIdeas(e.target.value)}
                            placeholder="e.g. space theme, focus on circuits, hand-drawn look"
                          />
                        </div>
                        <button
                          type="button"
                          className="booklet-cover-btn"
                          disabled={coverBusy || bookletEntries.length === 0}
                          onClick={designCover}
                        >
                          {coverBusy ? 'Designing…' : cover ? 'Try another design' : 'Design cover'}
                        </button>
                        {bookletEntries.length === 0 && (
                          <p className="booklet-cover-hint">Add worksheets first so the design can match their topics.</p>
                        )}
                        {coverError && <p className="booklet-cover-error">{coverError}</p>}
                        <p className="booklet-cover-hint">Black-and-white artwork drawn from the booklet's topics.</p>
                      </>
                    )}
                  </div>
                </div>
              )}
            </section>

            {/* Contents info */}
            <section className="booklet-section">
              <h3 className="booklet-section-heading">
                Contents
                <span className="booklet-section-badge">auto-generated</span>
              </h3>
              <p className="booklet-section-hint">
                A contents page with page numbers is generated automatically from the worksheets below.
              </p>
            </section>

            {/* Worksheet order */}
            <section className="booklet-section booklet-section--worksheets">
              <h3 className="booklet-section-heading">
                Worksheets
                {bookletEntries.length > 0 && (
                  <span className="booklet-section-badge">{bookletEntries.length}</span>
                )}
              </h3>

              {bookletEntries.length === 0 ? (
                <div className="booklet-empty">
                  <div className="booklet-empty-icon">📋</div>
                  <p>Add worksheets from the browser on the left.</p>
                  <p className="booklet-empty-hint">Drag to reorder once added.</p>
                </div>
              ) : (
                <div className="booklet-items">
                  {bookletEntries.map((item, i) => (
                    <BookletItem
                      key={item.id}
                      item={item}
                      index={i}
                      status={pendingIds.has(item.id) ? 'loading' : loadErrors.has(item.id) ? 'error' : undefined}
                      onRetry={() => loadFull([item.id])}
                      onRemove={() => removeFromBooklet(item.id)}
                      onDragStart={handleDragStart}
                      onDragOver={handleDragOver}
                      onDrop={handleDrop}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* Options */}
            <section className="booklet-section">
              <h3 className="booklet-section-heading">Options</h3>
              <label className="booklet-checkbox">
                <input
                  type="checkbox"
                  checked={hideLines}
                  onChange={e => setHideLines(e.target.checked)}
                />
                <span>
                  Hide answer lines on all worksheets
                  <span className="booklet-checkbox-hint">
                    Students write in their exercise books instead. Your saved worksheets aren't changed.
                  </span>
                </span>
              </label>
            </section>

            {/* Print */}
            <div className="booklet-download-bar">
              <button
                className={`booklet-download-btn${!canDownload ? ' booklet-download-btn--disabled' : ''}`}
                disabled={!canDownload}
                onClick={() => canDownload && handlePrint()}
              >
                Print / Save PDF
              </button>
              {bookletEntries.length > 0 && (
                <p className="booklet-download-hint">
                  {stillLoading
                    ? 'Loading worksheets…'
                    : loadErrors.size > 0
                      ? 'Some worksheets didn\'t load. Retry or remove them to print.'
                      : <>{bookletEntries.length} worksheet{bookletEntries.length !== 1 ? 's' : ''} · {showCover ? 'front cover' : 'title page'} · contents page · mark schemes</>}
                </p>
              )}
            </div>
          </div>
        </main>
      </div>

      {/* Off-screen booklet for printing */}
      <div className="booklet-print-hidden">
        <BookletPrintView
          ref={printRef}
          bookletTitle={bookletTitle}
          bookletSubtitle={bookletSubtitle || undefined}
          entries={bookletEntries}
          hideLines={hideLines}
          coverArt={coverArt}
        />
      </div>
    </div>
  )
}
