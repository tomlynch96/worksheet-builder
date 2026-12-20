import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Topbar } from '../components/layout/Topbar'
import { useProfileContext } from '../context/ProfileContext'
import { useSupabaseWorksheets } from '../hooks/useSupabaseWorksheets'
import { supabase, isConfigured } from '../lib/supabase'
import {
  CONCEPT_BOARDS, boardOptions, boardStatus, bookChapters, coreBoards, getConcepts, isOptionRef, refMatches,
  type BoardStatus, type Concept, type ConceptBoard,
} from '../data/concepts'
import './BooksPage.css'

// Study books: worksheets are filed against board-neutral concepts, and one master
// sheet per concept fills its place in every exam board's book. This page shows the
// gaps, links existing sheets, and lays out each board's book in spec order.
// Claude does the same through the connector (get_book_plan and friends).

const COURSE = 'alevel-physics'

interface SheetRow { id: string; title: string; exam_board: string; spec_point: string | null; needs_review: boolean | null }
interface LinkRow { id: string; concept_id: string; worksheet_id: string; role: 'master' | 'variant'; boards: string[] }

const STATUS_LABEL: Record<BoardStatus, string> = { core: 'Core', partial: 'Core, reduced depth', option: 'Option only', none: 'Not on this board' }

export function BooksPage() {
  const { profile } = useProfileContext()
  const navigate = useNavigate()
  const { fetchFullWorksheet } = useSupabaseWorksheets(profile?.id ?? null, { list: false })
  const concepts = useMemo(() => getConcepts(COURSE) ?? [], [])
  const [sheets, setSheets] = useState<SheetRow[]>([])
  const [links, setLinks] = useState<LinkRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tab, setTab] = useState<'coverage' | 'book'>('coverage')
  const [gapsOnly, setGapsOnly] = useState(true)
  const [board, setBoard] = useState<ConceptBoard>('AQA')
  const [option, setOption] = useState<string>('')

  const load = useCallback(async () => {
    if (!profile || !isConfigured) return
    const [s, l] = await Promise.all([
      supabase.from('worksheets').select('id, title, exam_board, spec_point, needs_review')
        .eq('profile_id', profile.id).eq('qualification_id', COURSE).neq('is_recall', true)
        .order('updated_at', { ascending: false }).limit(2000),
      supabase.from('concept_sheets').select('id, concept_id, worksheet_id, role, boards')
        .eq('profile_id', profile.id).eq('qualification_id', COURSE),
    ])
    if (s.error || l.error) setError((s.error ?? l.error)!.message)
    setSheets((s.data ?? []) as SheetRow[])
    setLinks((l.data ?? []) as LinkRow[])
    setLoading(false)
  }, [profile])
  useEffect(() => {
    let live = true
    Promise.resolve().then(() => { if (live) load() })
    return () => { live = false }
  }, [load])

  const sheetById = useMemo(() => new Map(sheets.map(s => [s.id, s])), [sheets])
  const master = useMemo(() => {
    const m = new Map<string, SheetRow>()
    for (const l of links) { const s = sheetById.get(l.worksheet_id); if (s && l.role === 'master') m.set(l.concept_id, s) }
    return m
  }, [links, sheetById])
  const variantFor = (conceptId: string, b: string) => {
    const l = links.find(x => x.concept_id === conceptId && x.role === 'variant' && x.boards.includes(b))
    return l ? sheetById.get(l.worksheet_id) : undefined
  }
  const linked = useMemo(() => new Set(links.map(l => l.worksheet_id)), [links])
  const candidates = (c: Concept) => sheets.filter(s => !linked.has(s.id) && s.spec_point && c.refs[s.exam_board as ConceptBoard]?.some(r => refMatches(r, s.spec_point!)))
  /** The sheet that covers a concept: its linked master, or else a sheet filed on one of its
   *  spec points on any board (an Edexcel-tagged sheet covers the AQA and OCR slots too). */
  const covering = (c: Concept): { sheet: SheetRow; auto: boolean } | undefined => {
    const m = master.get(c.id)
    if (m) return { sheet: m, auto: false }
    const cand = candidates(c)[0]
    return cand ? { sheet: cand, auto: true } : undefined
  }

  async function makeMaster(c: Concept, s: SheetRow) {
    if (!profile) return
    const existing = links.find(l => l.concept_id === c.id && l.role === 'master')
    if (existing) {
      if (!confirm(`${c.title} already has a master sheet. Replace it with "${s.title}"?`)) return
      await supabase.from('concept_sheets').delete().eq('id', existing.id)
    }
    const { error: e } = await supabase.from('concept_sheets').insert({ profile_id: profile.id, qualification_id: COURSE, concept_id: c.id, worksheet_id: s.id, role: 'master', boards: [] })
    if (e) alert(`Couldn't link it: ${e.message}`)
    load()
  }
  async function unlink(c: Concept) {
    const l = links.find(x => x.concept_id === c.id && x.role === 'master')
    if (!l) return
    await supabase.from('concept_sheets').delete().eq('id', l.id)
    load()
  }
  async function openSheet(id: string) {
    const ws = await fetchFullWorksheet(id)
    if (ws) navigate('/editor', { state: { worksheet: ws } })
  }
  function writeSheet(c: Concept) {
    // Start the sheet on the board where the concept is at full depth, so it covers every board.
    const b = CONCEPT_BOARDS.find(x => boardStatus(c, x) === 'core') ?? CONCEPT_BOARDS.find(x => c.refs[x]?.length)!
    const ref = c.refs[b]![0]
    navigate(`/editor?qual=${COURSE}&board=${b}&spec=${encodeURIComponent(ref)}&topic=${encodeURIComponent(c.title)}`)
  }

  // ── Coverage ──
  const totals = CONCEPT_BOARDS.map(b => {
    const core = concepts.filter(c => ['core', 'partial'].includes(boardStatus(c, b)))
    return { board: b, core: core.length, done: core.filter(c => covering(c) || variantFor(c.id, b)).length }
  })
  const rows = concepts
    .filter(c => !gapsOnly || !covering(c))
    .map(c => ({ c, n: coreBoards(c).length }))
  const writeNext = concepts
    .filter(c => !covering(c))
    .map(c => ({ c, n: coreBoards(c).length }))
    .sort((a, b) => b.n - a.n || (a.c.kind === b.c.kind ? 0 : a.c.kind === 'topic' ? -1 : 1))
    .slice(0, 8)
  const domains = [...new Set(rows.map(r => r.c.domain))]

  // ── Book ──
  const options = boardOptions(COURSE, board)
  const chapters = bookChapters(COURSE, board, { option: option || null })
  const bookTotal = chapters.reduce((n, ch) => n + ch.concepts.length, 0)
  const bookSheet = (c: Concept) => variantFor(c.id, board) ?? covering(c)?.sheet
  const bookDone = chapters.reduce((n, ch) => n + ch.concepts.filter(c => bookSheet(c)).length, 0)

  function printBook() {
    const entries = chapters.flatMap(ch => ch.concepts.map(c => ({ c, s: bookSheet(c) }))).filter(x => x.s)
    const ids = [...new Set(entries.map(x => x.s!.id))]
    // Each sheet's header shows this board's spec ref in the printed book.
    const relabel: Record<string, string> = {}
    for (const { c, s } of entries) if (!relabel[s!.id]) relabel[s!.id] = c.refs[board]![0]
    const optTitle = options.find(o => o.prefix === option)?.title
    navigate('/booklet', { state: { preloadIds: ids, title: `${board} A Level Physics${optTitle ? ` · ${optTitle}` : ''}`, relabel: { examBoard: board, specPoints: relabel } } })
  }

  const cell = (c: Concept, b: ConceptBoard) => {
    const st = boardStatus(c, b)
    const done = st !== 'none' && (!!covering(c) || !!variantFor(c.id, b))
    return (
      <td key={b} className={`bk-cell bk-cell--${st}${done ? ' bk-cell--done' : ''}`} title={`${b}: ${STATUS_LABEL[st]}${c.refs[b]?.length ? ` · ${c.refs[b]!.join(', ')}` : ''}`}>
        {st === 'none' ? '–' : done ? '✓' : st === 'option' ? 'opt' : st === 'partial' ? '½' : '○'}
      </td>
    )
  }

  const sheetCell = (c: Concept) => {
    const m = master.get(c.id)
    if (m) return (
      <span className="bk-sheet">
        <button type="button" className="bk-link" onClick={() => openSheet(m.id)}>{m.title || 'Untitled'}</button>
        {m.needs_review && <span className="bk-flag">not reviewed</span>}
        <button type="button" className="bk-mini" onClick={() => unlink(c)} title="Unlink (the sheet is kept)">Unlink</button>
      </span>
    )
    const cands = candidates(c)
    if (cands.length) return (
      <span className="bk-sheet">
        <button type="button" className="bk-link" onClick={() => openSheet(cands[0].id)}>{cands[0].title || 'Untitled'}</button>
        <span className="bk-flag bk-flag--auto" title={`Filed on ${cands[0].exam_board} ${cands[0].spec_point}, which covers this concept on every board`}>from {cands[0].exam_board} {cands[0].spec_point}</span>
        <button type="button" className="bk-mini bk-mini--cand" onClick={() => makeMaster(c, cands[0])} title="Fix this sheet as the master, so it stays put even if you add other sheets on these spec points">Confirm</button>
        {cands.length > 1 && <span className="bk-muted">+{cands.length - 1} more on these spec points</span>}
      </span>
    )
    return (
      <span className="bk-sheet">
        {cands.slice(0, 3).map(s => (
          <button key={s.id} type="button" className="bk-mini bk-mini--cand" onClick={() => makeMaster(c, s)} title={`Use "${s.title}" (${s.exam_board} ${s.spec_point}) as the master`}>
            Use "{(s.title || 'Untitled').slice(0, 28)}"
          </button>
        ))}
        <button type="button" className="bk-mini" onClick={() => writeSheet(c)}>Write</button>
      </span>
    )
  }

  return (
    <div className="bk-shell">
      <Topbar />
      <main className="bk-main">
        <header className="bk-header">
          <div>
            <h1 className="bk-title">A Level Physics study books</h1>
            <p className="bk-sub">One master sheet per concept fills that concept in every board's book, so nothing is written twice. In Claude, say <em>"help me build my AQA study book"</em> to work through the gaps.</p>
          </div>
          <div className="bk-tabs" role="tablist">
            <button role="tab" aria-selected={tab === 'coverage'} className={tab === 'coverage' ? 'on' : ''} onClick={() => setTab('coverage')}>Coverage</button>
            <button role="tab" aria-selected={tab === 'book'} className={tab === 'book' ? 'on' : ''} onClick={() => setTab('book')}>Book by board</button>
          </div>
        </header>

        {error && <p className="bk-error">Couldn't load your sheets: {error}. If this mentions concept_sheets, migration 034 hasn't been applied yet.</p>}
        {loading && !error && <p className="bk-muted">Loading…</p>}

        {!loading && tab === 'coverage' && (
          <>
            <section className="bk-totals">
              {totals.map(t => (
                <div key={t.board} className="bk-total">
                  <div className="bk-total-board">{t.board}</div>
                  <div className="bk-total-num">{t.done}<span>/{t.core}</span></div>
                  <div className="bk-bar"><div style={{ width: `${t.core ? (100 * t.done) / t.core : 0}%` }} /></div>
                  <div className="bk-muted">core concepts with a sheet</div>
                </div>
              ))}
            </section>

            {writeNext.length > 0 && (
              <section className="bk-next">
                <h2>Write next</h2>
                <p className="bk-muted">Gaps that fill the most boards' books at once.</p>
                <ol>
                  {writeNext.map(({ c, n }) => (
                    <li key={c.id}><strong>{c.title}</strong> <span className="bk-muted">· core on {n} board{n === 1 ? '' : 's'}</span> {sheetCell(c)}</li>
                  ))}
                </ol>
              </section>
            )}

            <div className="bk-controls">
              <label><input type="checkbox" checked={gapsOnly} onChange={e => setGapsOnly(e.target.checked)} /> Gaps only</label>
              <span className="bk-key">A sheet tagged to a spec point on any board covers that concept on every board. ✓ has a sheet · ○ core gap · ½ reduced depth · opt option only · – not on this board</span>
            </div>
            <table className="bk-table">
              <thead><tr><th>Concept</th>{CONCEPT_BOARDS.map(b => <th key={b}>{b}</th>)}<th>Master sheet</th></tr></thead>
              {domains.map(d => (
                <tbody key={d}>
                  <tr className="bk-domain"><td colSpan={6}>{d}</td></tr>
                  {rows.filter(r => r.c.domain === d).map(({ c }) => (
                    <tr key={c.id}>
                      <td className="bk-concept">{c.title}{c.note && <span className="bk-note" title={c.note}> ⓘ</span>}</td>
                      {CONCEPT_BOARDS.map(b => cell(c, b))}
                      <td>{sheetCell(c)}</td>
                    </tr>
                  ))}
                </tbody>
              ))}
            </table>
          </>
        )}

        {!loading && tab === 'book' && (
          <>
            <div className="bk-controls">
              <select value={board} onChange={e => { setBoard(e.target.value as ConceptBoard); setOption('') }}>
                {CONCEPT_BOARDS.map(b => <option key={b} value={b}>{b}</option>)}
              </select>
              {options.length > 0 && (
                <select value={option} onChange={e => setOption(e.target.value)}>
                  <option value="">No option</option>
                  {options.map(o => <option key={o.prefix} value={o.prefix}>{o.title}</option>)}
                </select>
              )}
              <span className="bk-muted">{bookDone} of {bookTotal} sheets ready</span>
              <button type="button" className="bk-print" onClick={printBook} disabled={!bookDone}>Make booklet from ready sheets</button>
            </div>
            {chapters.map(ch => (
              <section key={ch.topic.ref} className="bk-chapter">
                <h3>{ch.topic.ref} {ch.topic.title}</h3>
                <ul>
                  {ch.concepts.map(c => {
                    const s = bookSheet(c)
                    const st = boardStatus(c, board)
                    return (
                      <li key={c.id} className={s ? 'ready' : 'gap'}>
                        <span className="bk-refs" title={c.refs[board]!.join(', ')}>{c.refs[board]!.filter(r => !isOptionRef(board, r) || (!!option && r.startsWith(option))).join(', ')}</span>
                        <span className="bk-ctitle">{c.title}{st === 'partial' && <span className="bk-flag">reduced depth</span>}</span>
                        {s && !master.has(c.id) && !variantFor(c.id, board)
                          ? sheetCell(c)
                          : s
                            ? <button type="button" className="bk-link" onClick={() => openSheet(s.id)}>{s.title || 'Untitled'}</button>
                            : sheetCell(c)}
                      </li>
                    )
                  })}
                </ul>
              </section>
            ))}
          </>
        )}
      </main>
    </div>
  )
}
