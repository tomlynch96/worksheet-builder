import { useEffect, useMemo, useRef, useState } from 'react'
import type { Block, DiagramLabel, FigureBlock, LabelledDiagramBlock } from '../../../types/worksheet'
import type { WorksheetAction } from '../../../hooks/useWorksheet'
import { Field, CheckRow } from '../EditorPrimitives'
import { RichTextEditor } from '../RichTextEditor'
import { renderDiagram, sanitizeSvg, svgDataUrl } from '../../../utils/diagramSvg'
import { renderLabelledDiagram, plainLabel } from '../../../utils/labelledDiagram'

interface Props {
  block: LabelledDiagramBlock
  blocks: Block[]
  dispatch: React.Dispatch<WorksheetAction>
}

export function LabelledDiagramEditor({ block, blocks, dispatch }: Props) {
  const [svgDraft, setSvgDraft] = useState(block.svg)
  const [svgError, setSvgError] = useState<string | null>(null)
  const [showSource, setShowSource] = useState(false)
  // The label that the next click on the diagram moves; null adds a new label there.
  const [placingId, setPlacingId] = useState<string | null>(null)
  const textRefs = useRef<Record<string, HTMLInputElement | null>>({})
  const focusNext = useRef<string | null>(null)

  // Keep the source box in step when the SVG changes from elsewhere (upload, copy).
  const [syncedSvg, setSyncedSvg] = useState(block.svg)
  if (syncedSvg !== block.svg) { setSyncedSvg(block.svg); setSvgDraft(block.svg) }
  useEffect(() => {
    if (focusNext.current) { textRefs.current[focusNext.current]?.focus(); focusNext.current = null }
  })

  function update(updates: Partial<LabelledDiagramBlock>) {
    dispatch({ type: 'UPDATE_BLOCK', id: block.id, updates })
  }
  function updateLabel(id: string, updates: Partial<DiagramLabel>) {
    update({ labels: block.labels.map(l => l.id === id ? { ...l, ...updates } : l) })
  }
  function removeLabel(id: string) {
    update({ labels: block.labels.filter(l => l.id !== id) })
    if (placingId === id) setPlacingId(null)
  }

  function applySvg(raw: string) {
    if (!raw.trim()) { setSvgError(null); update({ svg: '' }); return }
    try {
      update({ svg: sanitizeSvg(raw) })
      setSvgError(null)
    } catch (e) {
      setSvgError(e instanceof Error ? e.message : String(e))
    }
  }

  function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    file.text().then(applySvg)
  }

  const sheetDiagrams = blocks.filter((b): b is FigureBlock => b.type === 'figure' && !!b.diagram)

  const rendered = useMemo(
    () => block.svg ? renderLabelledDiagram(block.svg, block.labels, 'answer') : null,
    [block.svg, block.labels],
  )

  function onDiagramClick(e: React.MouseEvent<HTMLImageElement>) {
    if (!rendered) return
    const rect = e.currentTarget.getBoundingClientRect()
    const { viewBox: vb } = rendered
    const x = Math.round(vb.x + ((e.clientX - rect.left) / rect.width) * vb.width)
    const y = Math.round(vb.y + ((e.clientY - rect.top) / rect.height) * vb.height)
    if (placingId) {
      updateLabel(placingId, { x, y })
      setPlacingId(null)
      return
    }
    const id = crypto.randomUUID()
    update({ labels: [...block.labels, { id, text: '', x, y }] })
    focusNext.current = id
  }

  const placing = block.labels.find(l => l.id === placingId)

  return (
    <div className="block-fields">
      <Field label="Heading">
        <RichTextEditor value={block.heading} onChange={heading => update({ heading })} placeholder="Label the diagram using the words in the box." multiline={false} />
      </Field>

      <div className="ld-source">
        <span className="ep-label">Diagram (drawn without its labels)</span>
        <div className="ld-source-actions">
          <label className="ep-list-add ld-upload">
            Upload SVG
            <input type="file" accept=".svg,image/svg+xml" onChange={onUpload} hidden />
          </label>
          {sheetDiagrams.length > 0 && (
            <select
              value=""
              onChange={e => {
                const fig = sheetDiagrams.find(f => f.id === e.target.value)
                if (fig?.diagram) applySvg(renderDiagram(fig.diagram.template, fig.diagram.variables))
              }}
            >
              <option value="">Copy a diagram from this sheet…</option>
              {sheetDiagrams.map(f => <option key={f.id} value={f.id}>{plainLabel(f.caption) || 'Figure'}</option>)}
            </select>
          )}
          <button type="button" className="ep-list-add" onClick={() => setShowSource(v => !v)}>
            {showSource ? 'Hide SVG source' : 'Paste or edit SVG'}
          </button>
        </div>
        {showSource && (
          <textarea
            rows={6}
            className="ld-source-text"
            value={svgDraft}
            onChange={e => setSvgDraft(e.target.value)}
            onBlur={() => { if (svgDraft !== block.svg) applySvg(svgDraft) }}
            placeholder={'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400">…</svg>'}
          />
        )}
        {svgError && <p className="ld-error">{svgError}</p>}
      </div>

      {rendered && (
        <div className="ld-canvas">
          <p className="ep-hint">
            {placing
              ? <>Click the diagram to move <strong>{plainLabel(placing.text) || 'this label'}</strong>.</>
              : 'Click the diagram to add a label there. Pupils see an empty box; the mark scheme shows the label.'}
          </p>
          <img
            src={svgDataUrl(rendered.svg)}
            alt="Diagram with labels"
            className={`ld-canvas-img${placing ? ' ld-canvas-img--placing' : ''}`}
            onClick={onDiagramClick}
          />
        </div>
      )}

      {block.labels.length > 0 && (
        <div className="ep-list-editor">
          {block.labels.map((l, i) => (
            <div key={l.id} className={`ep-list-row ld-label-row${placingId === l.id ? ' ld-label-row--placing' : ''}`}>
              <input
                ref={el => { textRefs.current[l.id] = el }}
                value={l.text}
                onChange={e => updateLabel(l.id, { text: e.target.value })}
                placeholder={`Label ${i + 1}`}
              />
              <select
                value={l.anchor ?? 'middle'}
                onChange={e => updateLabel(l.id, { anchor: e.target.value as DiagramLabel['anchor'] })}
                title="Which side of the box sits on the point"
              >
                <option value="middle">Centred</option>
                <option value="start">Box to the right</option>
                <option value="end">Box to the left</option>
              </select>
              <button
                type="button"
                className="ep-list-add ld-move"
                onClick={() => setPlacingId(id => id === l.id ? null : l.id)}
              >
                {placingId === l.id ? 'Cancel' : 'Move'}
              </button>
              <button type="button" className="ep-list-remove" onClick={() => removeLabel(l.id)} aria-label="Remove label">×</button>
            </div>
          ))}
        </div>
      )}

      <CheckRow label="Show label bank" checked={block.showLabelBank} onChange={v => update({ showLabelBank: v })} />
      <Field label="Size">
        <select value={block.size} onChange={e => update({ size: e.target.value as LabelledDiagramBlock['size'] })}>
          <option value="small">Small</option>
          <option value="medium">Medium</option>
          <option value="large">Large</option>
        </select>
      </Field>
      <Field label="Caption (optional)">
        <input value={block.caption ?? ''} onChange={e => update({ caption: e.target.value })} placeholder="Figure 1" />
      </Field>
    </div>
  )
}
