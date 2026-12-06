import { guidedTour, tourCorridors } from '../data/guidedTour';
import type { CameraPreset } from '../data/portfolioItems';
import { hasTourMedia } from '../data/tourMedia';

type Point = [number, number, number];
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function tourPosition(value: number) {
  const progress = clamp(Number.isFinite(value) ? value : 0, 0, guidedTour.length - 1);
  return { progress, index: Math.min(Math.floor(progress), guidedTour.length - 2), fraction: progress % 1 };
}

export function tourTransition(fraction: number) {
  const t = clamp((fraction - 0.18) / 0.64, 0, 1);
  return t * t * (3 - 2 * t);
}

/** 0 puts the story on the left; 1 puts it on the right. */
export function sampleTourStorySide(value: number, reducedMotion = false) {
  const progress = clamp(Number.isFinite(value) ? value : 0, 0, guidedTour.length - 1);
  const side = (index: number) => guidedTour[index].side === 'right' ? 1 : 0;
  if (reducedMotion || progress === guidedTour.length - 1) return side(Math.round(progress));
  const index = Math.floor(progress);
  return mix(side(index), side(index + 1), tourTransition(progress - index));
}

/** Image chapters reserve the middle for the object, between two reading columns. */
export function sampleTourObjectOffset(value: number, reducedMotion = false) {
  const progress = clamp(Number.isFinite(value) ? value : 0, 0, guidedTour.length - 1);
  const offset = (index: number) => (hasTourMedia(guidedTour[index].id) || guidedTour[index].id === 'laptop') ? 0 : guidedTour[index].side === 'right' ? 0.22 : -0.22;
  if (reducedMotion || progress === guidedTour.length - 1) return offset(Math.round(progress));
  const index = Math.floor(progress);
  return mix(offset(index), offset(index + 1), tourTransition(progress - index));
}

function cubic(a: number, b: number, c: number, d: number, t: number) {
  const q = 1 - t;
  return q * q * q * a + 3 * q * q * t * b + 3 * q * t * t * c + t * t * t * d;
}

export function sampleTourCamera(value: number, reducedMotion = false): CameraPreset {
  const progress = clamp(Number.isFinite(value) ? value : 0, 0, guidedTour.length - 1);
  if (reducedMotion || progress === guidedTour.length - 1) return guidedTour[Math.round(progress)].camera;
  const index = Math.floor(progress);
  const t = tourTransition(progress - index);
  const a = guidedTour[index].camera;
  const b = guidedTour[index + 1].camera;
  const [c1, c2] = tourCorridors[index];
  return {
    position: a.position.map((n, axis) => cubic(n, c1[axis], c2[axis], b.position[axis], t)) as Point,
    target: a.target.map((n, axis) => mix(n, b.target[axis], t)) as Point,
    fov: mix(a.fov, b.fov, t) + Math.sin(t * Math.PI) * 10,
  };
}

/** Fit portrait screens with the lens; pulling back alone can cross a garage wall. */
export function fitTourViewport(pose: CameraPreset, width: number, height: number): CameraPreset {
  const mobile = width < 760;
  const bounds: [number, number][] = [[-9, 9], [0.4, 5.35], [-6.8, 11.8]];
  let scale = mobile ? 1.35 : 1.08;
  pose.position.forEach((n, axis) => {
    const delta = n - pose.target[axis];
    if (delta === 0) return;
    const limit = bounds[axis][delta > 0 ? 1 : 0];
    scale = Math.min(scale, (limit - pose.target[axis]) / delta);
  });
  const aspect = Math.max(0.25, width / Math.max(1, height));
  const lensScale = mobile ? Math.max(1, 0.85 / aspect) : Math.max(1, 1.3 / aspect);
  return {
    position: pose.position.map((n, axis) => pose.target[axis] + (n - pose.target[axis]) * scale) as Point,
    target: pose.target,
    fov: 2 * Math.atan(Math.tan(pose.fov * Math.PI / 360) * lensScale) * 180 / Math.PI,
  };
}

export function sampleTourRunner(value: number, anchors?: [Point, Point]) {
  const progress = clamp(Number.isFinite(value) ? value : 0, 0, guidedTour.length - 1);
  const index = Math.min(Math.floor(progress), guidedTour.length - 2);
  const fraction = progress === guidedTour.length - 1 ? 1 : progress - index;
  const t = tourTransition(fraction);
  const a = anchors?.[0] ?? guidedTour[index].landing;
  const b = anchors?.[1] ?? guidedTour[index + 1].landing;
  return {
    position: t === 0 ? a : t === 1 ? b : a.map((n, axis) => mix(n, b[axis], t) + (axis === 1 ? Math.sin(t * Math.PI) * 1.05 : 0)) as Point,
    jumping: t > 0.08 && t < 0.92,
    moving: t > 0 && t < 1,
    frame: Math.floor(progress * 32) % 4,
  };
}

/** Follow screen travel rather than world axes: a retreat should visibly face left. */
export function runnerFacing(x: number, previousX: number, previous: 'left' | 'right') {
  return Math.abs(x - previousX) < 0.5 ? previous : x > previousX ? 'right' : 'left';
}
