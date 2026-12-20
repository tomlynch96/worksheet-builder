import { useState, useRef, useEffect, useCallback } from 'react'
import { useLocation, useSearchParams, useNavigate } from 'react-router-dom'
import { useReactToPrint } from 'react-to-print'
import { Topbar } from '../components/layout/Topbar'
import { Editor } from '../components/editor/Editor'
import { WorksheetPreview } from '../components/preview/WorksheetPreview'
import { SheetRateModal } from '../components/SheetRateModal'
import { AnnotateNudge } from '../components/editor/AnnotateNudge'
import { PublishExportModal } from '../components/PublishExportModal'
import { TutorialWizard, TUTORIAL_KEY } from '../components/TutorialWizard'
import { MCQuizModal } from '../components/MCQuizModal'
import { ExamMarksNav } from '../components/exam/ExamMarksNav'
import { ClaudeReviewBar, ClaudeReviewDialog } from '../components/ClaudeReview'
import { SheetCommentsPanel, ClaudeAmendBar } from '../components/SheetComments'
import { useSheetComments } from '../hooks/useSheetComments'
import { describeSpecPoint } from '../data/qualifications'
import { useWorksheet } from '../hooks/useWorksheet'
import { useSupabaseWorksheets } from '../hooks/useSupabaseWorksheets'
import { useMCQuiz } from '../hooks/useMCQuiz'
import { useEditTracking } from '../hooks/useEditTracking'
import { shareSheetDiagrams } from '../hooks/useDiagramLibrary'
import { useAnnotateNudge } from '../hooks/useAnnotateNudge'
import { useProfileContext } from '../context/ProfileContext'
import { supabase, isConfigured } from '../lib/supabase'
import { PRESETS } from '../data/presets'
import type { Block, Worksheet, ExamBoard, Tier, HeaderBlock } from '../types/worksheet'
import './EditorPage.css'

const printPageStyle = `
  @page { size: A4; margin: 0; }
  html, body { margin: 0; padding: 0; background: white; }
  .ws-pages { display: block !important; }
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
`

export function EditorPage() {
  const { profile } = useProfileContext()
  const { worksheet, dispatch } = useWorksheet()
  const { save, publish, enableShare, entries } = useSupabaseWorksheets(profile?.id ?? null, { summary: true })
  const { save: saveQuiz, getByWorksheetId } = useMCQuiz(profile?.id ?? null)
  const { trackEdit } = useEditTracking(profile?.id ?? null)
  const nudge = useAnnotateNudge(worksheet.id ?? null)
  const location = useLocation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const [selectedId, setSelectedId] = useState<string | null>(null)
  // Phone layout only: the page and the block editor take turns filling the screen.
  // Desktop shows both side by side and ignores this.
  const [mobilePane, setMobilePane] = useState<'page' | 'edit'>('page')
  // Tapping a block on the page opens its editor (on a phone; desktop shows both anyway)
  const selectFromPage = useCallback((id: string | null) => {
    setSelectedId(id)
    if (id) setMobilePane('edit')
  }, [])
  const [mode, setMode] = useState<'worksheet' | 'markscheme'>('worksheet')
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [showRateModal, setShowRateModal] = useState(false)
  const [sheetRating, setSheetRating] = useState<number | null>(null)
  const [sheetAnnotation, setSheetAnnotation] = useState('')
  const [showNudge, setShowNudge] = useState(false)
  const [showPublishModal, setShowPublishModal] = useState(false)
  const [shareToast, setShareToast] = useState<'idle' | 'copied'>('idle')
  const [showQuizModal, setShowQuizModal] = useState(false)
  const [savingQuiz, setSavingQuiz] = useState(false)
  const [tutorialOpen, setTutorialOpen] = useState(() =>
    !!(location.state as { tutorialMode?: boolean } | null)?.tutorialMode
    || !localStorage.getItem(TUTORIAL_KEY)
  )
  // Sheets saved from Claude arrive flagged for review (see ClaudeReview)
  const [review, setReview] = useState<{ worksheetId: string; createdAt: string; showDialog: boolean } | null>(null)
  const reviewBaselineRef = useRef<string | null>(null)
  // Comments for Claude and Claude's amendments (connector users, admin-only for now)
  const canComment = !!profile?.is_admin
  const [showComments, setShowComments] = useState(false)
  const [amend, setAmend] = useState<{ worksheetId: string; note: string | null; versionId: string | null } | null>(null)
  const [amendBusy, setAmendBusy] = useState(false)
  const [reloadTick, setReloadTick] = useState(0)
  const { comments, reload: reloadComments } = useSheetComments(canComment ? worksheet.id ?? null : null, profile?.id ?? null)
  const openRef = useRef<HTMLInputElement>(null)
  const printRef = useRef<HTMLDivElement>(null)

  const worksheetTitle = (() => {
    const h = worksheet.blocks.find(b => b.type === 'header')
    return h && 'title' in h ? (h.title as string) : ''
  })()

  // Exam tools are admin-only while being trialled
  const isExam = !!profile?.is_admin && !!(worksheet.blocks.find(b => b.type === 'header') as HeaderBlock | undefined)?.exam

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: worksheetTitle || 'worksheet',
    pageStyle: printPageStyle,
  })

  const originalBlocksRef = useRef<Block[]>([])
  const worksheetTypeRef = useRef<string>('')
  const isAIGeneratedRef = useRef(false)
  // Which worksheet the AI refs above belong to, so switching sheets never compares
  // one sheet's edits against another's original
  const aiRefsForIdRef = useRef<string | null>(null)

  const saveRef = useRef(save)
  saveRef.current = save
  const trackEditRef = useRef(trackEdit)
  trackEditRef.current = trackEdit
  const nudgeRef = useRef(nudge)
  nudgeRef.current = nudge
  const worksheetRef = useRef(worksheet)
  worksheetRef.current = worksheet
  const committedRef = useRef(false)
  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const markReviewed = useCallback(async (id: string) => {
    setReview(null)
    if (!isConfigured) return
    await supabase.from('worksheets')
      .update({ needs_review: false, reviewed_at: new Date().toISOString() })
      .eq('id', id)
  }, [])

  const triggerAutoSave = useCallback((w: typeof worksheet) => {
    if (!committedRef.current || !profile) return
    clearTimeout(autoSaveTimer.current)
    setSaveStatus('saving')
    autoSaveTimer.current = setTimeout(async () => {
      try {
        const aiMeta = isAIGeneratedRef.current ? {
          worksheetType: worksheetTypeRef.current,
          originalBlocks: originalBlocksRef.current,
        } : undefined
        await saveRef.current(w, aiMeta)
        // The first edit to a sheet from Claude counts as reviewing it
        if (reviewBaselineRef.current !== null && JSON.stringify(w.blocks) !== reviewBaselineRef.current) {
          reviewBaselineRef.current = null
          markReviewed(w.id)
        }
        if (isAIGeneratedRef.current && originalBlocksRef.current.length > 0) {
          await trackEditRef.current(w, originalBlocksRef.current, worksheetTypeRef.current)
          // Check if we should nudge about annotations
          const orig = originalBlocksRef.current
          const curr = w.blocks
          const editCount = curr.filter(b => {
            const o = orig.find(ob => ob.id === b.id)
            return o && JSON.stringify(b) !== JSON.stringify(o)
          }).length + curr.filter(b => !orig.find(ob => ob.id === b.id)).length
          if (nudgeRef.current.shouldNudge(editCount)) {
            setShowNudge(true)
            nudgeRef.current.markNudged()
          }
        }
        setSaveStatus('saved')
      } catch {
        setSaveStatus('error')
        setTimeout(() => setSaveStatus('idle'), 4000)
      }
    }, 1500)
  }, [profile, markReviewed])

  useEffect(() => {
    if (location.state?.worksheet) {
      const ws = location.state.worksheet as Worksheet
      // When the user navigates away (e.g. to the quiz page) and returns via browser history,
      // React Router replays the ORIGINAL location.state.worksheet — a pre-edit snapshot.
      // localStorage (loaded by useWorksheet on mount) already holds the latest edits for the
      // same worksheet, so if the ids match we keep that version rather than clobbering edits.
      if (ws.id === worksheetRef.current.id) {
        setSelectedId(null)
      } else {
        dispatch({ type: 'LOAD_WORKSHEET', worksheet: ws })
        setSelectedId(null)
        if (location.state?.aiGenerated) {
          isAIGeneratedRef.current = true
          originalBlocksRef.current = ws.blocks
          worksheetTypeRef.current = location.state.worksheetType ?? ''
          aiRefsForIdRef.current = ws.id
        }
      }
    } else if (typeof location.state?.preset === 'number') {
      dispatch({ type: 'LOAD_PRESET', worksheet: PRESETS[location.state.preset].worksheet })
      setSelectedId(null)
    } else {
      const qual = searchParams.get('qual')
      const board = searchParams.get('board')
      const spec = searchParams.get('spec')
      const topic = searchParams.get('topic')
      if (qual || board) {
        const blank: Worksheet = {
          id: crypto.randomUUID(),
          blocks: [
            {
              id: crypto.randomUUID(),
              type: 'header',
              title: '',
              topic: topic || '',
              examBoard: (board as ExamBoard) || 'AQA',
              tier: 'higher' as Tier,
              showName: true,
              showDate: true,
              showClass: true,
              qualification: qual || undefined,
              specPoint: spec || undefined,
            },
            {
              id: crypto.randomUUID(),
              type: 'instructions',
              items: [
                'Answer all questions.',
                'Write your answers in the spaces provided.',
                'The marks for each question are shown in brackets.',
              ],
            },
          ],
        }
        dispatch({ type: 'LOAD_PRESET', worksheet: blank })
        setSelectedId(null)
      }
    }
    const t = setTimeout(() => {
      committedRef.current = true
      triggerAutoSave(worksheetRef.current)
    }, 300)
    return () => clearTimeout(t)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    triggerAutoSave(worksheet)
    return () => clearTimeout(autoSaveTimer.current)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [worksheet])

  const profileSavedRef = useRef(false)
  useEffect(() => {
    if (!profile || profileSavedRef.current) return
    profileSavedRef.current = true
    if (committedRef.current) triggerAutoSave(worksheetRef.current)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile])

  // Load the saved state of the current worksheet: rating/annotation, its AI baseline
  // (so edits are tracked however the sheet was opened), and the review flag.
  useEffect(() => {
    const id = worksheet.id
    if (!id || !isConfigured) return
    let cancelled = false
    reviewBaselineRef.current = null
    supabase
      .from('worksheets')
      .select('rating, annotation, ai_generated, worksheet_type, original_blocks, source, needs_review, first_opened_at, created_at, blocks, claude_amended_at')
      .eq('id', id)
      .maybeSingle()
      .then(({ data }) => {
        if (cancelled || worksheetRef.current.id !== id) return
        const row = (data ?? {}) as Record<string, unknown>
        setSheetRating((row.rating as number) ?? null)
        setSheetAnnotation((row.annotation as string) ?? '')

        if (row.ai_generated && Array.isArray(row.original_blocks) && row.original_blocks.length) {
          isAIGeneratedRef.current = true
          originalBlocksRef.current = row.original_blocks as Block[]
          worksheetTypeRef.current = (row.worksheet_type as string) ?? ''
          aiRefsForIdRef.current = id
        } else if (aiRefsForIdRef.current !== id) {
          isAIGeneratedRef.current = false
          originalBlocksRef.current = []
          worksheetTypeRef.current = ''
          aiRefsForIdRef.current = null
        }

        // Claude amended this sheet through the connector: make sure the editor shows
        // that version (not an older copy held in this browser), once per amendment.
        const amendedAt = row.claude_amended_at as string | null
        if (amendedAt) {
          const seenKey = `claude-amend-seen:${id}`
          if (localStorage.getItem(seenKey) !== amendedAt && Array.isArray(row.blocks)) {
            localStorage.setItem(seenKey, amendedAt)
            if (JSON.stringify(row.blocks) !== JSON.stringify(worksheetRef.current.blocks)) {
              dispatch({ type: 'LOAD_WORKSHEET', worksheet: { ...worksheetRef.current, blocks: row.blocks as Block[] } })
            }
          }
          supabase.from('worksheet_versions').select('id, note').eq('worksheet_id', id)
            .order('created_at', { ascending: false }).limit(1).maybeSingle()
            .then(({ data: v }) => {
              if (!cancelled) setAmend({ worksheetId: id, note: (v?.note as string) ?? null, versionId: (v?.id as string) ?? null })
            })
        } else {
          setAmend(null)
        }

        if (row.source === 'mcp' && row.needs_review) {
          reviewBaselineRef.current = JSON.stringify(worksheetRef.current.blocks)
          setReview({ worksheetId: id, createdAt: (row.created_at as string) ?? new Date().toISOString(), showDialog: !row.first_opened_at })
          if (!row.first_opened_at) {
            supabase.from('worksheets').update({ first_opened_at: new Date().toISOString() }).eq('id', id).then(() => {})
          }
        }
      })
    return () => { cancelled = true }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [worksheet.id, reloadTick])

  // Coming back from Claude: pick up its replies and any amendment.
  useEffect(() => {
    if (!canComment) return
    const onFocus = () => { setReloadTick(t => t + 1); reloadComments() }
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [canComment, reloadComments])

  async function undoAmend() {
    if (!amend) return
    setAmendBusy(true)
    try {
      if (amend.versionId) {
        const { data: v } = await supabase.from('worksheet_versions').select('blocks, original_blocks').eq('id', amend.versionId).maybeSingle()
        if (v && Array.isArray(v.blocks)) {
          if (Array.isArray(v.original_blocks)) {
            originalBlocksRef.current = v.original_blocks as Block[]
            await supabase.from('worksheets').update({ original_blocks: v.original_blocks }).eq('id', amend.worksheetId)
          }
          dispatch({ type: 'LOAD_WORKSHEET', worksheet: { ...worksheetRef.current, blocks: v.blocks as Block[] } })
          await supabase.from('worksheet_versions').delete().eq('id', amend.versionId)
        }
      }
      await supabase.from('worksheets').update({ claude_amended_at: null }).eq('id', amend.worksheetId)
      setAmend(null)
    } finally {
      setAmendBusy(false)
    }
  }

  async function keepAmend() {
    if (!amend) return
    setAmend(null)
    await supabase.from('worksheets').update({ claude_amended_at: null }).eq('id', amend.worksheetId)
  }

  function handleOpen(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result as string) as Worksheet
        if (parsed.id && Array.isArray(parsed.blocks)) {
          dispatch({ type: 'LOAD_WORKSHEET', worksheet: parsed })
          setSelectedId(null)
        }
      } catch {}
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  function handleAttach(blockId: string, questionId: string) {
    const dragged = worksheet.blocks.find(b => b.id === blockId)
    const target = worksheet.blocks.find(b => b.id === questionId) as { attachedDataId?: string | null; attachedDataIds?: string[] | null } | undefined
    if (!dragged || !target) return
    if (dragged.type === 'figure') {
      dispatch({ type: 'UPDATE_BLOCK', id: questionId, updates: { attachedFigureId: blockId } as Partial<typeof dragged> })
    } else if (dragged.type === 'data') {
      if (target.attachedDataIds?.length) {
        dispatch({ type: 'UPDATE_BLOCK', id: questionId, updates: { attachedDataIds: [...target.attachedDataIds, blockId] } as Partial<typeof dragged> })
      } else if (target.attachedDataId) {
        dispatch({ type: 'UPDATE_BLOCK', id: questionId, updates: { attachedDataIds: [target.attachedDataId, blockId], attachedDataId: null } as Partial<typeof dragged> })
      } else {
        dispatch({ type: 'UPDATE_BLOCK', id: questionId, updates: { attachedDataId: blockId } as Partial<typeof dragged> })
      }
    }
  }

  function handleDownloadJSON() {
    const json = JSON.stringify(worksheet, null, 2)
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    const header = worksheet.blocks.find(b => b.type === 'header')
    const title = header && 'title' in header ? (header.title as string) : 'worksheet'
    a.download = `${title.toLowerCase().replace(/\s+/g, '-') || 'worksheet'}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  async function handleShare() {
    if (!worksheet.id) return
    await enableShare(worksheet.id)
    const url = `${window.location.origin}/share/${worksheet.id}`
    await navigator.clipboard.writeText(url)
    setShareToast('copied')
    setTimeout(() => setShareToast('idle'), 2500)
  }

  async function handleConfirmQuiz(
    questions: { id: string; text: string; options: string[] }[],
    questionCount: number,
    versionCount: number,
  ) {
    if (!worksheet.id) return
    setSavingQuiz(true)
    try {
      const header = worksheet.blocks.find(b => b.type === 'header') as Record<string, string> | undefined
      const quizTitle = `${header?.title || 'Untitled'} — Follow-up Quiz`
      const quiz = await saveQuiz(worksheet.id, quizTitle, questions, questionCount, versionCount)
      setShowQuizModal(false)
      if (quiz) navigate(`/quiz/${quiz.id}`)
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to save quiz')
    } finally {
      setSavingQuiz(false)
    }
  }

  const existingQuiz = worksheet.id ? getByWorksheetId(worksheet.id) : undefined
  const activeReview = review && review.worksheetId === worksheet.id ? review : null
  const activeAmend = amend && amend.worksheetId === worksheet.id ? amend : null
  const openCommentCount = comments.filter(c => c.status === 'open').length
  // Comments take the editor's place so the sheet keeps its full width
  const editorCollapsed = showComments && canComment && !!profile && !!worksheet.id

  // A sheet in the public library takes its diagrams into the diagram library too
  // (diagrams Claude draws through the connector have no library row until then).
  async function shareDiagramsToLibrary() {
    if (!profile) return
    const shared = await shareSheetDiagrams(profile.id, worksheet.blocks).catch(() => new Map<string, string>())
    for (const [id, libraryId] of shared) {
      const fig = worksheet.blocks.find(b => b.id === id)
      if (fig?.type === 'figure' && fig.diagram) {
        dispatch({ type: 'UPDATE_BLOCK', id, updates: { diagram: { ...fig.diagram, libraryId } } })
      }
    }
  }

  const saveLabel =
    saveStatus === 'saving' ? '● Saving…' :
    saveStatus === 'error'  ? '⚠ Failed' :
    '✓ Saved'

  const topbarActions = (
    <>
      <div className="mode-toggle">
        <button
          className={`mode-toggle-btn${mode === 'worksheet' ? ' mode-toggle-btn--active' : ''}`}
          onClick={() => setMode('worksheet')}
        >Worksheet</button>
        <button
          className={`mode-toggle-btn${mode === 'markscheme' ? ' mode-toggle-btn--active' : ''}`}
          onClick={() => setMode('markscheme')}
        >Mark Scheme</button>
      </div>

      <span className={`editor-save-status editor-save-status--${saveStatus}`}>
        {saveLabel}
      </span>

      <button
        className="btn-topbar btn-topbar--share"
        onClick={handleShare}
        title="Copy a shareable link to this worksheet"
      >
        {shareToast === 'copied' ? '✓ Link copied!' : '↗ Share'}
      </button>

      {existingQuiz ? (
        <button
          className="btn-topbar btn-topbar--quiz"
          onClick={() => navigate(`/quiz/${existingQuiz.id}`)}
          title="View follow-up quiz"
        >
          ✦ Follow-up Quiz
        </button>
      ) : (
        <button
          className="btn-topbar btn-topbar--quiz"
          onClick={() => setShowQuizModal(true)}
          title="Generate a multiple choice follow-up quiz"
        >
          + Quiz
        </button>
      )}

      {canComment && (
        <button
          className={`btn-topbar${showComments ? ' btn-topbar--active' : ''}`}
          onClick={() => setShowComments(v => !v)}
          title="Leave comments for Claude to act on"
        >
          Comments{openCommentCount ? ` (${openCommentCount})` : ''}
        </button>
      )}

      <button
        className="btn-topbar"
        onClick={() => setShowRateModal(true)}
        title="Rate and annotate this worksheet"
      >
        {sheetRating ? `${'★'.repeat(sheetRating)} Rate` : '☆ Rate'}
      </button>

      <button
        className={`btn-topbar${worksheet.showLines === false ? ' btn-topbar--active' : ''}`}
        onClick={() => dispatch({ type: 'TOGGLE_LINES' })}
        title="Toggle answer lines"
      >
        {worksheet.showLines === false ? 'Show lines' : 'Hide lines'}
      </button>

      <button
        className="btn-topbar"
        onClick={() => setTutorialOpen(true)}
        title="Show tutorial"
      >
        ? Tutorial
      </button>

      {profile?.is_admin && (
        <>
          <button className="btn-topbar" onClick={() => openRef.current?.click()} title="Open a saved worksheet (.json)">
            Open JSON
          </button>
          <button className="btn-topbar" onClick={handleDownloadJSON} title="Download as JSON">
            Export JSON
          </button>
        </>
      )}
      <input ref={openRef} type="file" accept=".json,application/json" style={{ display: 'none' }} onChange={handleOpen} />

      <button
        className="btn-download"
        onClick={() => {
          const existingEntry = entries.find(en => en.id === worksheet.id)
          const alreadyDecided = existingEntry && (existingEntry.is_public || existingEntry.publish_opt_out)
          // Don't offer the public library until a sheet from Claude has been reviewed
          if (!alreadyDecided && !activeReview) {
            setShowPublishModal(true)
          } else {
            // Public sheets published before diagrams were shared automatically catch up here
            if (existingEntry?.is_public) shareDiagramsToLibrary()
            handlePrint()
          }
        }}
      >
        Print / Save PDF
      </button>
    </>
  )

  return (
    <div className="editor-layout">
      <Topbar actions={topbarActions} />
      {activeReview && !activeReview.showDialog && <ClaudeReviewBar onApprove={() => markReviewed(activeReview.worksheetId)} />}
      {activeAmend && <ClaudeAmendBar note={activeAmend.note} busy={amendBusy} onUndo={undoAmend} onKeep={keepAmend} />}
      {activeReview?.showDialog && (() => {
        const h = worksheet.blocks.find(b => b.type === 'header') as HeaderBlock | undefined
        return (
          <ClaudeReviewDialog
            createdAt={activeReview.createdAt}
            specLabel={describeSpecPoint(h?.qualification, h?.examBoard, h?.specPoint)}
            hasFigures={worksheet.blocks.some(b => b.type === 'figure')}
            onApprove={() => markReviewed(activeReview.worksheetId)}
            onStart={() => setReview(r => r && { ...r, showDialog: false })}
          />
        )
      })()}
      <div className={`editor-workspace editor-workspace--mobile-${mobilePane}`}>
        {editorCollapsed && (
          <button
            type="button"
            className="panel-editor-rail"
            onClick={() => setShowComments(false)}
            title="Show the editor (closes comments)"
          >
            <span className="panel-editor-rail__icon" aria-hidden>›</span>
            <span className="panel-editor-rail__label">Show editor</span>
          </button>
        )}
        <aside className={`panel-editor${editorCollapsed ? ' panel-editor--collapsed' : ''}`}>
          <Editor
            worksheet={worksheet}
            dispatch={dispatch}
            selectedId={selectedId}
            onSelect={setSelectedId}
            worksheetId={worksheet.id}
            profileId={profile?.id}
          />
        </aside>
        <div className="preview-shell">
          {isExam && (
            <ExamMarksNav blocks={worksheet.blocks} selectedId={selectedId} onSelect={setSelectedId} />
          )}
          <main className={`panel-preview${isExam ? ' panel-preview--with-nav' : ''}`}>
            <WorksheetPreview
              worksheet={worksheet}
              selectedId={selectedId}
              onSelect={selectFromPage}
              onAttach={handleAttach}
              mode={mode}
            />
          </main>
        </div>
        {showComments && canComment && profile && worksheet.id && (
          <SheetCommentsPanel
            worksheetId={worksheet.id}
            profileId={profile.id}
            blocks={worksheet.blocks}
            selectedId={selectedId}
            comments={comments}
            onChanged={reloadComments}
            onSelectBlock={setSelectedId}
            onClose={() => setShowComments(false)}
          />
        )}
      </div>

      <nav className="editor-mobile-tabs" aria-label="Switch view">
        <button
          type="button"
          className={`editor-mobile-tab${mobilePane === 'page' ? ' editor-mobile-tab--active' : ''}`}
          onClick={() => setMobilePane('page')}
        >
          Page
        </button>
        <button
          type="button"
          className={`editor-mobile-tab${mobilePane === 'edit' ? ' editor-mobile-tab--active' : ''}`}
          onClick={() => setMobilePane('edit')}
        >
          Edit
        </button>
      </nav>

      {/* Off-screen on screen; visible in react-to-print iframe (screen media doesn't apply there) */}
      <div ref={printRef} className="print-only">
        <WorksheetPreview worksheet={worksheet} mode="worksheet" />
        <WorksheetPreview worksheet={worksheet} mode="markscheme" />
      </div>
      {showRateModal && (
        <SheetRateModal
          worksheetTitle={worksheetTitle}
          initialRating={sheetRating}
          initialAnnotation={sheetAnnotation}
          onSave={async (rating, annotation) => {
            if (!isConfigured) return
            await supabase
              .from('worksheets')
              .update({ rating, annotation })
              .eq('id', worksheet.id)
            setSheetRating(rating)
            setSheetAnnotation(annotation)
          }}
          onClose={() => setShowRateModal(false)}
        />
      )}
      {showNudge && (
        <AnnotateNudge
          onAddNote={() => { setShowNudge(false); setShowRateModal(true) }}
          onDismiss={() => setShowNudge(false)}
        />
      )}
      {showPublishModal && (
        <PublishExportModal
          authorName={profile?.name ?? 'Teacher'}
          onDecide={async choice => {
            setShowPublishModal(false)
            await publish(worksheet.id, choice)
            if (choice !== 'opt_out') await shareDiagramsToLibrary()
            handlePrint()
          }}
        />
      )}

      <TutorialWizard
        open={tutorialOpen}
        onClose={() => {
          localStorage.setItem(TUTORIAL_KEY, '1')
          setTutorialOpen(false)
        }}
      />

      {showQuizModal && (
        <MCQuizModal
          worksheet={worksheet}
          saving={savingQuiz}
          onConfirm={handleConfirmQuiz}
          onClose={() => setShowQuizModal(false)}
        />
      )}
    </div>
  )
}
