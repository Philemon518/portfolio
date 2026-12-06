import { useCallback, useEffect, useRef, type RefObject } from 'react'
import { createAdaptivePointer } from './smoothing'
import { createGestureEngine } from './gestures'
import { LM, type Landmark } from './landmarks'
import { HAND_SCREEN_MAP_SPAN, landmarkTipToScreen } from './screenMapping'
import { usePointerStore } from '../stores/pointerStore'
import { acquireHandResources } from './acquireHandResources'
import { createHandTracker } from './tracker'

export type HandHudPayload = {
  landmarks: Landmark[] | undefined
  videoWidth: number
  videoHeight: number
  cameraHz: number
  trackingHz: number
}

type HandCallbacks = {
  onHud?: (p: HandHudPayload) => void
  onSyntheticEvent?: (type: 'move' | 'primary', x: number, y: number) => void
  onFistBack?: () => void
  onLost?: () => void
  onError?: (error: unknown) => void
}

export function useHandPipeline(videoRef: RefObject<HTMLVideoElement | null>, callbacks: HandCallbacks) {
  const cleanup = useRef<(() => void) | null>(null)
  const cbRef = useRef(callbacks)
  cbRef.current = callbacks

  const stop = useCallback(() => {
    cleanup.current?.()
    cleanup.current = null
  }, [])

  const start = useCallback(async () => {
    const video = videoRef.current
    if (!video) return
    stop()
    const controller = new AbortController()
    const { signal } = controller
    const pointer = createAdaptivePointer()
    const gestures = createGestureEngine()
    let stream: MediaStream | undefined
    let tracker: Awaited<ReturnType<typeof createHandTracker>> | undefined
    let renderId = 0
    let captureId = 0
    const hasFrameCallback = typeof video.requestVideoFrameCallback === 'function'
    cleanup.current = () => {
      controller.abort()
      cancelAnimationFrame(renderId)
      if (hasFrameCallback) video.cancelVideoFrameCallback(captureId)
      else cancelAnimationFrame(captureId)
      tracker?.close()
      stream?.getTracks().forEach((track) => track.stop())
      video.pause()
      video.srcObject = null
      usePointerStore.getState().setVisible(false)
      cbRef.current.onLost?.()
    }

    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera access is unavailable')
      const resources = await acquireHandResources({
        getStream: () => navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 60, max: 120 } },
          audio: false,
        }),
        createTracker: () => createHandTracker(signal),
        isCurrent: () => !signal.aborted,
        onStream: (owned) => { stream = owned },
      })
      if (!resources || signal.aborted) return
      tracker = resources.tracker
      video.srcObject = resources.stream
      await video.play()
      if (signal.aborted) return
    } catch (error) {
      if (signal.aborted) return
      stop()
      throw error
    }

    const cameraHz = stream?.getVideoTracks()[0]?.getSettings().frameRate ?? 0
    let lastCameraTime = -1
    let lastSeen = -Infinity
    let tracking = false
    let frozen = false
    let busy = false
    let replacedTracker = false
    let trackingHz = 0
    let samples = 0
    let metricStart = performance.now()

    const loseHand = () => {
      if (!tracking) return
      tracking = frozen = false
      pointer.reset()
      gestures.reset()
      usePointerStore.getState().setVisible(false)
      cbRef.current.onLost?.()
      cbRef.current.onHud?.({ landmarks: undefined, videoWidth: video.videoWidth, videoHeight: video.videoHeight, cameraHz, trackingHz })
    }

    const render = (now: number) => {
      if (signal.aborted) return
      if (now - lastSeen > 140) loseHand()
      if (tracking && !frozen) {
        const point = pointer.render(now)
        if (point) {
          const store = usePointerStore.getState()
          if (!store.visible || Math.hypot(point.x - store.clientX, point.y - store.clientY) >= 0.35) {
            store.setFromClient(point.x, point.y, 'hand')
            if (!store.visible) store.setVisible(true)
            cbRef.current.onSyntheticEvent?.('move', point.x, point.y)
          }
        }
      }
      renderId = requestAnimationFrame(render)
    }

    const processFrame = async (now: number) => {
      if (!tracker) return
      busy = true
      try {
        const result = await tracker.detect(video, now)
        if (signal.aborted) return
        const completed = performance.now()
        samples++
        if (completed - metricStart >= 1000) {
          trackingHz = Math.round(samples * 1000 / (completed - metricStart))
          metricStart = completed
          samples = 0
        }
        const landmarks = result.landmarks[0]
        cbRef.current.onHud?.({ landmarks, videoWidth: video.videoWidth, videoHeight: video.videoHeight, cameraHz, trackingHz })
        if (completed - now > 140) {
          loseHand()
          return
        }
        if (!landmarks) {
          return
        }
        lastSeen = completed
        tracking = true
        const gesture = gestures.tick(landmarks, now)
        frozen = gesture.freeze
        if (!frozen) {
          const anchor = landmarks[LM.MIDDLE_MCP]
          pointer.sample(landmarkTipToScreen(1 - anchor.x, anchor.y, window.innerWidth, window.innerHeight, HAND_SCREEN_MAP_SPAN), now)
        }
        const { clientX, clientY, visible } = usePointerStore.getState()
        if (visible && gesture.primaryClick) cbRef.current.onSyntheticEvent?.('primary', clientX, clientY)
        if (gesture.fistBack) cbRef.current.onFistBack?.()
        if (visible && gesture.scrollDy) {
          const target = document.elementFromPoint(clientX, clientY)
          const root = target?.closest<HTMLElement>('.project-explorer__main, [data-scroll-root]') ??
            document.querySelector<HTMLElement>('[data-scroll-root]')
          if (root) root.scrollTop += gesture.scrollDy
        }
      } catch (error) {
        if (signal.aborted) return
        loseHand()
        let failure = error
        if (!replacedTracker) {
          replacedTracker = true
          tracker.close()
          tracker = undefined
          try {
            const fallback = await createHandTracker(signal, false)
            if (signal.aborted) fallback.close()
            else tracker = fallback
            return
          } catch (fallbackError) {
            failure = fallbackError
          }
        }
        if (!signal.aborted) {
          stop()
          cbRef.current.onError?.(failure)
        }
      } finally {
        busy = false
      }
    }

    const capture = (now: number, cameraTime: number) => {
      if (signal.aborted) return
      scheduleCapture()
      if (video.readyState < 2 || cameraTime === lastCameraTime) return
      lastCameraTime = cameraTime
      if (!busy) void processFrame(now)
    }

    const scheduleCapture = () => {
      captureId = hasFrameCallback
        ? video.requestVideoFrameCallback((now, frame) => capture(now, frame.mediaTime))
        : requestAnimationFrame((now) => capture(now, video.currentTime))
    }

    usePointerStore.getState().setVisible(false)
    renderId = requestAnimationFrame(render)
    scheduleCapture()
  }, [stop, videoRef])

  useEffect(() => stop, [stop])
  return { start, stop }
}
