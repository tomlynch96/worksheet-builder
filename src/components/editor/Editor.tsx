import { useMemo, useState } from 'react'
import type { Worksheet, BlockType, HeaderBlock, FigureBlock } from '../../types/worksheet'
import type { WorksheetAction } from '../../hooks/useWorksheet'
import { BlockEditor } from './BlockEditor'
import { AddBlockMenu } from './AddBlockMenu'
import { AIDialog } from './AIDialog'
import { BlockAnnotateModal } from './BlockAnnotateModal'
import { ActiveEditorProvider } from './ActiveEditorContext'
import { RTEToolbar } from './RTEToolbar'
import { DiagramContextProvider, describeQuestion, questionUpdates } from './DiagramContext'
import { DiagramStudioModal, type DiagramStudioResult } from './DiagramStudioModal'
import { figureUpdatesForDiagram } from '../../utils/diagramSvg'
import { describeSpecPoint } from '../../data/qualifications'
import { generateBlock, generateVariation, generateWorkedExample, generateExtraPart } from '../../utils/generateWorksheet'
import './Editor.css'

const BLOCK_LABELS: Record<BlockType, string> = {
  header:             'Header',
  instructions:       'Instructions',
  question:           'Question',
  multiple_choice:    'Multiple Choice',
  worked_example:     'Worked Example',
  information:        'Information',
  match_them_up:      'Match Them Up',
  cloze:              'Cloze Activity',
  labelled_diagram:   'Labelled Diagram',
  order_steps:        'Order the Steps',
  figure:             'Figure',
  spacer:             'Spacer',
  data:               'Data / Graph',
  numerical_answers:  'Numerical Answers',
}

const BLOCK_COLORS: Record<BlockType, string> = {
  header:             '#1e3a5f',
  instructions:       '#0369a1',
  question:           '#16a34a',
  multiple_choice:    '#0891b2',
  worked_example:     '#c2410c',
  information:        '#b45309',
  match_them_up:      '#7c3aed',
  cloze:              '#db2777',
  labelled_diagram:   '#a21caf',
  order_steps:        '#4338ca',
  figure:             '#475569',
  spacer:             '#9ca3af',
  data:               '#0d9488',
  numerical_answers:  '#374151',
}

const ANNOTATABLE_TYPES = new Set([
  'question', 'multiple_choice', 'worked_example', 'information',
  'cloze', 'labelled_diagram', 'match_them_up', 'order_steps', 'figure', 'data',
])

interface Props {
  worksheet: Worksheet
  dispatch: React.Dispatch<WorksheetAction>
  selectedId: string | null
  onSelect: (id: string | null) => void
  worksheetId?: string
  profileId?: string
}

interface BlockAIState {
  prompt: string
  loading: boolean
  error: string | null
  withDiagram?: boolean
}

export function Editor({ worksheet, dispatch, selectedId, onSelect, worksheetId, profileId }: Props) {
  const { blocks } = worksheet
  const selectedBlock = blocks.find(b => b.id === selectedId) ?? null
  const selectedIdx = selectedBlock ? blocks.indexOf(selectedBlock) : -1
  const [showAIDialog, setShowAIDialog] = useState(false)
  const [blockAI, setBlockAI] = useState<BlockAIState | null>(null)
  const [addingVariation, setAddingVariation] = useState(false)
  const [addingWorkedEx, setAddingWorkedEx] = useState(false)
  const [showAnnotate, setShowAnnotate] = useState(false)
  // Diagram studio opened from the ✦ panel: for a figure, or for a question that asked for one
  const [diagramStudio, setDiagramStudio] = useState<{ request?: string } | null>(null)
  function isDataReferenced(id: string, excludeId?: string) {
    return blocks.some(b => {
      if (b.id === excludeId) return false
      if (b.type === 'question') {
        if (b.attachedDataId === id) return true
        if (b.parts.some(p => p.attachedDataId === id)) return true
      }
      if (b.type === 'data' && b.id !== id && b.graph.linkedDataId === id) return true
      return false
    })
  }

  function handleDelete() {
    if (!selectedBlock) return

    if (selectedBlock.type === 'question') {
      // Cascade-delete attached data blocks that have no other references
      const dataIds: string[] = []
      if (selectedBlock.attachedDataId) dataIds.push(selectedBlock.attachedDataId)
      selectedBlock.parts.forEach(p => { if (p.attachedDataId) dataIds.push(p.attachedDataId) })
      for (const dataId of dataIds) {
        if (!isDataReferenced(dataId, selectedBlock.id)) {
          dispatch({ type: 'DELETE_BLOCK', id: dataId })
        }
      }
    }

    dispatch({ type: 'DELETE_BLOCK', id: selectedBlock.id })
    onSelect(null)
  }

  const header = blocks.find(b => b.type === 'header') as HeaderBlock | undefined
  const worksheetContext = [
    header?.examBoard,
    header?.tier,
    header?.topic,
    describeSpecPoint(header?.qualification, header?.examBoard, header?.specPoint),
  ].filter(Boolean).join(' · ')

  const diagramCtx = useMemo(() => ({
    context: worksheetContext,
    topic: header?.topic,
    specPoint: header?.specPoint,
    examBoard: header?.examBoard,
    qualification: header?.qualification,
    profileId,
  }), [worksheetContext, header?.topic, header?.specPoint, header?.examBoard, header?.qualification, profileId])

  function openBlockAI() {
    if (selectedBlock?.type === 'figure') { setDiagramStudio({}); return }
    setBlockAI(a => a ? null : { prompt: '', loading: false, error: null })
  }

  async function applyDiagramStudio({ diagram, caption, question }: DiagramStudioResult) {
    if (!selectedBlock) return
    const figureUpdates = { ...await figureUpdatesForDiagram(diagram), ...(caption && { caption }) }
    if (selectedBlock.type === 'figure') {
      dispatch({ type: 'UPDATE_BLOCK', id: selectedBlock.id, updates: figureUpdates })
      return
    }
    if (selectedBlock.type !== 'question') return
    let figureId = selectedBlock.attachedFigureId
    if (figureId && blocks.some(b => b.id === figureId)) {
      dispatch({ type: 'UPDATE_BLOCK', id: figureId, updates: figureUpdates })
    } else {
      const figure: FigureBlock = { id: crypto.randomUUID(), type: 'figure', caption: '', size: 'medium', ...figureUpdates }
      figureId = figure.id
      dispatch({ type: 'ADD_BLOCK', block: figure, afterId: selectedBlock.id })
    }
    dispatch({
      type: 'UPDATE_BLOCK',
      id: selectedBlock.id,
      updates: { ...(question ? questionUpdates(question, diagram.variables) : {}), attachedFigureId: figureId },
    })
  }

  async function handleBlockAISubmit() {
    if (!selectedBlock || !blockAI?.prompt.trim()) return
    if (selectedBlock.type === 'question' && blockAI.withDiagram) {
      setDiagramStudio({ request: blockAI.prompt.trim() })
      setBlockAI(null)
      return
    }
    setBlockAI(s => s && { ...s, loading: true, error: null })
    try {
      const { block: generated, attachedBlocks } = await generateBlock({
        blockType: selectedBlock.type,
        context: worksheetContext,
        request: blockAI.prompt,
        currentBlock: selectedBlock,
        oakContext: worksheet.oakContext,
      })
      // Insert any attached data blocks (e.g. a data table/graph) before the current block
      for (const attached of attachedBlocks) {
        const idx = blocks.findIndex(b => b.id === selectedBlock.id)
        const afterId = idx > 0 ? blocks[idx - 1].id : undefined
        dispatch({ type: 'ADD_BLOCK', block: attached, afterId })
      }
      // Merge generated content into current block, preserving id and type
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      dispatch({ type: 'UPDATE_BLOCK', id: selectedBlock.id, updates: { ...(generated as any), id: selectedBlock.id, type: selectedBlock.type } })
      setBlockAI(null)
    } catch (err) {
      setBlockAI(s => s && { ...s, loading: false, error: err instanceof Error ? err.message : String(err) })
    }
  }

  async function handleAddVariation() {
    if (!selectedBlock) return
    setAddingVariation(true)
    try {
      if (selectedBlock.type === 'question' && selectedBlock.parts.length > 0) {
        // Multi-part question: add an extra sub-part rather than a whole new block
        const { parts } = await generateExtraPart(selectedBlock, worksheetContext, worksheet.oakContext)
        dispatch({ type: 'UPDATE_BLOCK', id: selectedBlock.id, updates: { parts } })
      } else {
        const varied = await generateVariation(selectedBlock, worksheetContext, worksheet.oakContext)
        dispatch({ type: 'ADD_BLOCK', block: varied, afterId: selectedBlock.id })
      }
    } catch (err) {
      console.error('Variation failed:', err)
    } finally {
      setAddingVariation(false)
    }
  }

  async function handleAddWorkedExample() {
    if (!selectedBlock) return
    setAddingWorkedEx(true)
    try {
      const we = await generateWorkedExample(selectedBlock, worksheetContext, worksheet.oakContext)
      // Find the index of the current block and insert the worked example just before it
      const idx = blocks.findIndex(b => b.id === selectedBlock.id)
      const afterId = idx > 0 ? blocks[idx - 1].id : undefined
      dispatch({ type: 'ADD_BLOCK', block: we, afterId })
    } catch (err) {
      console.error('Worked example failed:', err)
    } finally {
      setAddingWorkedEx(false)
    }
  }

  return (
    <DiagramContextProvider value={diagramCtx}>
    <ActiveEditorProvider>
      {selectedBlock && <RTEToolbar />}
      <div className="editor">
        {selectedBlock ? (
          <>
            <div
              className="editor-focused-header"
              style={{ '--block-color': BLOCK_COLORS[selectedBlock.type] } as React.CSSProperties}
            >
              <button
                type="button"
                className="editor-back-btn"
                onClick={() => { onSelect(null); setBlockAI(null) }}
                aria-label="Close editor"
              >
                ← Back
              </button>
              <span className="editor-focused-type">{BLOCK_LABELS[selectedBlock.type]}</span>
              <div className="editor-focused-controls">
                {selectedBlock.type !== 'labelled_diagram' && <button type="button" className="ctrl-btn ctrl-btn--ai" data-tutorial-id="ai-fill" onClick={openBlockAI} title={selectedBlock.type === 'figure' ? 'Generate a diagram with AI' : 'AI fill this block'} disabled={addingVariation || addingWorkedEx}>✦</button>}
                {selectedBlock.type !== 'labelled_diagram' && <button
                  type="button"
                  className="ctrl-btn ctrl-btn--vary"
                  data-tutorial-id="make-similar"
                  onClick={handleAddVariation}
                  disabled={addingVariation || addingWorkedEx || blockAI !== null}
                  title="Add another like this"
                >{addingVariation ? <span className="ctrl-spinner" /> : '↳'}</button>}
                {(selectedBlock.type === 'question' || selectedBlock.type === 'multiple_choice') && (
                  <button
                    type="button"
                    className="ctrl-btn ctrl-btn--we"
                    data-tutorial-id="add-worked-example"
                    onClick={handleAddWorkedExample}
                    disabled={addingVariation || addingWorkedEx || blockAI !== null}
                    title="Add worked example before this question"
                  >{addingWorkedEx ? <span className="ctrl-spinner" /> : 'WE'}</button>
                )}
                {worksheetId && profileId && ANNOTATABLE_TYPES.has(selectedBlock.type) && (
                  <button
                    type="button"
                    className="ctrl-btn ctrl-btn--annotate"
                    onClick={() => setShowAnnotate(true)}
                    title="Annotate this block"
                    disabled={addingVariation || addingWorkedEx}
                  >✎</button>
                )}
                <button type="button" className="ctrl-btn" disabled={selectedIdx === 0 || addingVariation || addingWorkedEx} onClick={() => dispatch({ type: 'MOVE_BLOCK', id: selectedBlock.id, direction: 'up' })} aria-label="Move up">↑</button>
                <button type="button" className="ctrl-btn" disabled={selectedIdx === blocks.length - 1 || addingVariation || addingWorkedEx} onClick={() => dispatch({ type: 'MOVE_BLOCK', id: selectedBlock.id, direction: 'down' })} aria-label="Move down">↓</button>
                <button type="button" className="ctrl-btn ctrl-btn--danger" onClick={handleDelete} aria-label="Delete block" disabled={addingVariation || addingWorkedEx}>×</button>
              </div>
            </div>

            {blockAI && (
              <div className="editor-block-ai">
                <textarea
                  className="editor-block-ai-input"
                  rows={2}
                  autoFocus
                  placeholder={`Describe what this ${BLOCK_LABELS[selectedBlock.type].toLowerCase()} should contain…`}
                  value={blockAI.prompt}
                  onChange={e => setBlockAI(s => s && { ...s, prompt: e.target.value })}
                  disabled={blockAI.loading}
                  onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleBlockAISubmit() }}
                />
                {selectedBlock.type === 'question' && (
                  <label className="editor-block-ai-diagram">
                    <input
                      type="checkbox"
                      checked={!!blockAI.withDiagram}
                      onChange={e => setBlockAI(s => s && { ...s, withDiagram: e.target.checked })}
                      disabled={blockAI.loading}
                    />
                    Include an AI diagram (opens the diagram studio)
                  </label>
                )}
                {blockAI.error && <p className="editor-block-ai-error">{blockAI.error}</p>}
                <div className="editor-block-ai-actions">
                  <span className="editor-block-ai-hint">⌘↵ to generate</span>
                  <button type="button" className="editor-block-ai-cancel" onClick={() => setBlockAI(null)} disabled={blockAI.loading}>Cancel</button>
                  <button
                    type="button"
                    className="editor-block-ai-submit"
                    onClick={handleBlockAISubmit}
                    disabled={!blockAI.prompt.trim() || blockAI.loading}
                  >
                    {blockAI.loading ? <><span className="editor-block-ai-spinner" /> Filling…</> : '✦ Fill block'}
                  </button>
                </div>
              </div>
            )}

            <div className="editor-focused-body">
              <BlockEditor block={selectedBlock} blocks={blocks} dispatch={dispatch} oakContext={worksheet.oakContext} />
            </div>
          </>
        ) : (
          <div className="editor-empty">
            <div className="editor-empty-icon">↗</div>
            <p className="editor-empty-text">Click any block in the preview to edit it</p>
          </div>
        )}

        <div className="editor-footer">
          <AddBlockMenu
            afterId={selectedId ?? undefined}
            dispatch={dispatch}
            onAdded={id => onSelect(id)}
            worksheetContext={worksheetContext}
          />
        </div>
      </div>

      {showAIDialog && (
        <AIDialog
          worksheet={worksheet}
          dispatch={dispatch}
          onClose={() => setShowAIDialog(false)}
        />
      )}

      {showAnnotate && selectedBlock && worksheetId && profileId && (
        <BlockAnnotateModal
          block={selectedBlock}
          worksheetId={worksheetId}
          profileId={profileId}
          onClose={() => setShowAnnotate(false)}
        />
      )}
      {diagramStudio && selectedBlock && (selectedBlock.type === 'figure' || selectedBlock.type === 'question') && (
        <DiagramStudioModal
          initial={selectedBlock.type === 'figure' ? selectedBlock.diagram : undefined}
          initialCaption={selectedBlock.type === 'figure' ? selectedBlock.caption : undefined}
          initialRequest={diagramStudio.request}
          questionMode={selectedBlock.type === 'question' ? 'on' : 'none'}
          questionContext={selectedBlock.type === 'question' ? describeQuestion(selectedBlock) : undefined}
          onApply={applyDiagramStudio}
          onClose={() => setDiagramStudio(null)}
        />
      )}
    </ActiveEditorProvider>
    </DiagramContextProvider>
  )
}
