import { useEffect } from 'react';
import { useDialogFocus } from '../lib/useDialogFocus';
import { useReducedMotion } from '../lib/useReducedMotion';

const lessons = [
  { id: 'aim', title: 'Aim', description: 'Move one open hand to steer the cursor. Keep the palm in view.' },
  { id: 'click', title: 'Click', description: 'Touch thumb to index finger, then release immediately. One tap makes one click.' },
  { id: 'back', title: 'Go back', description: 'Make a quick fist, then open your hand again.' },
  { id: 'scroll', title: 'Scroll panels', description: 'Make a V with two fingers. Move your hand up or down.' },
];

type Props = { onBegin: () => void; onUseCursor: () => void; onDismiss: () => void };

export function HandInstructionsModal({ onBegin, onUseCursor, onDismiss }: Props) {
  const guide = useDialogFocus();
  const reduced = useReducedMotion();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault();
      onDismiss();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onDismiss]);

  return <div ref={guide} className="gesture-guide" role="dialog" aria-modal="true" aria-labelledby="gesture-title" tabIndex={-1}>
    <div className="gesture-guide__inner">
      <header>
        <button className="gesture-guide__return" type="button" onClick={onDismiss}>← Portfolio</button>
      </header>
      <h2 id="gesture-title">Hand Control</h2>
      <p>Explore the garage with one hand and your webcam.</p>
      <div className="gesture-guide__rule"><b>Click, don’t hold.</b> Aim first. Tap your fingers together, then let go.</div>
      <div className="gesture-guide__grid">
        {lessons.map((lesson) => <article key={lesson.id}>
          <img src={`/hand-instructions/gesture-${lesson.id}-v2.${reduced ? 'png' : 'gif'}?v=blue`} alt="" width={192} height={96} />
          <div><h3>{lesson.title}</h3><p>{lesson.description}</p></div>
        </article>)}
      </div>
      <footer>
        <button className="gesture-guide__start" type="button" onClick={onBegin}>Enable camera & enter <span aria-hidden="true">→</span></button>
        <button className="gesture-guide__start gesture-guide__cursor" type="button" onClick={onUseCursor}>Use Cursor</button>
        <p>Inspired by Jarvis from Iron Man.</p>
      </footer>
    </div>
  </div>;
}
