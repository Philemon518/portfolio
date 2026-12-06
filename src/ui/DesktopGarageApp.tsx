import { Canvas } from '@react-three/fiber';
import { useCallback, useEffect, useState } from 'react';
import { ItemId, portfolioItems } from '../data/portfolioItems';
import { SceneLoading } from './SceneLoading';
import { GarageScene } from '../scene/GarageScene';
import { useHandUiStore } from '../stores/handUiStore';
import { usePointerStore } from '../stores/pointerStore';
import { CanvasErrorBoundary } from './CanvasErrorBoundary';
import { DetailHud } from './DetailHud';
import { HandInstructionsModal } from './HandInstructionsModal';
import { HudCamera } from './HudCamera';
import { MousePointerSync } from './MousePointerSync';
import { clearHandPointerHover, useSyntheticHandPointer } from './syntheticHandPointer';
import { VirtualCursor } from './VirtualCursor';

type Props = { onReturnToPortfolio: () => void };

export default function DesktopGarageApp({ onReturnToPortfolio }: Props) {
  const [activeId, setActiveId] = useState<ItemId | null>(null);
  const [hoveredId, setHoveredId] = useState<ItemId | null>(null);
  const handMode = useHandUiStore((s) => s.handMode);
  const setHandMode = useHandUiStore((s) => s.setHandMode);
  const [showHandInstructions, setShowHandInstructions] = useState(true);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const [projectsModelFocus, setProjectsModelFocus] = useState<'arc' | null>(null);
  const [hintOutlineUntilMs, setHintOutlineUntilMs] = useState<number | null>(null);
  const activeItem = activeId ? portfolioItems[activeId] : null;

  const clearDetail = useCallback(() => {
    setActiveId(null);
    setHoveredId(null);
    setProjectsModelFocus(null);
  }, []);

  const handleHudBack = useCallback(() => {
    const folderBack = document.querySelector<HTMLButtonElement>('.project-explorer [aria-label="Back to project folder"]');
    if (folderBack && folderBack.getClientRects().length) {
      folderBack.click();
      return;
    }
    if (document.querySelector('[data-laptop-demo-overlay="true"]')) {
      window.dispatchEvent(new CustomEvent('portfolio:laptop-demo-back'));
      return;
    }
    clearDetail();
  }, [clearDetail]);

  const returnToPortfolio = useCallback(() => {
    setHandMode(false);
    onReturnToPortfolio();
  }, [onReturnToPortfolio, setHandMode]);

  const beginHandMode = useCallback(() => {
    setCameraError(null);
    usePointerStore.getState().setVisible(false);
    setShowHandInstructions(false);
    setHandMode(true);
  }, [setHandMode]);

  const useCursor = useCallback(() => {
    setHandMode(false);
    setShowHandInstructions(false);
  }, [setHandMode]);

  const handleCameraError = useCallback((message: string) => {
    setCameraError(message);
    setHandMode(false);
  }, [setHandMode]);

  useEffect(() => {
    if (hintOutlineUntilMs == null) {
      return undefined;
    }
    const delay = Math.max(0, hintOutlineUntilMs - Date.now());
    const id = window.setTimeout(() => setHintOutlineUntilMs(null), delay);
    return () => clearTimeout(id);
  }, [hintOutlineUntilMs]);

  const onSynthetic = useSyntheticHandPointer();
  useEffect(() => () => { useHandUiStore.getState().setHandMode(false); }, []);
  useEffect(() => {
    document.body.classList.toggle('hand-mode', handMode);
    return () => document.body.classList.remove('hand-mode');
  }, [handMode]);

  useEffect(() => {
    if (!handMode) {
      clearHandPointerHover();
    }
  }, [handMode]);

  useEffect(() => {
    const s = usePointerStore.getState();
    if (handMode) {
      s.setFromClient(s.clientX, s.clientY, 'hand');
    } else {
      s.setFromClient(s.clientX, s.clientY, 'mouse');
    }
  }, [handMode]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) {
        handleHudBack();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleHudBack]);

  useEffect(() => {
    if (!activeItem) {
      document.title = 'Garage Portfolio';
      return;
    }
    if (activeId === 'projects' && projectsModelFocus === 'arc') {
      document.title = 'Real Life Iron Man Arc Reactor | Garage Portfolio';

    } else {
      document.title = `${activeItem.name} | Garage Portfolio`;
    }
  }, [activeItem, activeId, projectsModelFocus]);

  if (showHandInstructions) {
    return <HandInstructionsModal onBegin={beginHandMode} onUseCursor={useCursor} onDismiss={returnToPortfolio} />;
  }

  const canvasDpr: [number, number] = handMode
    ? [1, 1.25]
    : activeId === 'projects' && projectsModelFocus === 'arc'
      ? [1, 1.25]
      : [1.25, 2];

  return (
    <div className="app-shell app-shell--portfolio4">
      <button className="experience-menu-return" type="button" onClick={returnToPortfolio}>
        <span aria-hidden="true">←</span> Portfolio
      </button>
      <CanvasErrorBoundary>
        <Canvas
          shadows
          frameloop={handMode ? 'always' : 'demand'}
          dpr={canvasDpr}
          style={{ position: 'relative', zIndex: 0 }}
          gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
          onPointerMissed={() => {
            if (activeId !== 'laptop') clearDetail();
          }}
        >
          <GarageScene
            activeId={activeId}
            cameraDebugEnabled={false}
            hoveredId={hoveredId}
            onHoverChange={setHoveredId}
            onCameraPoseChange={() => {}}
            onSelect={id => { if (activeId !== 'laptop') setActiveId(id); }}
            projectsModelFocus={projectsModelFocus}
            onProjectsModelSelect={setProjectsModelFocus}
            hintOutlineUntilMs={hintOutlineUntilMs}
          />
        </Canvas>
      </CanvasErrorBoundary>

      <SceneLoading />
      <DetailHud activeId={activeId} projectsModelFocus={projectsModelFocus} onBack={handleHudBack} />

      <div className="hand-mode-dock">
        <div className="hand-mode-funway-stack">
          {handMode ? <HudCamera
            onSynthetic={onSynthetic}
            onFistBack={handleHudBack}
            onUseCursor={useCursor}
            onCameraError={handleCameraError}
          /> : <>
            <button type="button" className="hud-funway-btn clickable-hover" onClick={beginHandMode}>Use Hand Control</button>
            {cameraError && <p className="garage-camera-error" role="status">{cameraError}</p>}
          </>}
          <button type="button" className="hud-funway-btn clickable-hover" onClick={() => setHintOutlineUntilMs(Date.now() + 1000)} title="Highlight the nine interactive objects">Show objects</button>
        </div>
      </div>

      <VirtualCursor />
      <MousePointerSync />
    </div>
  );
}
