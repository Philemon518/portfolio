import { useEffect, useRef, type MutableRefObject, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Box3, Mesh, PerspectiveCamera, Vector3, type Object3D } from 'three';
import { fitTourViewport, sampleTourCamera, sampleTourRunner, sampleTourStorySide, sampleTourObjectOffset, runnerFacing } from '../lib/tourMotion';
import { guidedTour } from '../data/guidedTour';

type Props = {
  progress: MutableRefObject<number>;
  invalidateRef: MutableRefObject<(() => void) | null>;
  runner: RefObject<HTMLDivElement>;
  container: RefObject<HTMLElement>;
  reducedMotion: boolean;
};

const runnerWorld = new Vector3();
const objectBounds = new Box3();
const meshBounds = new Box3();
const objectCenter = new Vector3();

function measureVisibleObject(object: Object3D) {
  objectBounds.makeEmpty();
  object.updateWorldMatrix(true, true);
  object.traverse((node) => {
    if (!(node instanceof Mesh) || !node.visible) return;
    const materials = Array.isArray(node.material) ? node.material : [node.material];
    if (!materials.some((material) => material.visible && material.opacity > 0)) return;
    if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
    if (node.geometry.boundingBox) objectBounds.union(meshBounds.copy(node.geometry.boundingBox).applyMatrix4(node.matrixWorld));
  });
  return !objectBounds.isEmpty();
}

export function TourCamera({ progress, invalidateRef, runner, container, reducedMotion }: Props) {
  const { camera, invalidate, size, scene } = useThree();
  const previousRunner = useRef({ x: 0, width: 0, height: 0, facing: 'right' as 'left' | 'right' });
  useEffect(() => {
    invalidateRef.current = invalidate;
    invalidate();
    return () => {
      invalidateRef.current = null;
      if (camera instanceof PerspectiveCamera) camera.clearViewOffset();
    };
  }, [camera, invalidate, invalidateRef]);

  useFrame(() => {
    if (!(camera instanceof PerspectiveCamera)) return;
    const pose = fitTourViewport(sampleTourCamera(progress.current, reducedMotion), size.width, size.height);
    const mobile = size.width < 760;
    const side = sampleTourStorySide(progress.current, reducedMotion);
    container.current?.style.setProperty('--tour-story-side', String(side));
    camera.position.set(...pose.position);
    camera.lookAt(...pose.target);
    camera.fov = pose.fov;
    const offsetX = mobile ? 0 : size.width * sampleTourObjectOffset(progress.current, reducedMotion);
    const offsetY = mobile ? size.height * 0.19 : 0;
    camera.setViewOffset(size.width, size.height, offsetX, offsetY, size.width, size.height);
    camera.updateMatrixWorld();

    const el = runner.current;
    if (!el) return;
    const index = Math.min(Math.floor(progress.current), 7);
    const anchors = [index, index + 1].map((i) => {
      const item = guidedTour[i];
      const object = scene.getObjectByName(`tour-object-${item.focus ?? item.id}`);
      if (!object) return item.landing;
      // Invisible interaction hitboxes are taller than some models, especially the reactor.
      if (!measureVisibleObject(object)) return item.landing;
      objectBounds.getCenter(objectCenter);
      return [objectCenter.x, objectBounds.max.y + 0.025, objectCenter.z] as [number, number, number];
    }) as [[number, number, number], [number, number, number]];
    const sprite = sampleTourRunner(progress.current, anchors);
    runnerWorld.set(...sprite.position).project(camera);
    let x = (runnerWorld.x * 0.5 + 0.5) * size.width;
    let y = (-runnerWorld.y * 0.5 + 0.5) * size.height;
    x = Math.max(24, Math.min(size.width - 36, x));
    y = Math.max(mobile ? 90 : 96, Math.min(size.height * (mobile ? 0.49 : 0.77), y));
    // Start on the poster; only depart to the far right after the final object.
    if (progress.current > 7.92) x += (size.width - 42 - x) * Math.min(1, (progress.current - 7.92) / 0.08);
    const previous = previousRunner.current;
    const facing = previous.width === size.width && previous.height === size.height ? runnerFacing(x, previous.x, previous.facing) : previous.facing;
    previousRunner.current = { x, width: size.width, height: size.height, facing };
    el.dataset.facing = facing;
    el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    el.style.visibility = 'visible';
    el.dataset.pose = reducedMotion || !sprite.moving ? 'idle' : sprite.jumping ? 'jump' : 'run';
    el.dataset.frame = String(reducedMotion || !sprite.moving ? 0 : sprite.frame);
  }, -1);

  return null;
}
