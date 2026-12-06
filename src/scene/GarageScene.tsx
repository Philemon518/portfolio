import {
  type ReactNode,
  Suspense,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ContactShadows, Html, PerspectiveCamera, useCursor, useGLTF } from '@react-three/drei';
import { ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { EffectComposer, Outline, Selection, Select } from '@react-three/postprocessing';
import * as THREE from 'three';
import { defaultCamera, ItemId, portfolioItems } from '../data/portfolioItems';
import { ProjectExplorer } from '../ui/ProjectExplorer';
import { GarageTextures, useGarageTextures } from './garageTextures';
import { WorkshopEnvironment } from './WorkshopEnvironment';
import { PORTFOLIO_MODEL_URLS } from '../lib/preloadPortfolioModels';

type Triplet = [number, number, number];
interface GarageSceneProps {
  activeId: ItemId | null;
  cameraDebugEnabled: boolean;
  hoveredId: ItemId | null;
  onHoverChange: (id: ItemId | null) => void;
  onCameraPoseChange: (pose: CameraDebugPose) => void;
  onSelect: (id: ItemId) => void;
  /** Optional focused reactor camera in Hand Control. */
  projectsModelFocus: 'arc' | null;
  onProjectsModelSelect: (id: 'arc' | null) => void;
  /** `Date.now()` deadline; while before this, all hoverable props flash outline (Hint button). */
  hintOutlineUntilMs: number | null;
  /** When set, only this object is mounted (mobile one-at-a-time). */
  soloId?: ItemId | null;
  cameraControlled?: boolean;
  loadedItems?: ItemId[];
  screenExplorer?: boolean;
  reducedMotion?: boolean;
}

interface CameraDebugPose {
  position: Triplet;
  target: Triplet;
  yaw: number;
  pitch: number;
}

interface InteractiveGroupProps {
  id: ItemId;
  visible?: boolean;
  hoveredId: ItemId | null;
  onHoverChange: (id: ItemId | null) => void;
  onSelect: (id: ItemId) => void;
  hoverEnabled?: boolean;
  hitbox?: {
    size: Triplet;
    position?: Triplet;
    rotation?: Triplet;
  };
  position?: Triplet;
  rotation?: Triplet;
  scale?: number | Triplet;
  children: ReactNode;
}

interface FittedGLTF {
  object: THREE.Object3D;
  position: Triplet;
  scale: number;
}

interface FittedGLTFOptions {
  castShadow?: boolean;
  receiveShadow?: boolean;
  textureAnisotropy?: number;
}

const tempPosition = new THREE.Vector3();
const tempTarget = new THREE.Vector3();
const tempDirection = new THREE.Vector3();
const tempRight = new THREE.Vector3();
const tempLookTarget = new THREE.Vector3();
const worldUp = new THREE.Vector3(0, 1, 0);

/** World transform of the engineering `InteractiveGroup` (matches scene JSX). */
const projectsGroupEuler = new THREE.Euler(0, -0.08, 0);
const projectsGroupOrigin = new THREE.Vector3(3.15, 1.06, 7.78);

/** Live desk-reactor lift, shared with the Hand Control camera. */
const projectsPieceLiftLocalY = { arc: 0 };

const PROJECTS_PIECE_LOCAL_REST: Record<'arc', THREE.Vector3> = {
  arc: new THREE.Vector3(-0.36, 0.515, 0),
};

function projectsPieceWorldTarget(piece: 'arc', out: THREE.Vector3, liftLocalY = 0) {
  out.copy(PROJECTS_PIECE_LOCAL_REST[piece]);
  out.y += liftLocalY;
  out.applyEuler(projectsGroupEuler).add(projectsGroupOrigin);
}

/** Eye-level view of the selected reactor above the desk. */
function projectsPieceHorizontalCameraPreset(piece: 'arc'): { position: Triplet; target: Triplet; fov: number } {
  const target = new THREE.Vector3();
  projectsPieceWorldTarget(piece, target, projectsPieceLiftLocalY[piece]);

  // Outward normal of the front label panel (box local +Z), in world space.
  tempDirection.set(0, 0, 1).applyEuler(projectsGroupEuler).normalize();
  tempRight.crossVectors(worldUp, tempDirection);
  if (tempRight.lengthSq() < 1e-8) {
    tempRight.set(1, 0, 0);
  } else {
    tempRight.normalize();
  }

  const dist = 2.24;
  const lateral = -0.34;
  const eye = 0.54;

  const position = target
    .clone()
    .addScaledVector(tempDirection, dist)
    .addScaledVector(tempRight, lateral)
    .addScaledVector(worldUp, eye);

  return {
    position: [position.x, position.y, position.z],
    target: [target.x, target.y, target.z],
    fov: 24,
  };
}

const HOVER_OUTLINE_COLOR = 0xffffff;
const MODEL_OUTLINE_IDS: ItemId[] = ['coffee', 'crv', 'laptop'];
function vectorToTriplet(vector: THREE.Vector3): Triplet {
  return [vector.x, vector.y, vector.z];
}

function directionToYawPitch(direction: THREE.Vector3) {
  const planarMagnitude = Math.sqrt(direction.x * direction.x + direction.z * direction.z);

  return {
    yaw: Math.atan2(direction.x, direction.z),
    pitch: Math.atan2(direction.y, Math.max(planarMagnitude, 0.0001)),
  };
}

function yawPitchToDirection(yaw: number, pitch: number, out = new THREE.Vector3()) {
  const cosPitch = Math.cos(pitch);

  return out.set(Math.sin(yaw) * cosPitch, Math.sin(pitch), Math.cos(yaw) * cosPitch).normalize();
}

function createCameraDebugPose(position: THREE.Vector3, target: THREE.Vector3): CameraDebugPose {
  const direction = tempDirection.copy(target).sub(position).normalize();
  const { yaw, pitch } = directionToYawPitch(direction);

  return {
    position: vectorToTriplet(position),
    target: vectorToTriplet(target),
    yaw,
    pitch,
  };
}

function useFittedGLTF(
  url: string,
  targetSize: Triplet,
  modelRotation: Triplet = [0, 0, 0],
  options: FittedGLTFOptions = {},
) {
  const gltf = useGLTF(url);
  const { invalidate } = useThree();

  // frameloop="demand" stops rendering once the camera settles. Large GLBs can
  // finish loading after that, so force a repaint when each model hydrates.
  useLayoutEffect(() => {
    invalidate();
    window.dispatchEvent(new Event('portfolio:model-ready'));
  }, [gltf, invalidate, url]);

  return useMemo<FittedGLTF>(() => {
    const {
      castShadow = false,
      receiveShadow = false,
      textureAnisotropy = 8,
    } = options;
    const root = gltf.scene.clone(true);
    root.rotation.set(...modelRotation);
    root.updateMatrixWorld(true);

    root.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) {
        return;
      }

      child.castShadow = castShadow;
      child.receiveShadow = receiveShadow;
      child.matrixAutoUpdate = false;
      child.updateMatrix();

      const materials = Array.isArray(child.material) ? child.material : [child.material];

      materials.forEach((material) => {
        if (!material) {
          return;
        }

        if ('map' in material && material.map) {
          material.map.colorSpace = THREE.SRGBColorSpace;
          material.map.anisotropy = textureAnisotropy;
          material.map.needsUpdate = true;
        }

        material.needsUpdate = true;
      });
    });

    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const safeSize = new THREE.Vector3(
      Math.max(size.x, 0.001),
      Math.max(size.y, 0.001),
      Math.max(size.z, 0.001),
    );
    const scale = Math.min(
      targetSize[0] / safeSize.x,
      targetSize[1] / safeSize.y,
      targetSize[2] / safeSize.z,
    );

    return {
      object: root,
      scale,
      position: [-center.x * scale, -box.min.y * scale, -center.z * scale] as Triplet,
    };
  }, [
    gltf,
    modelRotation[0],
    modelRotation[1],
    modelRotation[2],
    options.castShadow,
    options.receiveShadow,
    options.textureAnisotropy,
    targetSize[0],
    targetSize[1],
    targetSize[2],
  ]);
}

function InteractiveGroup({
  id,
  visible = true,
  hoveredId,
  onHoverChange,
  onSelect,
  hoverEnabled = true,
  hitbox,
  position,
  rotation,
  scale,
  children,
}: InteractiveGroupProps) {
  const { invalidate } = useThree();

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    onSelect(id);
    invalidate();
  };

  const handlePointerEnter = (event: ThreeEvent<PointerEvent>) => {
    if (!hoverEnabled) {
      return;
    }
    event.stopPropagation();
    onHoverChange(id);
    invalidate();
  };

  const handlePointerLeave = () => {
    if (!hoverEnabled) {
      return;
    }
    if (hoveredId === id) {
      onHoverChange(null);
      invalidate();
    }
  };

  return (
    <group
      name={`tour-object-${id}`}
      visible={visible}
      position={position}
      rotation={rotation}
      scale={scale}
      {...(!hitbox && visible
        ? {
            onClick: handleClick,
            onPointerEnter: handlePointerEnter,
            onPointerLeave: handlePointerLeave,
          }
        : {})}
    >
      {hitbox && visible ? (
        <mesh
          position={hitbox.position}
          rotation={hitbox.rotation}
          onClick={handleClick}
          onPointerEnter={handlePointerEnter}
          onPointerLeave={handlePointerLeave}
        >
          <boxGeometry args={hitbox.size} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      ) : null}
      <group>{children}</group>
    </group>
  );
}

function CameraRig({
  activeId,
  projectsModelFocus,
  cameraDebugEnabled,
  onCameraPoseChange,
  onViewSettledChange,
  zoomOut = 1,
  reducedMotion = false,
}: {
  activeId: ItemId | null;
  projectsModelFocus: 'arc' | null;
  cameraDebugEnabled: boolean;
  onCameraPoseChange: (pose: CameraDebugPose) => void;
  onViewSettledChange: (settled: boolean) => void;
  zoomOut?: number;
  reducedMotion?: boolean;
}) {
  const { camera, invalidate } = useThree();
  const lookAt = useRef(new THREE.Vector3(...defaultCamera.target));
  const debugPosition = useRef(new THREE.Vector3(...defaultCamera.position));
  const debugYaw = useRef(0);
  const debugPitch = useRef(0);
  const keyState = useRef<Record<string, boolean>>({});
  const lastPoseKey = useRef('');
  const lastSettledState = useRef(true);

  const publishPose = (position: THREE.Vector3, target: THREE.Vector3, force = false) => {
    const pose = createCameraDebugPose(position, target);
    const poseKey = `${pose.position.join(',')}|${pose.target.join(',')}|${pose.yaw.toFixed(4)}|${pose.pitch.toFixed(4)}`;

    if (!force && poseKey === lastPoseKey.current) {
      return;
    }

    lastPoseKey.current = poseKey;
    onCameraPoseChange(pose);
  };

  useEffect(() => {
    tempPosition.set(...defaultCamera.position);
    tempTarget.set(...defaultCamera.target);
    publishPose(tempPosition, tempTarget, true);
  }, []);

  useEffect(() => {
    lastSettledState.current = false;
    onViewSettledChange(false);
  }, [activeId, projectsModelFocus, onViewSettledChange]);

  useEffect(() => {
    if (!cameraDebugEnabled || activeId) {
      return;
    }

    const perspectiveCamera = camera as THREE.PerspectiveCamera;
    const currentTarget = lookAt.current.clone();
    const direction = currentTarget.sub(perspectiveCamera.position).normalize();
    const { yaw, pitch } = directionToYawPitch(direction);

    debugPosition.current.copy(perspectiveCamera.position);
    debugYaw.current = yaw;
    debugPitch.current = pitch;

    publishPose(debugPosition.current, lookAt.current, true);
    invalidate();
  }, [activeId, camera, cameraDebugEnabled, invalidate]);

  useEffect(() => {
    if (!cameraDebugEnabled || activeId) {
      return;
    }

    const relevantKeys = new Set([
      'w',
      'a',
      's',
      'd',
      'r',
      'f',
      'arrowleft',
      'arrowright',
      'arrowup',
      'arrowdown',
      'shift',
      '0',
    ]);

    const handleKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();

      if (!relevantKeys.has(key)) {
        return;
      }

      event.preventDefault();

      if (key === '0') {
        debugPosition.current.set(...defaultCamera.position);
        tempTarget.set(...defaultCamera.target);
        const { yaw, pitch } = directionToYawPitch(tempTarget.sub(debugPosition.current).normalize());
        debugYaw.current = yaw;
        debugPitch.current = pitch;
        publishPose(debugPosition.current, new THREE.Vector3(...defaultCamera.target), true);
        invalidate();
        return;
      }

      keyState.current[key] = true;
      invalidate();
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();

      if (!relevantKeys.has(key)) {
        return;
      }

      event.preventDefault();
      keyState.current[key] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      keyState.current = {};
    };
  }, [activeId, cameraDebugEnabled, invalidate]);

  useFrame((_, delta) => {
    const perspectiveCamera = camera as THREE.PerspectiveCamera;
    if (perspectiveCamera.view?.enabled) perspectiveCamera.clearViewOffset();

    if (cameraDebugEnabled && !activeId) {
      const moveSpeed = keyState.current.shift ? 9.5 : 4.4;
      const turnSpeed = keyState.current.shift ? 1.75 : 1.05;
      let changed = false;

      if (keyState.current.arrowleft) {
        debugYaw.current -= turnSpeed * delta;
        changed = true;
      }

      if (keyState.current.arrowright) {
        debugYaw.current += turnSpeed * delta;
        changed = true;
      }

      if (keyState.current.arrowup) {
        debugPitch.current = Math.min(debugPitch.current + turnSpeed * delta, 1.32);
        changed = true;
      }

      if (keyState.current.arrowdown) {
        debugPitch.current = Math.max(debugPitch.current - turnSpeed * delta, -1.32);
        changed = true;
      }

      yawPitchToDirection(debugYaw.current, debugPitch.current, tempDirection);
      tempRight.crossVectors(worldUp, tempDirection).normalize();

      if (keyState.current.w) {
        debugPosition.current.addScaledVector(tempDirection, moveSpeed * delta);
        changed = true;
      }

      if (keyState.current.s) {
        debugPosition.current.addScaledVector(tempDirection, -moveSpeed * delta);
        changed = true;
      }

      if (keyState.current.a) {
        debugPosition.current.addScaledVector(tempRight, -moveSpeed * delta);
        changed = true;
      }

      if (keyState.current.d) {
        debugPosition.current.addScaledVector(tempRight, moveSpeed * delta);
        changed = true;
      }

      if (keyState.current.r) {
        debugPosition.current.y += moveSpeed * delta;
        changed = true;
      }

      if (keyState.current.f) {
        debugPosition.current.y -= moveSpeed * delta;
        changed = true;
      }

      tempLookTarget.copy(debugPosition.current).addScaledVector(tempDirection, 10);
      lookAt.current.copy(tempLookTarget);
      perspectiveCamera.position.copy(debugPosition.current);
      perspectiveCamera.lookAt(tempLookTarget);
      perspectiveCamera.fov = defaultCamera.fov;
      perspectiveCamera.updateProjectionMatrix();

      publishPose(debugPosition.current, tempLookTarget, changed);

      if (changed) {
        invalidate();
      }

      return;
    }

    const preset =
      activeId === 'projects' && projectsModelFocus
        ? projectsPieceHorizontalCameraPreset(projectsModelFocus)
        : activeId
          ? portfolioItems[activeId].camera
          : defaultCamera;

    tempPosition.set(...preset.position);
    tempTarget.set(...preset.target);
    if (zoomOut !== 1) {
      tempPosition.sub(tempTarget).multiplyScalar(zoomOut).add(tempTarget);
    }

    const projectsPieceFocused = activeId === 'projects' && projectsModelFocus;
    const blend = reducedMotion ? 1 : 1 - Math.exp(-delta * (projectsPieceFocused ? 8.2 : 3.6));

    perspectiveCamera.position.lerp(tempPosition, blend);
    lookAt.current.lerp(tempTarget, blend);
    perspectiveCamera.lookAt(lookAt.current);
    perspectiveCamera.fov = THREE.MathUtils.lerp(perspectiveCamera.fov, preset.fov, blend);
    perspectiveCamera.updateProjectionMatrix();

    const stillMoving =
      perspectiveCamera.position.distanceToSquared(tempPosition) > 0.0006 ||
      lookAt.current.distanceToSquared(tempTarget) > 0.0006 ||
      Math.abs(perspectiveCamera.fov - preset.fov) > 0.015;
    const settled = !stillMoving;

    if (settled !== lastSettledState.current) {
      lastSettledState.current = settled;
      onViewSettledChange(settled);
    }

    if (stillMoving) {
      invalidate();
    } else if (!cameraDebugEnabled && !activeId) {
      publishPose(tempPosition, tempTarget);
    }
  });

  return null;
}

function HangingBulb({ position }: { position: Triplet }) {
  return (
    <group position={position}>
      <mesh position={[0, -0.48, 0]} castShadow>
        <cylinderGeometry args={[0.01, 0.01, 0.56, 8]} />
        <meshStandardMaterial color="#151515" roughness={0.85} />
      </mesh>
      <mesh position={[0, -0.8, 0]} castShadow>
        <sphereGeometry args={[0.07, 18, 18]} />
        <meshStandardMaterial
          color="#ffdca8"
          emissive="#ffb85c"
          emissiveIntensity={1.8}
          toneMapped={false}
        />
      </mesh>
      <pointLight position={[0, -0.8, 0]} intensity={13} distance={7.5} color="#ffca86" />
    </group>
  );
}

function GarageDoor({ position }: { position: Triplet }) {
  return (
    <group position={position}>
      {[-1.52, -0.76, 0, 0.76, 1.52].map((offset) => (
        <mesh key={`garage-door-panel-${offset}`} position={[0, offset, 0]} rotation={[0, -Math.PI / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.8, 0.7, 0.08]} />
          <meshStandardMaterial color="#9f9489" roughness={0.92} />
        </mesh>
      ))}
      {[-1.62, 1.62].map((offset) => (
        <mesh key={`garage-door-rail-${offset}`} position={[0, 0, offset]} rotation={[0, -Math.PI / 2, 0]} castShadow>
          <boxGeometry args={[4.22, 0.08, 0.12]} />
          <meshStandardMaterial color="#6f675f" roughness={0.82} />
        </mesh>
      ))}
      {[0.55, 1.65, 2.75, 3.85].map((zOffset) => (
        <mesh key={`garage-door-window-${zOffset}`} position={[0.02, 1.58, zOffset - 2.2]} rotation={[0, -Math.PI / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.74, 0.42, 0.05]} />
          <meshStandardMaterial color="#3d4656" roughness={0.34} metalness={0.12} />
        </mesh>
      ))}
    </group>
  );
}

function GarageShell({ textures }: { textures: GarageTextures }) {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[24, 22]} />
        <meshStandardMaterial map={textures.floor} bumpMap={textures.surfaceGrain} bumpScale={0.018} color="#b6b7ac" roughness={0.88} metalness={0.04} />
      </mesh>

      <mesh position={[0, 5.7, 0]} receiveShadow>
        <boxGeometry args={[24, 0.25, 22]} />
        <meshStandardMaterial color="#7a644f" roughness={0.8} />
      </mesh>

      <mesh position={[0, 2.8, -7.1]} receiveShadow>
        <boxGeometry args={[24, 5.6, 0.25]} />
        <meshStandardMaterial color="#b9b8ab" roughness={0.95} />
      </mesh>

      <mesh position={[-9.4, 2.8, 0]} receiveShadow>
        <boxGeometry args={[0.25, 5.6, 22]} />
        <meshStandardMaterial color="#a8aca3" roughness={0.95} />
      </mesh>

      <mesh position={[9.4, 2.8, 0]} receiveShadow>
        <boxGeometry args={[0.25, 5.6, 22]} />
        <meshStandardMaterial color="#b2b2a6" roughness={0.95} />
      </mesh>

      <mesh position={[0, 2.02, -6.972]}>
        <planeGeometry args={[24.1, 0.32]} />
        <meshStandardMaterial color="#c58d47" roughness={0.85} />
      </mesh>
      <mesh position={[-9.272, 2.02, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[22, 0.32]} />
        <meshStandardMaterial color="#c58d47" roughness={0.85} />
      </mesh>
      <mesh position={[9.272, 2.02, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[22, 0.32]} />
        <meshStandardMaterial color="#c58d47" roughness={0.85} />
      </mesh>

      <mesh position={[0.12, 4.78, -1.18]} castShadow receiveShadow>
        <boxGeometry args={[19.05, 0.55, 0.75]} />
        <meshStandardMaterial color="#343a32" roughness={0.82} />
      </mesh>

      <mesh position={[0.4, 4.52, -3.45]}>
        <boxGeometry args={[5.1, 0.09, 0.26]} />
        <meshStandardMaterial color="#ecf0f6" emissive="#eef7ff" emissiveIntensity={1.1} toneMapped={false} />
      </mesh>
      <pointLight position={[0.4, 4.42, -3.45]} intensity={8.6} distance={14} color="#f6fbff" />
      <pointLight position={[1.05, 4.58, -1.38]} intensity={11.5} distance={15} color="#fff1d9" />
      <spotLight
        position={[0.9, 4.7, -1.52]}
        angle={0.9}
        penumbra={0.85}
        intensity={17}
        distance={18}
        decay={1.55}
        color="#ffe8c7"
      />

      <HangingBulb position={[4.7, 4.75, -1.9]} />
      <HangingBulb position={[7.4, 4.7, -0.65]} />

      <mesh position={[-3.35, 0.65, -6.4]} castShadow receiveShadow>
        <boxGeometry args={[11.9, 1.3, 1.05]} />
        <meshStandardMaterial color="#364a43" roughness={0.6} />
      </mesh>
      <mesh position={[-3.35, 1.34, -6.36]} castShadow receiveShadow>
        <boxGeometry args={[12.1, 0.08, 1.12]} />
        <meshStandardMaterial color="#231d18" roughness={0.74} />
      </mesh>
      <mesh position={[-1.05, 2.62, -6.96]}>
        <planeGeometry args={[6.2, 2.8]} />
        <meshStandardMaterial map={textures.pegboard} />
      </mesh>

      <mesh position={[7.55, 0.8, -4.9]} castShadow receiveShadow>
        <boxGeometry args={[1.55, 1.6, 1.2]} />
        <meshStandardMaterial color="#364a43" roughness={0.7} />
      </mesh>
      <mesh position={[7.55, 1.68, -4.9]} castShadow receiveShadow>
        <boxGeometry args={[1.64, 0.08, 1.28]} />
        <meshStandardMaterial color="#31231d" roughness={0.82} />
      </mesh>
      <mesh position={[8.65, 0.35, -5.0]} castShadow receiveShadow>
        <boxGeometry args={[0.32, 0.68, 0.28]} />
        <meshStandardMaterial color="#b41e20" roughness={0.45} />
      </mesh>
      <mesh position={[8.65, 0.86, -5.0]} castShadow>
        <cylinderGeometry args={[0.08, 0.1, 0.35, 20]} />
        <meshStandardMaterial color="#111111" roughness={0.8} />
      </mesh>

      <GarageDoor position={[9.05, 1.92, -3.15]} />

      <mesh position={[2.1, 1.02, 8.05]} castShadow receiveShadow>
        <boxGeometry args={[4.9, 0.08, 2.65]} />
        <meshStandardMaterial color="#bcb29d" roughness={0.58} metalness={0.08} />
      </mesh>
      {[
        [-0.05, 0.49, 6.93],
        [-0.05, 0.49, 9.17],
        [4.25, 0.49, 6.93],
        [4.25, 0.49, 9.17],
      ].map((position, index) => (
        <mesh key={`table-leg-${index}`} position={position as Triplet} castShadow>
          <boxGeometry args={[0.09, 0.98, 0.09]} />
          <meshStandardMaterial color="#1a1a1d" roughness={0.6} metalness={0.35} />
        </mesh>
      ))}

      <mesh position={[1.4, 0.45, 9.13]} castShadow receiveShadow>
        <boxGeometry args={[1.45, 0.78, 1.15]} />
        <meshStandardMaterial color="#615949" roughness={0.92} />
      </mesh>
      <mesh position={[3.4, 0.34, 9.48]} castShadow receiveShadow>
        <boxGeometry args={[1.65, 0.55, 0.98]} />
        <meshStandardMaterial color="#151414" roughness={0.82} />
      </mesh>

      <mesh position={[4.15, 0.48, 10.35]} rotation={[0, 0.12, 0.02]} castShadow receiveShadow>
        <boxGeometry args={[1.55, 0.9, 0.38]} />
        <meshStandardMaterial color="#b1845b" roughness={0.96} />
      </mesh>
      <mesh position={[4.65, 0.26, 10.78]} castShadow receiveShadow>
        <boxGeometry args={[0.62, 0.48, 0.72]} />
        <meshStandardMaterial color="#d5d5d2" roughness={0.86} />
      </mesh>
    </group>
  );
}

interface PosterProps {
  texture: THREE.Texture;
  width: number;
  height: number;
  highlighted?: boolean;
  frameColor?: string;
  backgroundColor?: string;
  artWidth?: number;
  artHeight?: number;
  transparent?: boolean;
}

function Poster({
  texture,
  width,
  height,
  highlighted = false,
  frameColor = '#2e2621',
  backgroundColor,
  artWidth = width,
  artHeight = height,
  transparent = false,
}: PosterProps) {
  return (
    <group>
      {highlighted ? (
        <mesh scale={[1.06, 1.06, 1.24]} renderOrder={45}>
          <boxGeometry args={[width + 0.12, height + 0.12, 0.08]} />
          <meshBasicMaterial
            color={HOVER_OUTLINE_COLOR}
            side={THREE.BackSide}
            transparent
            opacity={0.96}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ) : null}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[width + 0.12, height + 0.12, 0.08]} />
        <meshStandardMaterial color={frameColor} roughness={0.82} />
      </mesh>
      {backgroundColor ? (
        <mesh position={[0, 0, 0.042]}>
          <planeGeometry args={[width - 0.1, height - 0.1]} />
          <meshStandardMaterial color={backgroundColor} roughness={0.92} />
        </mesh>
      ) : null}
      <mesh position={[0, 0, backgroundColor ? 0.048 : 0.05]}>
        <planeGeometry args={[artWidth, artHeight]} />
        <meshStandardMaterial
          map={texture}
          transparent={transparent}
          alphaTest={transparent ? 0.08 : 0}
          roughness={0.9}
          metalness={0.02}
        />
      </mesh>
    </group>
  );
}

function Plate({
  texture,
  width,
  height,
  highlighted = false,
}: {
  texture: THREE.Texture;
  width: number;
  height: number;
  highlighted?: boolean;
}) {
  return (
    <group>
      {highlighted ? (
        <mesh scale={[1.08, 1.08, 1.28]} renderOrder={45}>
          <boxGeometry args={[width + 0.08, height + 0.08, 0.06]} />
          <meshBasicMaterial
            color={HOVER_OUTLINE_COLOR}
            side={THREE.BackSide}
            transparent
            opacity={0.96}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ) : null}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[width + 0.08, height + 0.08, 0.06]} />
        <meshStandardMaterial color="#2d261f" roughness={0.84} />
      </mesh>
      <mesh position={[0, 0, 0.04]}>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial map={texture} />
      </mesh>
    </group>
  );
}

function CoffeeMachine({ highlighted = false }: { highlighted?: boolean }) {
  void highlighted;
  const model = useFittedGLTF(
    PORTFOLIO_MODEL_URLS.coffee,
    [1.05, 1.22, 0.92],
    [0, Math.PI / 2, 0],
    { textureAnisotropy: 8 },
  );

  return (
    <group>
      <primitive object={model.object} position={model.position} scale={model.scale} />
    </group>
  );
}

function Laptop({ finderVisible, guided }: { active: boolean; finderVisible: boolean; guided: boolean; highlighted?: boolean }) {
  const model = useFittedGLTF(PORTFOLIO_MODEL_URLS.macbook, [1.5, 0.95, 1.0], [0, 0, 0], { textureAnisotropy: 8 });
  const { size } = useThree();
  return <group position={model.position} scale={model.scale}>
    <primitive object={model.object} />
    <Html center position={[0, 0.101, -0.1058]} distanceFactor={model.scale * 0.28 * size.height / 720} zIndexRange={[12, 11]} pointerEvents={finderVisible ? 'auto' : 'none'} style={{ width: 720, height: 450, display: finderVisible ? 'block' : 'none' }}>
      <ProjectExplorer guided={guided} />
    </Html>
  </group>;
}

function ArcReactor() {
  const model = useFittedGLTF(PORTFOLIO_MODEL_URLS.arcReactor, [0.95, 0.37, 0.95], [-Math.PI / 2, 0, 0], {
    castShadow: true,
    textureAnisotropy: 8,
  });
  const placement = useMemo(() => {
    const turnY = new THREE.Group();
    turnY.rotation.y = Math.PI * 1.5;
    const turnZ = new THREE.Group();
    turnZ.rotation.z = Math.PI * 1.5;
    const fitted = new THREE.Group();
    fitted.position.set(...model.position);
    fitted.scale.setScalar(model.scale);
    const shape = model.object.clone(true);
    // The rendered primitive may already carry its fitted transform after a refresh.
    shape.position.set(0, 0, 0); shape.scale.setScalar(1); shape.rotation.set(-Math.PI / 2, 0, 0);
    fitted.add(shape);
    turnZ.add(fitted); turnY.add(turnZ); turnY.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(turnY, true);
    return { bottomOffset: -bounds.min.y, centerY: (bounds.max.y - bounds.min.y) / 2 };
  }, [model]);
  useLayoutEffect(() => { PROJECTS_PIECE_LOCAL_REST.arc.y = 0.04 + placement.centerY; }, [placement]);

  return (
    <group position={[0, placement.bottomOffset, 0]}>
      <group rotation={[0, Math.PI + Math.PI / 2, 0]}>
        <group rotation={[0, 0, Math.PI + Math.PI / 2]}>
          <primitive object={model.object} position={model.position} scale={model.scale} />
        </group>
      </group>
      <pointLight position={[0, 0.22, 0]} intensity={1.1} distance={2.4} color="#79d6ff" />
    </group>
  );
}

function DeskReactor({ active, reducedMotion, onPick }: { active: boolean; reducedMotion: boolean; onPick: () => void }) {
  const lift = useRef<THREE.Group>(null);
  const { invalidate } = useThree();
  useFrame((_, delta) => {
    if (!lift.current) return;
    const target = active ? 0.35 : 0;
    const current = projectsPieceLiftLocalY.arc;
    const next = reducedMotion || Math.abs(current - target) < 0.001 ? target : THREE.MathUtils.damp(current, target, 5, delta);
    projectsPieceLiftLocalY.arc = next;
    lift.current.position.y = 0.04 + next;
    if (next !== target) invalidate();
  });
  useEffect(() => { invalidate(); }, [active, invalidate]);
  useEffect(() => () => { projectsPieceLiftLocalY.arc = 0; }, []);
  return <group ref={lift} name="tour-object-arc" position={[-0.36, 0.04, 0]} onClick={(event) => { event.stopPropagation(); onPick(); }}>
    <Select enabled={active}><Suspense fallback={null}><ArcReactor /></Suspense></Select>
  </group>;
}

const hslTmp = { h: 0, s: 0, l: 0 };

/** True for typical body paints from yellow-green through teal (export was green; car IRL is black). */
function isBodyGreenPaint(color: THREE.Color): boolean {
  color.getHSL(hslTmp);
  const { h, s, l } = hslTmp;
  if (s < 0.07 || l < 0.03 || l > 0.97) return false;
  // Three.js HSL hue 0..1 : green band (lime → forest → teal)
  if (h < 0.16 || h > 0.53) return false;
  const { r, g, b } = color;
  return g >= r - 0.1 && g >= b - 0.1;
}

/** GLB uses a near-black baseColorFactor with green hue; lighting makes it read as green paint. */
function isDarkGreenBodyAlbedo(color: THREE.Color): boolean {
  color.getHSL(hslTmp);
  const { h, s, l } = hslTmp;
  const { r, g, b } = color;
  if (l > 0.14 || s < 0.2) return false;
  if (h < 0.22 || h > 0.52) return false;
  return g >= r - 0.02 && g >= b - 0.02;
}

/** Main sheet metal in honda_cr-v.glb: material name `body`, mesh …body_body… */
function isCrvMainBodySheetMesh(mesh: THREE.Mesh): boolean {
  const n = mesh.name.toLowerCase().replace(/\./g, '');
  return n.includes('body_body');
}

function isCrvMainBodySheetMaterial(mat: THREE.Material): boolean {
  return mat.name.trim().toLowerCase() === 'body';
}

/** `car.body_plate_0` — embossed plate (separate mesh from interior `dark`). */
function isCrvLicensePlateMesh(mesh: THREE.Mesh): boolean {
  const n = mesh.name.toLowerCase().replace(/\./g, '');
  return n.includes('body_plate');
}

function shouldRecolorCrvPaint(mesh: THREE.Mesh, mat: THREE.Material): boolean {
  if (!(mat instanceof THREE.MeshStandardMaterial) && !(mat instanceof THREE.MeshPhysicalMaterial)) {
    return false;
  }
  if (isCrvLicensePlateMesh(mesh) || mat.name.trim().toLowerCase() === 'plate') return false;
  if (mat.transparent && mat.opacity < 0.92) return false;
  if (mat.emissive && mat.emissive.r + mat.emissive.g + mat.emissive.b > 0.35) return false;
  if (isCrvMainBodySheetMesh(mesh) || isCrvMainBodySheetMaterial(mat)) return true;
  return isBodyGreenPaint(mat.color) || isDarkGreenBodyAlbedo(mat.color);
}

function recolorCrvBodyToBlack(root: THREE.Object3D) {
  root.traverse((child) => {
    if (!(child instanceof THREE.Mesh) || !child.material) return;

    const paint = (mat: THREE.Material, slot: number | null) => {
      if (!(mat instanceof THREE.MeshStandardMaterial) && !(mat instanceof THREE.MeshPhysicalMaterial)) return;
      if (!shouldRecolorCrvPaint(child, mat)) return;
      const clone = mat.clone();
      clone.color.setHex(0x060608);
      clone.emissive.setScalar(0);
      if (clone.map) {
        clone.color.multiplyScalar(0.22);
      }
      clone.metalness = Math.min(0.88, clone.metalness + 0.1);
      clone.roughness = Math.min(0.96, clone.roughness + 0.05);
      if (slot !== null && Array.isArray(child.material)) {
        (child.material as THREE.Material[])[slot] = clone;
      } else {
        child.material = clone;
      }
    };

    if (Array.isArray(child.material)) {
      (child.material as THREE.Material[]).forEach((mat, i) => paint(mat, i));
    } else {
      paint(child.material as THREE.Material, null);
    }
  });
}

/** Interior trim + seats share glTF material `dark` with tires; only retint the body_dark mesh. */
function isCrvInteriorDarkMesh(mesh: THREE.Mesh): boolean {
  const n = mesh.name.toLowerCase().replace(/\./g, '');
  return n.includes('body_dark') && !n.includes('wheel') && !n.includes('body_plate');
}

function isCrvSharedDarkMaterial(mat: THREE.Material): boolean {
  return mat.name.trim().toLowerCase() === 'dark';
}

function recolorCrvInteriorDarkToGrey(root: THREE.Object3D) {
  root.traverse((child) => {
    if (!(child instanceof THREE.Mesh) || !child.material || !isCrvInteriorDarkMesh(child)) return;

    const grey = (mat: THREE.Material, slot: number | null) => {
      if (!(mat instanceof THREE.MeshStandardMaterial) && !(mat instanceof THREE.MeshPhysicalMaterial)) return;
      if (!isCrvSharedDarkMaterial(mat)) return;
      const clone = mat.clone();
      clone.color.setHex(0x6d7178);
      clone.emissive.setScalar(0);
      clone.metalness = Math.min(0.35, clone.metalness + 0.05);
      clone.roughness = Math.min(0.96, clone.roughness + 0.12);
      if (slot !== null && Array.isArray(child.material)) {
        (child.material as THREE.Material[])[slot] = clone;
      } else {
        child.material = clone;
      }
    };

    if (Array.isArray(child.material)) {
      (child.material as THREE.Material[]).forEach((mat, i) => grey(mat, i));
    } else {
      grey(child.material as THREE.Material, null);
    }
  });
}

function restoreCrvLicensePlateBlack(root: THREE.Object3D) {
  root.traverse((child) => {
    if (!(child instanceof THREE.Mesh) || !child.material || !isCrvLicensePlateMesh(child)) return;

    const fix = (mat: THREE.Material, slot: number | null) => {
      if (!(mat instanceof THREE.MeshStandardMaterial) && !(mat instanceof THREE.MeshPhysicalMaterial)) return;
      const clone = mat.clone();
      clone.color.setHex(0x050506);
      clone.emissive.setScalar(0);
      clone.metalness = 0;
      clone.roughness = 0.94;
      if (slot !== null && Array.isArray(child.material)) {
        (child.material as THREE.Material[])[slot] = clone;
      } else {
        child.material = clone;
      }
    };

    if (Array.isArray(child.material)) {
      (child.material as THREE.Material[]).forEach((mat, i) => fix(mat, i));
    } else {
      fix(child.material as THREE.Material, null);
    }
  });
}

const plateLetterScratch = {
  v: new THREE.Vector3(),
  off: new THREE.Vector3(),
  inPlane: new THREE.Vector3(),
  nAcc: new THREE.Vector3(),
  scale: new THREE.Vector3(),
  quat: new THREE.Quaternion(),
};

/** Embossed characters sit on `body_dark` (grey); flat plate is `body_plate`. Tint those verts black via vertexColors. */
function blackenCrvPlateLettersOnBodyDark(root: THREE.Object3D) {
  let plate: THREE.Mesh | undefined;
  let bodyDark: THREE.Mesh | undefined;
  root.updateMatrixWorld(true);
  root.traverse((c) => {
    if (!(c instanceof THREE.Mesh)) return;
    if (isCrvLicensePlateMesh(c)) plate = c;
    if (isCrvInteriorDarkMesh(c)) bodyDark = c;
  });
  if (!plate || !bodyDark) return;

  const posAttr = plate.geometry.getAttribute('position') as THREE.BufferAttribute | undefined;
  if (!posAttr) return;

  const localBox = new THREE.Box3().setFromBufferAttribute(posAttr);
  const localSphere = new THREE.Sphere();
  localBox.getBoundingSphere(localSphere);
  const centerW = localSphere.center.clone().applyMatrix4(plate.matrixWorld);
  plate.matrixWorld.decompose(plateLetterScratch.v, plateLetterScratch.quat, plateLetterScratch.scale);
  const maxScale = Math.max(
    Math.abs(plateLetterScratch.scale.x),
    Math.abs(plateLetterScratch.scale.y),
    Math.abs(plateLetterScratch.scale.z),
  );
  const worldRadius = localSphere.radius * maxScale * 1.12;
  const dims = new THREE.Vector3();
  localBox.getSize(dims);
  const sorted = [dims.x, dims.y, dims.z].sort((a, b) => a - b);
  const slab = sorted[0] * maxScale * 6 + Math.max(sorted[1], sorted[2]) * maxScale * 0.03;

  plateLetterScratch.nAcc.set(0, 0, 0);
  const nAttr = plate.geometry.getAttribute('normal') as THREE.BufferAttribute | undefined;
  if (nAttr && nAttr.count > 0) {
    const step = Math.max(1, Math.floor(nAttr.count / 400));
    for (let i = 0; i < nAttr.count; i += step) {
      plateLetterScratch.v.fromBufferAttribute(nAttr, i).transformDirection(plate.matrixWorld);
      plateLetterScratch.nAcc.add(plateLetterScratch.v);
    }
  }
  if (plateLetterScratch.nAcc.lengthSq() < 1e-8) plateLetterScratch.nAcc.set(0, 0, 1);
  else plateLetterScratch.nAcc.normalize();
  const plateN = plateLetterScratch.nAcc;

  const geom = bodyDark.geometry as THREE.BufferGeometry;
  const bodyPos = geom.getAttribute('position') as THREE.BufferAttribute | undefined;
  if (!bodyPos) return;

  geom.deleteAttribute('color');
  const colors = new Float32Array(bodyPos.count * 3);
  const { v, off, inPlane } = plateLetterScratch;

  for (let i = 0; i < bodyPos.count; i++) {
    v.fromBufferAttribute(bodyPos, i).applyMatrix4(bodyDark.matrixWorld);
    const distFromCenter = v.distanceTo(centerW);
    off.copy(v).sub(centerW);
    const along = off.dot(plateN);
    inPlane.copy(off).addScaledVector(plateN, -along);
    const inSlab = Math.abs(along) <= slab;
    const inDisc = inPlane.length() <= worldRadius * 1.05;
    const nearPlate = distFromCenter <= worldRadius * 1.08 && inSlab && inDisc;

    const o = i * 3;
    if (nearPlate) {
      colors[o] = 0.02;
      colors[o + 1] = 0.02;
      colors[o + 2] = 0.02;
    } else {
      colors[o] = 1;
      colors[o + 1] = 1;
      colors[o + 2] = 1;
    }
  }

  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mats = Array.isArray(bodyDark.material) ? bodyDark.material : [bodyDark.material];
  mats.forEach((m) => {
    if (m instanceof THREE.MeshStandardMaterial || m instanceof THREE.MeshPhysicalMaterial) {
      m.vertexColors = true;
    }
  });
}

function CRV({ highlighted = false }: { highlighted?: boolean }) {
  void highlighted;
  const model = useFittedGLTF(PORTFOLIO_MODEL_URLS.crv, [8.4, 3.1, 3.95], [0, Math.PI / 2, 0], {
    castShadow: true,
    textureAnisotropy: 8,
  });

  useLayoutEffect(() => {
    recolorCrvBodyToBlack(model.object);
    recolorCrvInteriorDarkToGrey(model.object);
    restoreCrvLicensePlateBlack(model.object);
    blackenCrvPlateLettersOnBodyDark(model.object);
  }, [model.object]);

  return (
    <group>
      <primitive object={model.object} position={model.position} scale={model.scale} />
    </group>
  );
}

export function GarageScene({
  activeId,
  cameraDebugEnabled,
  hoveredId,
  onHoverChange,
  onCameraPoseChange,
  onSelect,
  projectsModelFocus,
  onProjectsModelSelect,
  hintOutlineUntilMs,
  soloId = null,
  cameraControlled = false,
  loadedItems,
  screenExplorer = true,
  reducedMotion = false,
}: GarageSceneProps) {
  const { gl, invalidate, size } = useThree();
  const textures = useGarageTextures();
  const [viewSettled, setViewSettled] = useState(false);
  const [shadowEpoch, setShadowEpoch] = useState(0);
  useEffect(() => {
    const refresh = () => setShadowEpoch((value) => value + 1);
    window.addEventListener('portfolio:model-ready', refresh);
    return () => window.removeEventListener('portfolio:model-ready', refresh);
  }, []);
  const solo = soloId != null;
  const includeItem = (id: ItemId) => (soloId == null || soloId === id) && (!loadedItems || !['crv', 'laptop', 'projects', 'coffee'].includes(id) || loadedItems.includes(id) || activeId === id);
  const posterTextures = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const loadPoster = (path: string) => {
      const texture = loader.load(path);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 8;
      return texture;
    };

    return {
      juggernog: soloId == null || soloId === 'juggernog' ? loadPoster('/posters/juggernog.jpg') : null,
      stLawrence: soloId == null || soloId === 'stlawrence' ? loadPoster('/posters/st-lawrence.png') : null,
    };
  }, [soloId]);
  const interactionLocked = cameraDebugEnabled || cameraControlled;
  const canHoverItem = (id: ItemId) => !interactionLocked && activeId !== id;
  const carHoverSuppressed = activeId === 'laptop';
  const hintFlashActive = hintOutlineUntilMs !== null && Date.now() < hintOutlineUntilMs;
  const canOutlineItem = (id: ItemId) => {
    if (carHoverSuppressed && id === 'crv') {
      return false;
    }
    if (hintFlashActive && canHoverItem(id)) {
      return true;
    }
    return hoveredId === id && canHoverItem(id);
  };
  const projectsInteriorOutlineActive =
    activeId === 'projects' &&
    (projectsModelFocus !== null || hintFlashActive);
  const modelOutlineActive =
    hintFlashActive ||
    (hoveredId !== null && MODEL_OUTLINE_IDS.includes(hoveredId) && canOutlineItem(hoveredId)) ||
    projectsInteriorOutlineActive;

  useEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.10;
    invalidate();

    return () => {
      gl.toneMappingExposure = 1;
    };
  }, [gl, invalidate]);

  useEffect(() => {
    let cancelled = false;
    const syncPosters = () => {
      if (cancelled) {
        return;
      }
      const pending = [posterTextures.juggernog, posterTextures.stLawrence].filter(Boolean);
      if (pending.length === 0 || pending.every((texture) => texture?.image)) {
        invalidate();
        return;
      }
      requestAnimationFrame(syncPosters);
    };
    syncPosters();
    return () => {
      cancelled = true;
    };
  }, [posterTextures, invalidate]);

  useEffect(() => {
    if (hintOutlineUntilMs == null) {
      return undefined;
    }
    let rafId = 0;
    const tick = () => {
      invalidate();
      if (Date.now() < hintOutlineUntilMs) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [hintOutlineUntilMs, invalidate]);

  useEffect(() => {
    setViewSettled(false);
  }, [activeId, projectsModelFocus]);


  useEffect(() => {
    if ((interactionLocked || hoveredId === activeId) && hoveredId !== null) {
      onHoverChange(null);
    }
  }, [activeId, hoveredId, interactionLocked, onHoverChange]);

  useEffect(() => {
    if (activeId === 'laptop' && hoveredId === 'crv') {
      onHoverChange(null);
    }
  }, [activeId, hoveredId, onHoverChange]);

  useEffect(() => {
    return () => {
      posterTextures.juggernog?.dispose();
      posterTextures.stLawrence?.dispose();
    };
  }, [posterTextures]);

  useCursor(Boolean(hoveredId) && !interactionLocked && hoveredId !== activeId);

  return (
    <>
      <PerspectiveCamera
        makeDefault
        position={defaultCamera.position}
        fov={defaultCamera.fov}
        near={0.1}
        far={solo ? 80 : 60}
      />
      {!cameraControlled ? <CameraRig
        activeId={activeId}
        projectsModelFocus={projectsModelFocus}
        cameraDebugEnabled={cameraDebugEnabled}
        onCameraPoseChange={onCameraPoseChange}
        onViewSettledChange={setViewSettled}
        zoomOut={solo ? (activeId === 'laptop' ? Math.max(1.55, 1.25 / (size.width / size.height)) : 2) : 1}
        reducedMotion={reducedMotion}
      /> : null}
      <WorkshopEnvironment />

      <color attach="background" args={['#171a18']} />
      <fog attach="fog" args={solo ? ['#171a18', 28, 52] : ['#171a18', 27, 48]} />

      <ambientLight intensity={0.32} color="#fff2d9" />
      <hemisphereLight intensity={0.48} color="#d9e9ef" groundColor="#302a20" />
      <directionalLight
        position={[7.5, 8.5, 5.5]}
        intensity={1.7}
        color="#ffe1bb"
        castShadow
        shadow-mapSize-width={1536}
        shadow-mapSize-height={1536}
        shadow-camera-near={1}
        shadow-camera-far={24}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-bias={-0.00008}
      />
      <spotLight
        position={[5.8, 4.9, 1.5]}
        angle={0.54}
        penumbra={0.58}
        intensity={24}
        distance={18}
        decay={1.9}
        color="#ffcf94"
      />
      <spotLight
        position={[-5.8, 4.0, 1.4]}
        angle={0.52}
        penumbra={0.72}
        intensity={18}
        distance={10}
        decay={1.8}
        color="#ffbc72"
      />

      <GarageShell textures={textures} />

      {(() => {
        const garageObjects = (
          <>
            {includeItem('juggernog') && posterTextures.juggernog ? (
              <InteractiveGroup
                id="juggernog"
                hoveredId={hoveredId}
                onHoverChange={onHoverChange}
                onSelect={onSelect}
                hoverEnabled={canHoverItem('juggernog')}
                position={[-6.15, 2.55, -6.88]}
              >
                <Poster
                  texture={posterTextures.juggernog}
                  width={1.58}
                  height={2.1}
                  highlighted={canOutlineItem('juggernog')}
                  frameColor="#564037"
                />
              </InteractiveGroup>
            ) : null}

            {includeItem('stlawrence') && posterTextures.stLawrence ? (
              <InteractiveGroup
                id="stlawrence"
                hoveredId={hoveredId}
                onHoverChange={onHoverChange}
                onSelect={onSelect}
                hoverEnabled={canHoverItem('stlawrence')}
                position={[8.55, 2.62, 2.15]}
                rotation={[0, -Math.PI / 2, 0]}
              >
                <Poster
                  texture={posterTextures.stLawrence}
                  width={1.62}
                  height={2.08}
                  highlighted={canOutlineItem('stlawrence')}
                  frameColor="#121315"
                  backgroundColor="#ffffff"
                  artWidth={1.34}
                  artHeight={1.34}
                  transparent
                />
              </InteractiveGroup>
            ) : null}

            {includeItem('coffee') ? (
              <InteractiveGroup
                id="coffee"
                hoveredId={hoveredId}
                onHoverChange={onHoverChange}
                onSelect={onSelect}
                hoverEnabled={canHoverItem('coffee')}
                position={[-4.28, 1.38, -6.02]}
                rotation={[0, -Math.PI / 2, 0]}
              >
                {solo ? (
                  <Suspense fallback={null}><CoffeeMachine /></Suspense>
                ) : (
                  <Select enabled={canOutlineItem('coffee')}>
                    <Suspense fallback={null}><CoffeeMachine highlighted={canOutlineItem('coffee')} /></Suspense>
                  </Select>
                )}
              </InteractiveGroup>
            ) : null}

            {includeItem('crv') ? (
              <InteractiveGroup
                id="crv"
                visible={!loadedItems || activeId === 'crv'}
                hoveredId={hoveredId}
                onHoverChange={onHoverChange}
                onSelect={onSelect}
                hoverEnabled={canHoverItem('crv') && !carHoverSuppressed}
                hitbox={{ size: [7.4, 3.2, 4.3], position: [0, 1.6, 0] }}
                position={[1.35, 0, -0.15]}
                rotation={[0, Math.PI + 0.18, 0]}
              >
                {solo ? (
                  <Suspense fallback={null}><CRV /></Suspense>
                ) : (
                  <Select enabled={canOutlineItem('crv')}>
                    <Suspense fallback={null}><CRV highlighted={canOutlineItem('crv')} /></Suspense>
                  </Select>
                )}
              </InteractiveGroup>
            ) : null}

            {includeItem('laptop') ? (
              <InteractiveGroup
                id="laptop"
                hoveredId={hoveredId}
                onHoverChange={onHoverChange}
                onSelect={onSelect}
                hoverEnabled={canHoverItem('laptop')}
                position={[0.86, 1.06, 8.32]}
                rotation={[0, 0.04, 0]}
              >
                {solo ? (
                  <Suspense fallback={null}><Laptop
                    active={activeId === 'laptop'}
                    guided={cameraControlled}
                    finderVisible={activeId === 'laptop' && screenExplorer && (cameraControlled || viewSettled)}
                  /></Suspense>
                ) : (
                  <Select enabled={canOutlineItem('laptop')}>
                    <Suspense fallback={null}><Laptop
                      active={activeId === 'laptop'}
                    guided={cameraControlled}
                      finderVisible={activeId === 'laptop' && screenExplorer && (cameraControlled || viewSettled)}
                      highlighted={canOutlineItem('laptop')}
                    /></Suspense>
                  </Select>
                )}
              </InteractiveGroup>
            ) : null}

            {includeItem('projects') ? (
              <InteractiveGroup
                id="projects"
                hoveredId={hoveredId}
                onHoverChange={onHoverChange}
                onSelect={onSelect}
                hoverEnabled={canHoverItem('projects')}
                position={[3.15, 1.06, 7.78]}
                rotation={[0, -0.08, 0]}
              >
                <DeskReactor active={activeId === 'projects'} reducedMotion={reducedMotion} onPick={() => { onSelect('projects'); onProjectsModelSelect('arc'); }} />
              </InteractiveGroup>
            ) : null}

            {includeItem('plate-ny') ? (
              <InteractiveGroup
                id="plate-ny"
                hoveredId={hoveredId}
                onHoverChange={onHoverChange}
                onSelect={onSelect}
                hoverEnabled={canHoverItem('plate-ny')}
                position={[1.7, 4.72, -0.78]}
              >
                <Plate
                  texture={textures.newYorkPlate}
                  width={1.18}
                  height={0.55}
                  highlighted={canOutlineItem('plate-ny')}
                />
              </InteractiveGroup>
            ) : null}

            {includeItem('plate-no') ? (
              <InteractiveGroup
                id="plate-no"
                hoveredId={hoveredId}
                onHoverChange={onHoverChange}
                onSelect={onSelect}
                hoverEnabled={canHoverItem('plate-no')}
                position={[4.35, 4.68, -0.78]}
              >
                <Plate
                  texture={textures.norwayPlate}
                  width={1.92}
                  height={0.56}
                  highlighted={canOutlineItem('plate-no')}
                />
              </InteractiveGroup>
            ) : null}

            {includeItem('plate-hk') ? (
              <InteractiveGroup
                id="plate-hk"
                hoveredId={hoveredId}
                onHoverChange={onHoverChange}
                onSelect={onSelect}
                hoverEnabled={canHoverItem('plate-hk')}
                position={[6.7, 4.56, -0.78]}
              >
                <Plate
                  texture={textures.hongKongPlate}
                  width={1.28}
                  height={0.54}
                  highlighted={canOutlineItem('plate-hk')}
                />
              </InteractiveGroup>
            ) : null}
          </>
        );

        if (solo || cameraControlled) {
          return <>{garageObjects}{!solo ? <ContactShadows key={`${shadowEpoch}-${activeId}`} position={[1.35, 0.025, 0]} opacity={0.52} scale={20} blur={2} far={6} resolution={512} frames={1} /> : null}</>;
        }

        return (
          <>
            <Selection>
              {garageObjects}
              <EffectComposer autoClear={false} multisampling={8}>
                <Outline
                  visibleEdgeColor={HOVER_OUTLINE_COLOR}
                  hiddenEdgeColor={HOVER_OUTLINE_COLOR}
                  edgeStrength={modelOutlineActive ? 34 : 0}
                  pulseSpeed={0}
                  height={1080}
                  blur={false}
                  xRay
                />
              </EffectComposer>
            </Selection>
            <ContactShadows
              key={`${shadowEpoch}-${activeId}`}
              position={[2.8, 0.02, 1.0]}
              opacity={0.56}
              scale={20}
              blur={1.9}
              far={13}
              resolution={768}
              frames={1}
            />
          </>
        );
      })()}
    </>
  );
}
