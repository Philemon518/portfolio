import type { HandLandmarkerResult } from '@mediapipe/tasks-vision'

type Tracker = {
  detect: (video: HTMLVideoElement, timestamp: number) => Promise<HandLandmarkerResult>
  close: () => void
}

function createWorkerTracker(signal: AbortSignal): Promise<Tracker> {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted()
    const worker = new Worker(`${import.meta.env.BASE_URL}hand-tracker-worker.js`)
    let pending: { resolve: (result: HandLandmarkerResult) => void; reject: (error: Error) => void } | null = null
    let closed = false
    let frameTimeout = 0
    const close = () => {
      if (closed) return
      closed = true
      clearTimeout(timeout)
      clearTimeout(frameTimeout)
      signal.removeEventListener('abort', onAbort)
      worker.terminate()
      pending?.reject(new Error('Tracker closed'))
      pending = null
    }
    const fail = (error: Error) => {
      pending?.reject(error)
      close()
      reject(error)
    }
    const onAbort = () => fail(new Error('Tracker cancelled'))
    const timeout = window.setTimeout(() => fail(new Error('Worker setup timed out')), 12000)
    signal.addEventListener('abort', onAbort, { once: true })
    worker.onerror = () => fail(new Error('Hand tracking worker failed'))
    worker.onmessage = ({ data }) => {
      if (data.type === 'error') {
        fail(new Error(data.message))
      } else if (data.type === 'ready') {
        clearTimeout(timeout)
        resolve({
          async detect(video, timestamp) {
            if (closed || pending) throw new Error('Tracker is unavailable')
            const width = Math.min(640, video.videoWidth)
            const height = Math.max(1, Math.round(video.videoHeight * width / video.videoWidth))
            const frame = await createImageBitmap(video, { resizeWidth: width, resizeHeight: height })
            if (closed) {
              frame.close()
              throw new Error('Tracker closed')
            }
            return new Promise((resolveFrame, rejectFrame) => {
              pending = { resolve: resolveFrame, reject: rejectFrame }
              try {
                worker.postMessage({ type: 'frame', frame, timestamp }, [frame])
                frameTimeout = window.setTimeout(() => fail(new Error('Camera frame timed out')), 1500)
              } catch (error) {
                frame.close()
                pending = null
                rejectFrame(error)
              }
            })
          },
          close,
        })
      } else if (data.type === 'result') {
        clearTimeout(frameTimeout)
        const callback = pending
        pending = null
        callback?.resolve(data.result)
      }
    }
  })
}

export async function createHandTracker(signal: AbortSignal, preferWorker = true): Promise<Tracker> {
  if (preferWorker && typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined' && typeof createImageBitmap === 'function') {
    try {
      return await createWorkerTracker(signal)
    } catch {
      signal.throwIfAborted()
    }
  }

  const [{ HandLandmarker }, { getVisionWasm, getHandModelWarmPromise }] = await Promise.all([
    import('@mediapipe/tasks-vision'),
    import('./preloadHandLandmarker'),
  ])
  const [wasm, model] = await Promise.all([getVisionWasm(), getHandModelWarmPromise()])
  signal.throwIfAborted()
  const create = (delegate: 'GPU' | 'CPU') => HandLandmarker.createFromOptions(wasm, {
    baseOptions: {
      ...(model?.byteLength ? { modelAssetBuffer: new Uint8Array(model) } : { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task' }),
      delegate,
    },
    runningMode: 'VIDEO',
    numHands: 1,
  })
  let tracker
  try {
    tracker = await create('GPU')
  } catch {
    signal.throwIfAborted()
    tracker = await create('CPU')
  }
  return {
    detect: async (video, timestamp) => tracker.detectForVideo(video, timestamp),
    close: () => tracker.close(),
  }
}
