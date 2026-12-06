import { useLayoutEffect, type RefObject } from 'react';

const clamp = (value: number) => Math.min(1, Math.max(0, value));
function ease(value: number) {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
}

// Sample native scroll once per display frame. Layout is measured separately on resize,
// so reversing direction retraces the same poses without queuing more animations.
export function usePortfolioMotion(root: RefObject<HTMLDivElement>) {
  useLayoutEffect(() => {
    const page = root.current;
    if (!page) return;
    const opening = page.querySelector<HTMLElement>('[data-opening]');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const links = Array.from(page.querySelectorAll<HTMLAnchorElement>('.scroll-nav nav a'));
    const scenes = Array.from(page.querySelectorAll<HTMLElement>('[data-scene]')).map((node) => ({
      node,
      hold: node.closest<HTMLElement>('.scene-hold'),
      parts: Array.from(node.querySelectorAll<HTMLElement>('[data-reveal]')).map((part) => ({
        part, delay: Number(part.dataset.delay) || 0,
      })),
      top: 0, height: 0, pose: '',
    }));
    const intro = scenes.find(({ node }) => node.id === 'intro');
    let height = 1;
    let lastPassage = -1;
    let frame = 0;
    let needsMeasure = true;

    function paint() {
      frame = 0;
      const y = window.scrollY;
      if (needsMeasure) {
        height = Math.max(1, window.innerHeight);
        for (const scene of scenes) {
          const rect = (scene.hold ?? scene.node).getBoundingClientRect();
          if (scene.hold) {
            // A tall page can still be read from top to bottom on a phone.
            const center = Math.min(0, (height - scene.node.offsetHeight) / 2);
            scene.node.style.setProperty('--hold-top', `${center}px`);
          }
          scene.top = rect.top + y;
          scene.height = rect.height;
        }
        needsMeasure = false;
      }

      let current = 'title';
      for (const scene of scenes) {
        const { node, top, height: size, parts } = scene;
        const offset = (top - y) / height;
        if (offset <= .49) current = node.id;
        const arrival = clamp(1 - offset);
        const departure = clamp(1 - (top + size - y) / height);
        // An offscreen scene only needs its final pose written once.
        const pose = offset >= 1 ? 'before' : top + size <= y ? 'after' : 'visible';
        if (pose !== 'visible' && scene.pose === pose) continue;
        scene.pose = pose;
        node.style.setProperty('--arrival', (motion.matches ? 1 : arrival).toFixed(4));
        node.style.setProperty('--departure', (motion.matches ? 0 : departure).toFixed(4));
        for (const { part, delay } of parts) {
          const reveal = motion.matches ? 1 : ease((arrival - .05 - delay) / (.77 - delay));
          part.style.setProperty('--reveal', reveal.toFixed(4));
        }
      }

      const titleHold = intro ? Math.max(0, intro.top - height) : 0;
      const passage = clamp((y - titleHold) / height);
      if (opening && passage !== lastPassage) {
        lastPassage = passage;
        opening.style.setProperty('--passage', passage.toFixed(4));
        opening.style.setProperty('--title-exit', (motion.matches ? 0 : ease((passage - .02) / .70)).toFixed(4));
      }

      if (root.current && root.current.dataset.chapter !== current) {
        root.current.dataset.chapter = current;
        for (const link of links) {
          if (link.hash === '#' + current) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        }
      }
    }
    function queue() { if (!frame) frame = requestAnimationFrame(paint); }
    function measure() { needsMeasure = true; queue(); }
    function reset() {
      lastPassage = -1;
      for (const scene of scenes) scene.pose = '';
      measure();
    }
    paint();
    const observer = new ResizeObserver(measure);
    observer.observe(page);
    for (const { node } of scenes) observer.observe(node);
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', measure);
    motion.addEventListener('change', reset);
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', measure);
      motion.removeEventListener('change', reset);
      cancelAnimationFrame(frame);
    };
  }, [root]);
}
