import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build } from 'esbuild';

const result = await build({
  stdin: { contents: "export * from './src/lib/tourMotion'; export * from './src/lib/tourScroll'; export { guidedTour } from './src/data/guidedTour'; export { isProjectAction } from './src/data/laptopProjects'; export * from './src/lib/projectDemos'; export * from './src/hand/acquireHandResources';", resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'esm', write: false,
});
const { guidedTour, sampleTourCamera, fitTourViewport, sampleTourRunner, sampleTourStorySide, sampleTourObjectOffset, sampleTourScroll, tourProgressToScroll, isProjectAction, acquireHandResources, handErrorMessage, runnerFacing, trainNGram, nextCharacters, generateCharacters, sizeSimulatedBuy, simulateExecution } = await import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`);

test('the nine chapters follow the requested order, featuring the arc reactor', () => {
  assert.deepEqual(guidedTour.map((item) => item.id), ['juggernog', 'plate-hk', 'projects', 'coffee', 'plate-no', 'laptop', 'stlawrence', 'plate-ny', 'crv']);
  assert.equal(guidedTour[2].focus, 'arc');
});

test('every chapter arrives at its authored camera and landing position', () => {
  guidedTour.forEach((item, index) => {
    assert.deepEqual(sampleTourCamera(index), item.camera);
    assert.deepEqual(sampleTourRunner(index).position, item.landing);
    assert.equal(sampleTourRunner(index).jumping, false);
  });
});

test('camera paths are continuous at chapter boundaries and remain inside the room', () => {
  for (let i = 0; i <= 800; i++) {
    const pose = sampleTourCamera(i / 100);
    const [x, y, z] = pose.position;
    assert.ok(Math.abs(x) < 9.3 && y > 1 && y < 5.5 && z > -7 && z < 12, `out of room at ${i / 100}`);
    assert.ok(pose.position.every(Number.isFinite) && pose.target.every(Number.isFinite));
  }
  for (let i = 1; i < 8; i++) {
    const a = sampleTourCamera(i - 0.00001);
    const b = sampleTourCamera(i + 0.00001);
    assert.ok(a.position.every((n, axis) => Math.abs(n - b.position[axis]) < 0.001));
  }
});

test('backward scrolling retraces exactly the same camera and parkour route', () => {
  const forward = Array.from({ length: 161 }, (_, i) => ({ pose: sampleTourCamera(i / 20), sprite: sampleTourRunner(i / 20) }));
  for (let i = 160; i >= 0; i--) {
    assert.deepEqual(sampleTourCamera(i / 20), forward[i].pose);
    assert.deepEqual(sampleTourRunner(i / 20), forward[i].sprite);
  }
});

test('portrait framing keeps the camera inside the garage', () => {
  for (const [width, height] of [[390, 844], [320, 720], [759, 1100], [800, 1100], [1280, 800]]) {
    for (let i = 0; i <= 800; i++) {
      const pose = fitTourViewport(sampleTourCamera(i / 100), width, height);
      const [x, y, z] = pose.position;
      assert.ok(Math.abs(x) <= 9.001 && y >= 0.399 && y <= 5.351 && z >= -6.801 && z <= 11.801);
      assert.ok(pose.fov > 0 && pose.fov < 120);
    }
  }
});

test('reduced motion uses static chapter poses and invalid progress is safely clamped', () => {
  assert.deepEqual(sampleTourCamera(2.3, true), guidedTour[2].camera);
  assert.deepEqual(sampleTourCamera(2.7, true), guidedTour[3].camera);
  assert.deepEqual(sampleTourCamera(-100), guidedTour[0].camera);
  assert.deepEqual(sampleTourCamera(100), guidedTour[8].camera);
  assert.deepEqual(sampleTourCamera(NaN), guidedTour[0].camera);
});

test('sprite landings can follow the loaded model bounds instead of approximate anchors', () => {
  const anchors = [[1, 2, 3], [4, 5, 6]];
  assert.deepEqual(sampleTourRunner(2, anchors).position, anchors[0]);
  assert.deepEqual(sampleTourRunner(2.99, anchors).position, anchors[1]);
  assert.ok(sampleTourRunner(2.5, anchors).position[1] > 3.5);
});

test('long stories hold their camera and poster landing until the content has been read', () => {
  const sections = [{ top: 0, height: 2400 }, { top: 2400, height: 1600 }];
  for (const scroll of [0, 400, 800, 1200, 1600]) {
    const progress = sampleTourScroll(scroll, sections, 800);
    assert.deepEqual(sampleTourCamera(progress).position, guidedTour[0].camera.position);
    assert.deepEqual(sampleTourRunner(progress).position, guidedTour[0].landing);
    assert.equal(sampleTourRunner(progress).moving, false);
  }
  assert.ok(sampleTourScroll(2000, sections, 800) > 0.18);
  assert.equal(sampleTourScroll(2400, sections, 800), 1);
});

test('reading positions round-trip across chapters of different lengths, including the final story', () => {
  const sections = [{ top: 0, height: 2400 }, { top: 2400, height: 800 }, { top: 3200, height: 1800 }];
  for (let scroll = 0; scroll <= 4200; scroll += 25) {
    const progress = sampleTourScroll(scroll, sections, 800);
    assert.ok(Math.abs(tourProgressToScroll(progress, sections, 800) - scroll) < 0.00001, `lost reading position at ${scroll}`);
  }
});

test('story composition alternates sides and retraces the same blend while scrolling backward', () => {
  assert.deepEqual(guidedTour.map((item) => item.side), ['left', 'right', 'left', 'right', 'left', 'right', 'left', 'right', 'left']);
  for (let i = 0; i < 9; i++) assert.equal(sampleTourStorySide(i), i % 2);
  const samples = Array.from({ length: 161 }, (_, i) => sampleTourStorySide(i / 20));
  for (let i = 160; i >= 0; i--) assert.equal(sampleTourStorySide(i / 20), samples[i]);
  assert.equal(sampleTourStorySide(0.5), 0.5);
  assert.equal(sampleTourStorySide(0.7, true), 1);
});

test('camera denial propagates to the HUD and never starts the tracker', async () => {
  const denied = Object.assign(new Error('declined'), { name: 'NotAllowedError' });
  let trackerStarted = false;
  await assert.rejects(acquireHandResources({ getStream: async () => { throw denied; }, createTracker: async () => { trackerStarted = true; return { close() {} }; }, isCurrent: () => true, onStream() {} }), (error) => error === denied);
  assert.equal(trackerStarted, false);
  assert.match(handErrorMessage(denied), /permission was declined/);
});

test('photo chapters center the object and composition remains continuous through side changes', () => {
  for (const index of [2, 3, 6]) assert.equal(sampleTourObjectOffset(index), 0);
  assert.equal(sampleTourObjectOffset(0), -0.22);
  assert.equal(sampleTourObjectOffset(5), 0);
  for (let i = 1; i < 8; i++) assert.ok(Math.abs(sampleTourObjectOffset(i - 0.0001) - sampleTourObjectOffset(i + 0.0001)) < 0.0001);
});

test('project actions accept only the supported projects and workspace views', () => {
  assert.equal(isProjectAction({ project: 'jimbo', view: 'notes' }), true);
  for (const project of ['jimbo', 'roya']) assert.equal(isProjectAction({ project, view: 'demo' }), true);
  for (const project of ['resumeagent', 'diygpt', 'trading']) {
    assert.equal(isProjectAction({ project, view: 'demo' }), false);
    assert.equal(isProjectAction({ project, view: 'notes' }), true);
  }
  for (const entry of ['hydrogen', 'crv']) assert.equal(isProjectAction({ project: 'engineering', view: 'notes', entry }), true);
  assert.equal(isProjectAction({ project: 'engineering', view: 'notes' }), false);
  for (const value of [null, 'jimbo', {}, { project: 'unknown', view: 'demo' }, { project: 'jimbo', view: 'delete' }]) assert.equal(isProjectAction(value), false);
});

test('a tracker failure releases the webcam', async () => {
  let stopped = 0;
  const stream = { getTracks: () => [{ stop: () => { stopped++; } }] };
  await assert.rejects(acquireHandResources({ getStream: async () => stream, createTracker: async () => { throw new Error('tracker failed'); }, isCurrent: () => true, onStream() {} }), /tracker failed/);
  assert.equal(stopped, 1);
});

test('leaving Hand Control while it starts releases both late resources', async () => {
  let current = true;
  let stopped = 0;
  let closed = 0;
  const stream = { getTracks: () => [{ stop: () => { stopped++; } }] };
  const session = await acquireHandResources({ getStream: async () => stream, createTracker: async () => { current = false; return { close: () => { closed++; } }; }, isCurrent: () => current, onStream() {} });
  assert.equal(session, null);
  assert.equal(stopped, 1);
  assert.equal(closed, 1);
});

test('runner faces its screen travel, holds direction at rest, and uses all four stride poses', () => {
  assert.equal(runnerFacing(200, 100, 'left'), 'right');
  assert.equal(runnerFacing(100, 200, 'right'), 'left');
  assert.equal(runnerFacing(100.1, 100, 'left'), 'left');
  assert.deepEqual([...new Set(Array.from({ length: 100 }, (_, i) => sampleTourRunner(i / 100).frame))].sort(), [0, 1, 2, 3]);
});

test('the browser n-gram model learns source-style counts, smooths unseen contexts, and generates from its vocabulary', () => {
  const model = trainNGram('ababababab', 2);
  assert.equal(model.counts.get('ab').get('a'), 4);
  assert.equal(nextCharacters(model, 'ab', 0).choices[0].char, 'a');
  assert.ok(nextCharacters(model, 'ab').choices[0].probability > 0.99);
  const unseen = nextCharacters(model, 'zz');
  assert.equal(unseen.matched, false);
  assert.ok(unseen.choices.every((choice) => choice.probability === 0.5));
  assert.equal(generateCharacters(model, 'ab', 6, 0, () => 0.5), 'abababab');
  assert.ok(Math.abs(nextCharacters(model, 'ab', 0.6).choices.reduce((sum, item) => sum + item.probability, 0) - 1) < 1e-10);
});

test('trading simulation sizes only from available cash, rounds down, and honors fixture risk decisions', () => {
  assert.equal(sizeSimulatedBuy(2000, 50, 100), 10);
  assert.equal(sizeSimulatedBuy(1000, 200, 100), 10);
  assert.equal(sizeSimulatedBuy(-100, 50, 100), 0);
  assert.equal(sizeSimulatedBuy(1000, 50, 0), 0);
  assert.equal(sizeSimulatedBuy(NaN, 50, 100), 0);
  assert.equal(sizeSimulatedBuy(100, 50, 3), 16.6666);
  assert.equal(simulateExecution('approved', 2000, 50).notional, 1000);
  assert.equal(simulateExecution('risk', 2000, 50).shares, 0);
  assert.equal(simulateExecution('stop', 2000, 50).action, 'SELL');
});
