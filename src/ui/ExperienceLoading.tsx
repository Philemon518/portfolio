import { PixelRunner } from './PixelRunner';

export function ExperienceLoading() {
  return (
    <div className="experience-loading" role="status" aria-live="polite">
      <PixelRunner running />
      <p>Opening the garage...</p>
      <div className="experience-loading__track" aria-hidden="true"><span /></div>
    </div>
  );
}
