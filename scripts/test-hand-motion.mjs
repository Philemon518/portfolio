import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

const bundled = await build({
  stdin: {
    contents: "export * from './src/hand/gestures'; export * from './src/hand/smoothing';",
    resolveDir: process.cwd(),
  },
  bundle: true, platform: 'node', format: 'esm', write: false,
});
const { createGestureLatch, createAdaptivePointer } = await import(
  `data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].text).toString('base64')}`
);

test('a quick click triggers once at 30, 60, and 120 Hz, with no hold repeat', () => {
  for (const hz of [30, 60, 120]) {
    const latch = createGestureLatch(12, 18);
    let clickCount = 0;
    const frameTime = 1000 / hz;
    for (let time = 0; time < 2000; time += frameTime) {
      const pinched = (time >= 250 && time < 320) || (time >= 680 && time < 1700);
      if (latch.tick(pinched, time)) clickCount++;
    }
    assert.equal(clickCount, 2, `${hz} Hz`);
  }
});

test('tracking loss and a one-frame release do not rearm a held click', () => {
  const latch = createGestureLatch(12, 18);
  latch.tick(false, 0);
  latch.tick(false, 20);
  assert.equal(latch.tick(true, 30), false);
  assert.equal(latch.tick(true, 45), true);
  latch.tick(false, 55);
  latch.tick(true, 64);
  assert.equal(latch.tick(true, 90), false);
  latch.reset();
  latch.tick(true, 110);
  assert.equal(latch.tick(true, 170), false);
});

test('cursor converges independently of refresh rate between camera samples', () => {
  const end = (renderHz) => {
    const pointer = createAdaptivePointer();
    pointer.sample({ x: 0, y: 0 }, 0);
    pointer.render(30);
    pointer.sample({ x: 200, y: 50 }, 30);
    for (let time = 30 + 1000 / renderHz; time < 80; time += 1000 / renderHz) pointer.render(time);
    return pointer.render(80);
  };
  assert.ok(end(60).x > 170);
  assert.ok(Math.abs(end(60).x - end(120).x) < 0.001);
});
