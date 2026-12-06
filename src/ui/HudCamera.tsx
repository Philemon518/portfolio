import { useCallback, useEffect, useRef, useState } from 'react'
import { HAND_CONNECTIONS } from '../hand/handConnections'
import { handErrorMessage } from '../hand/acquireHandResources'
import { useHandUiStore } from '../stores/handUiStore'
import { useHandPipeline, type HandHudPayload } from '../hand/useHandPipeline'

type Props = {
  onSynthetic: (type: 'move' | 'primary', x: number, y: number) => void
  onFistBack?: () => void
  onUseCursor: () => void
  onCameraError: (message: string) => void
}

export function HudCamera({ onSynthetic, onFistBack, onUseCursor, onCameraError }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const overlayRef = useRef<HTMLCanvasElement>(null)
  const showSkeleton = useHandUiStore((s) => s.showSkeleton)
  const setShowSkeleton = useHandUiStore((s) => s.setShowSkeleton)

  const [status, setStatus] = useState('Starting camera and tracker…')
  const hud = useRef<HandHudPayload>()
  const draw = useCallback((payload?: HandHudPayload) => {
    const video = videoRef.current
    const canvas = overlayRef.current
    if (!video || !canvas) return
    const width = video.clientWidth || 160
    const height = video.clientHeight || 120
    if (canvas.width !== width) canvas.width = width
    if (canvas.height !== height) canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, width, height)
    if (!showSkeleton || !payload?.landmarks || !payload.videoWidth || !payload.videoHeight) return

    const scale = Math.max(width / payload.videoWidth, height / payload.videoHeight)
    const imageWidth = payload.videoWidth * scale
    const imageHeight = payload.videoHeight * scale
    const point = ({ x, y }: { x: number; y: number }) => [
      (1 - x) * imageWidth + (width - imageWidth) / 2,
      y * imageHeight + (height - imageHeight) / 2,
    ] as const

    ctx.strokeStyle = '#7dd3fc'
    ctx.lineWidth = 1.6
    ctx.beginPath()
    for (const [a, b] of HAND_CONNECTIONS) {
      ctx.moveTo(...point(payload.landmarks[a]))
      ctx.lineTo(...point(payload.landmarks[b]))
    }
    ctx.stroke()

    ctx.fillStyle = '#dbefff'
    ctx.beginPath()
    for (const landmark of payload.landmarks) {
      const [x, y] = point(landmark)
      ctx.moveTo(x + 2, y)
      ctx.arc(x, y, 2, 0, Math.PI * 2)
    }
    ctx.fill()
  }, [showSkeleton])

  useEffect(() => draw(hud.current), [draw])

  const { start, stop } = useHandPipeline(videoRef, {
    onHud: (payload) => {
      hud.current = payload
      draw(payload)
      const rate = payload.trackingHz ? ` · ${payload.trackingHz} Hz tracking` : ''
      const camera = payload.cameraHz ? `Camera ${Math.round(payload.cameraHz)} fps${rate}` : rate.slice(3)
      setStatus(`${payload.landmarks ? 'Tracking hand' : 'Show one open hand'}${camera ? ` · ${camera}` : ''}`)
    },
    onSyntheticEvent: onSynthetic,
    onFistBack,
    onLost: () => draw(),
    onError: (failure) => onCameraError(handErrorMessage(failure)),
  })

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        await start()
      } catch (e) {
        if (!cancelled) {
          onCameraError(handErrorMessage(e))
        }
      }
    })()
    return () => {
      cancelled = true
      stop()
    }
  }, [start, stop, onCameraError])

  return (
    <div
      className="hud-camera-panel"
      style={{
        display: 'flex',
        gap: 10,
        alignItems: 'stretch',
        padding: 10,
        borderRadius: 12,
        border: '1px solid rgba(255,255,255,0.1)',
        background: 'rgba(12,14,22,0.88)',
        backdropFilter: 'blur(10px)',
        maxWidth: 360,
      }}
    >
      <div style={{ position: 'relative', width: 160, height: 120, borderRadius: 8, overflow: 'hidden' }}>
        <video
          ref={videoRef}
          muted
          playsInline
          autoPlay
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: 'scaleX(-1)',
            background: '#111',
          }}
        />
        {/* No scaleX here: video is mirrored; skeleton uses (1-x) so it matches the preview once. */}
        <canvas
          ref={overlayRef}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
          }}
        />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 120, justifyContent: 'center' }}>
        <button
          type="button"
          className="hud-funway-btn clickable-hover"
          onClick={onUseCursor}
          title="Turn off the camera and explore the garage with your cursor"
        >
          Use Cursor
        </button>
        <label
          className="clickable-hover"
          style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#c8d0e0' }}
        >
          <input
            type="checkbox"
            checked={showSkeleton}
            onChange={(e) => setShowSkeleton(e.target.checked)}
          />
          Detection lines
        </label>
        <span style={{ fontSize: 11, color: '#c8d0e0', maxWidth: 165 }}>{status}</span>
      </div>
    </div>
  )
}
