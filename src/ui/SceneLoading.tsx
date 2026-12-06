import { useProgress } from '@react-three/drei';
import { PixelRunner } from './PixelRunner';

export function SceneLoading() {
  const { active, progress } = useProgress();
  if (!active) return null;

  return (
    <div className="experience-loading experience-loading--scene" role="status" aria-live="polite">
      <PixelRunner running />
      <p>Preparing your experience</p>
      <progress className="experience-loading__progress" max="100" value={progress} aria-label="Garage assets loaded" />
      <span className="experience-loading__status">LOADING OBJECTS · {Math.round(progress)}%</span>
    </div>
  );
}
