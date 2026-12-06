/* global self */
let tracker;

async function initialize() {
  const base = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21';
  const { FilesetResolver, HandLandmarker } = await import(base + '/vision_bundle.mjs');
  const wasm = await FilesetResolver.forVisionTasks(base + '/wasm');
  const create = (delegate) => HandLandmarker.createFromOptions(wasm, {
    baseOptions: {
      delegate,
      modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
    },
    canvas: new OffscreenCanvas(1, 1),
    runningMode: 'VIDEO',
    numHands: 1,
  });
  try {
    tracker = await create('GPU');
  } catch {
    tracker = await create('CPU');
  }
  self.postMessage({ type: 'ready' });
}

initialize().catch((error) => self.postMessage({ type: 'error', message: String(error) }));
self.onmessage = ({ data }) => {
  if (data.type !== 'frame') return;
  const { frame, timestamp } = data;
  try {
    const result = tracker.detectForVideo(frame, timestamp);
    self.postMessage({ type: 'result', result });
  } catch (error) {
    self.postMessage({ type: 'error', message: String(error) });
  } finally {
    frame.close();
  }
};
