import { useEffect, useRef, useState } from 'react'
import { readFrame, project, type Box, type Homography, type SheetRead } from '../../utils/omr/reader'
import { BUBBLE_R, LETTERS, bubbleCentre, type SheetCode } from '../../utils/omr/layout'
import { SheetTracker } from '../../utils/omr/tracker'
import type { MCQuizVersion } from '../../types/mcQuiz'

const LONG_SIDE = 1280      // frames are shrunk to this before reading
const OVERLAY_HOLD_MS = 400 // keep the ticks up through the odd missed frame

const GREEN = '#16a34a', RED = '#dc2626', AMBER = '#f59e0b'

/** Draws ticks, crosses and right answers over the sheet, in frame pixels. */
function drawMarks(ctx: CanvasRenderingContext2D, read: SheetRead, h: Homography, version: MCQuizVersion) {
  ctx.lineCap = 'round'
  read.answers.forEach((a, q) => {
    const key = LETTERS.indexOf(version.answerKey[q])
    const right = a.value === version.answerKey[q]
    const ring = (option: number, colour: string) => {
      const c = bubbleCentre(q, option)
      ctx.beginPath()
      for (let i = 0; i <= 24; i++) {
        const p = project(h, { x: c.x + Math.cos(i * Math.PI / 12) * BUBBLE_R * 1.3, y: c.y + Math.sin(i * Math.PI / 12) * BUBBLE_R * 1.3 })
        if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y)
      }
      ctx.strokeStyle = colour
      ctx.stroke()
    }
    const path = (option: number, points: [number, number][], colour: string) => {
      const c = bubbleCentre(q, option)
      ctx.beginPath()
      points.forEach(([x, y], i) => {
        const p = project(h, { x: c.x + x * BUBBLE_R, y: c.y + y * BUBBLE_R })
        if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y)
      })
      ctx.strokeStyle = colour
      ctx.stroke()
    }
    const a0 = project(h, bubbleCentre(q, 0)), a1 = project(h, bubbleCentre(q, 1))
    ctx.lineWidth = Math.max(3, Math.hypot(a1.x - a0.x, a1.y - a0.y) * 0.09)

    if (right) {
      ring(key, a.check ? AMBER : GREEN)
      // The tick sits to the right of D so it never hides the pupil's answer
      path(3, [[1.7, 0], [2.15, 0.6], [3, -0.8]], GREEN)
    } else {
      for (const letter of a.value) {
        path(LETTERS.indexOf(letter), [[-0.8, -0.8], [0.8, 0.8]], RED)
        path(LETTERS.indexOf(letter), [[0.8, -0.8], [-0.8, 0.8]], RED)
      }
      ring(key, a.check ? AMBER : GREEN)
    }
  })
}

export function LiveMarker({ paused, versionFor, onRead, onOldSheet, onNoCamera }: {
  paused: boolean
  /** The version a code refers to, or null while its quiz loads or if it can't be found. */
  versionFor: (code: SheetCode) => MCQuizVersion | null
  onRead: (read: SheetRead, repeat: boolean) => void
  onOldSheet: (code: SheetCode) => void
  onNoCamera: (reason: string) => void
}) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const overlayRef = useRef<HTMLCanvasElement>(null)
  const [hint, setHint] = useState('Starting camera…')
  // The frame loop outlives renders, so it reads the latest props through a ref
  const props = useRef({ paused, versionFor, onRead, onOldSheet, onNoCamera })
  useEffect(() => { props.current = { paused, versionFor, onRead, onOldSheet, onNoCamera } })

  useEffect(() => {
    let stopped = false
    let stream: MediaStream | null = null
    let timer: ReturnType<typeof setTimeout> | undefined
    let wakeLock: WakeLockSentinel | null = null
    const video = videoRef.current!
    const overlay = overlayRef.current!
    const frame = document.createElement('canvas')
    const fctx = frame.getContext('2d', { willReadFrequently: true })!
    const octx = overlay.getContext('2d')!
    const tracker = new SheetTracker()
    let near: Box | null = null
    let shownAt = 0

    function tick() {
      if (stopped) return
      const started = performance.now()
      if (video.readyState >= 2 && video.videoWidth && !props.current.paused && !document.hidden) {
        const scale = Math.min(1, LONG_SIDE / Math.max(video.videoWidth, video.videoHeight))
        const w = Math.round(video.videoWidth * scale), h = Math.round(video.videoHeight * scale)
        if (frame.width !== w || frame.height !== h) {
          frame.width = overlay.width = w
          frame.height = overlay.height = h
          near = null
        }
        fctx.drawImage(video, 0, 0, w, h)
        const { result, qrBox } = readFrame(
          fctx.getImageData(0, 0, w, h),
          code => props.current.versionFor(code)?.questionOrder.length ?? null,
          near,
        )
        near = qrBox
        const now = performance.now()
        const event = tracker.push(result, now)
        if (event.type !== 'none') props.current.onRead(event.read, event.type === 'repeat')

        if (result.kind === 'read' && tracker.isCurrent(result.read)) {
          octx.clearRect(0, 0, w, h)
          drawMarks(octx, result.read, result.read.h, props.current.versionFor(result.read.code)!)
          shownAt = now
          setHint('')
        } else if (now - shownAt > OVERLAY_HOLD_MS) {
          octx.clearRect(0, 0, w, h)
          if (result.kind === 'old-format') props.current.onOldSheet(result.code)
          setHint(
            result.kind === 'partial' ? (result.hint === 'closer' ? 'Move a little closer' : 'Get all four black corners in view')
              : result.kind === 'read' ? 'Hold still…'
              : result.kind === 'old-format' ? ''
              : 'Point at an answer sheet',
          )
        }
      }
      // Leave the phone some breathing space between frames
      timer = setTimeout(tick, Math.max(30, (performance.now() - started) * 0.3))
    }

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        props.current.onNoCamera('This browser can’t use the camera here.')
        return
      }
      try {
        const s = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        })
        if (stopped) { s.getTracks().forEach(t => t.stop()); return }
        stream = s
        video.srcObject = s
        await video.play()
        setHint('Point at an answer sheet')
        tick()
      } catch (err) {
        if (stopped) return
        const denied = err instanceof DOMException && err.name === 'NotAllowedError'
        props.current.onNoCamera(denied
          ? 'The camera is blocked. Allow camera access for this site in your browser settings, then reload.'
          : 'No camera could be started on this device.')
        return
      }
      // Stop the screen dimming part-way through a pile. Not supported everywhere, and not essential.
      try {
        const lock = await navigator.wakeLock?.request('screen')
        if (stopped) lock?.release()
        else wakeLock = lock ?? null
      } catch { /* marking works without it */ }
    }
    start()

    return () => {
      stopped = true
      clearTimeout(timer)
      stream?.getTracks().forEach(t => t.stop())
      wakeLock?.release().catch(() => {})
    }
  }, [])

  return (
    <div className="live-view">
      <video ref={videoRef} className="live-video" playsInline muted />
      <canvas ref={overlayRef} className="live-overlay" />
      {hint && !paused && <div className="live-hint">{hint}</div>}
    </div>
  )
}
