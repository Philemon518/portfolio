import { Canvas } from '@react-three/fiber';
import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { ItemId, portfolioItems } from '../data/portfolioItems';
import { GarageScene } from '../scene/GarageScene';
import { CanvasErrorBoundary } from './CanvasErrorBoundary';
import { DetailHud, type ProjectsModelFocus } from './DetailHud';
import { useReducedMotion } from '../lib/useReducedMotion';

export default function MobileGarageStage({
  activeId,
  onBackToList,
  showStory = true,
  onCloseStory,
}: {
  activeId: ItemId;
  onBackToList: () => void;
  showStory?: boolean;
  onCloseStory?: () => void;
}) {
  const [hoveredId, setHoveredId] = useState<ItemId | null>(null);
  const [projectsModelFocus, setProjectsModelFocus] = useState<ProjectsModelFocus>(null);
  const reducedMotion = useReducedMotion();

  const handleHudBack = useCallback(() => {
    if (showStory && onCloseStory) {
      onCloseStory();
      return;
    }
    const projectBack = document.querySelector<HTMLButtonElement>('.project-explorer__back:not(:disabled)');
    if (projectBack?.getClientRects().length) {
      projectBack.click();
      return;
    }
    if (document.querySelector('[data-laptop-demo-overlay="true"]')) {
      window.dispatchEvent(new CustomEvent('portfolio:laptop-demo-back'));
      return;
    }
    if (activeId === 'projects' && projectsModelFocus) {
      setProjectsModelFocus(null);
      setHoveredId(null);
      return;
    }
    onBackToList();
  }, [activeId, onBackToList, onCloseStory, projectsModelFocus, showStory]);

  useEffect(() => {
    setProjectsModelFocus(null);
    setHoveredId(null);
  }, [activeId]);

  useEffect(() => {
    if (activeId === 'projects' && projectsModelFocus === 'arc') {
      document.title = 'Real Life Iron Man Arc Reactor | Garage Portfolio';

    } else {
      document.title = `${portfolioItems[activeId].name} | Garage Portfolio`;
    }
  }, [activeId, projectsModelFocus]);

  useLayoutEffect(() => {
    document.body.classList.add('mobile-garage');
    return () => document.body.classList.remove('mobile-garage');
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented && !(event.target instanceof HTMLSelectElement)) {
        handleHudBack();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleHudBack]);

  return (
    <div className="app-shell app-shell--mobile">
      <CanvasErrorBoundary>
        <Canvas
          shadows
          frameloop="demand"
          dpr={activeId === 'laptop' ? [1.5, 2] : [1, 1.25]}
          style={{ position: 'relative', zIndex: 0 }}
          gl={{ antialias: true, alpha: false, powerPreference: 'low-power' }}
          onPointerMissed={() => {
            if (activeId === 'projects' && projectsModelFocus) {
              setProjectsModelFocus(null);
              return;
            }
            if (!onCloseStory) onBackToList();
          }}
        >
          <GarageScene
            soloId={activeId}
            reducedMotion={reducedMotion}
            activeId={activeId}
            cameraDebugEnabled={false}
            hoveredId={hoveredId}
            onHoverChange={setHoveredId}
            onCameraPoseChange={() => {}}
            onSelect={() => {}}
            projectsModelFocus={projectsModelFocus}
            onProjectsModelSelect={setProjectsModelFocus}
            hintOutlineUntilMs={null}
          />
        </Canvas>
      </CanvasErrorBoundary>
      <div id="garage-story" hidden={!showStory}>
        {showStory && <DetailHud activeId={activeId} projectsModelFocus={projectsModelFocus} onBack={handleHudBack} />}
      </div>
    </div>
  );
}
