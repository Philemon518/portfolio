import { Canvas } from '@react-three/fiber';
import { useProgress } from '@react-three/drei';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { guidedTour } from '../data/guidedTour';
import type { ItemId } from '../data/portfolioItems';
import { useMediaQuery, useReducedMotion } from '../lib/useReducedMotion';
import { sampleTourScroll, tourProgressToScroll, type TourSectionBounds } from '../lib/tourScroll';
import { GarageScene } from '../scene/GarageScene';
import { TourCamera } from '../scene/TourCamera';
import { CanvasErrorBoundary } from './CanvasErrorBoundary';
import { DetailHud, type ProjectsModelFocus } from './DetailHud';
import { PixelRunner } from './PixelRunner';
import { TourChapterContent } from './TourChapterContent';
import { TourChapterMedia } from './TourChapterMedia';
import { hasTourMedia } from '../data/tourMedia';
import { ProjectExplorer } from './ProjectExplorer';

type Props = { initialProgress: number; onExit: () => void; onHandControl: (progress: number) => void; handControlAvailable: boolean };
const noop = () => {};

function TourAssetStatus() {
  const { active } = useProgress();
  return active ? <span className="tour-asset-status" role="status"><i aria-hidden="true" /> Loading the next object</span> : null;
}

export default function GuidedTourApp({ initialProgress, onExit, onHandControl, handControlAvailable }: Props) {
  const containerRef = useRef<HTMLElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const runnerRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLSpanElement>(null);
  const progress = useRef(initialProgress);
  const invalidateRef = useRef<(() => void) | null>(null);
  const sectionBounds = useRef<TourSectionBounds[]>([]);
  const lastViewport = useRef({ width: 0, height: 0 });
  const openerRef = useRef<HTMLElement | null>(null);
  const detailRef = useRef<HTMLDivElement>(null);
  const [chapterIndex, setChapterIndex] = useState(Math.min(8, Math.round(initialProgress)));
  const [loadedItems, setLoadedItems] = useState<ItemId[]>(() => guidedTour.slice(Math.min(8, Math.round(initialProgress)), Math.min(8, Math.round(initialProgress)) + 2).map((item) => item.id));
  const [detailId, setDetailId] = useState<ItemId | null>(null);
  const [projectsFocus, setProjectsFocus] = useState<ProjectsModelFocus>(null);
  const [hoveredId, setHoveredId] = useState<ItemId | null>(null);
  const mobile = useMediaQuery('(max-width: 759px)');
  const systemReducedMotion = useReducedMotion();
  const [lessMotion, setLessMotion] = useState(() => {
    try { return sessionStorage.getItem('portfolio4:less-motion') === 'true'; } catch { return false; }
  });
  const reducedMotion = systemReducedMotion || lessMotion;
  const chapter = guidedTour[chapterIndex];

  const readScroll = useCallback(() => {
    const root = scrollRef.current;
    if (!root || detailId) return;
    const next = sampleTourScroll(root.scrollTop, sectionBounds.current, root.clientHeight);
    progress.current = next;
    const index = Math.min(8, Math.round(next));
    setChapterIndex((old) => old === index ? old : index);
    setLoadedItems((old) => {
      const nextItems = guidedTour.slice(index, index + 2).map((item) => item.id);
      return nextItems.every((id) => old.includes(id)) ? old : Array.from(new Set([...old, ...nextItems]));
    });
    if (progressBarRef.current) progressBarRef.current.style.transform = `scaleX(${Math.min(8, next) / 8})`;
    invalidateRef.current?.();
  }, [detailId]);

  useLayoutEffect(() => {
    const root = scrollRef.current;
    if (!root) return;
    const measure = () => {
      const restorePosition = !sectionBounds.current.length || lastViewport.current.width !== root.clientWidth || lastViewport.current.height !== root.clientHeight;
      sectionBounds.current = Array.from(root.querySelectorAll<HTMLElement>('.tour-section')).map((section) => ({ top: section.offsetTop, height: section.offsetHeight }));
      if (restorePosition) root.scrollTop = tourProgressToScroll(progress.current, sectionBounds.current, root.clientHeight);
      lastViewport.current = { width: root.clientWidth, height: root.clientHeight };
      readScroll();
      invalidateRef.current?.();
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    root.querySelectorAll('.tour-section').forEach((section) => observer.observe(section));
    if (!detailId) root.focus({ preventScroll: true });
    return () => observer.disconnect();
  }, [detailId, readScroll]);

  const goTo = useCallback((index: number) => {
    scrollRef.current?.scrollTo({ top: sectionBounds.current[Math.max(0, Math.min(8, index))]?.top ?? 0, behavior: reducedMotion || Math.abs(index - progress.current) > 1.4 ? 'instant' : 'smooth' });
  }, [reducedMotion]);

  useEffect(() => {
    const nextChapter = () => goTo(6);
    window.addEventListener('portfolio:continue-tour', nextChapter);
    return () => window.removeEventListener('portfolio:continue-tour', nextChapter);
  }, [goTo]);

  useEffect(() => {
    const main = containerRef.current;
    const root = scrollRef.current;
    if (!main || !root || detailId) return;
    const onWheel = (event: WheelEvent) => {
      if (event.defaultPrevented || event.ctrlKey || !(event.target instanceof Element) || !event.target.closest('.project-explorer') || event.target.closest('.tour-scroll')) return;
      // Let the application scroll its own content first. At either edge, resume the tour.
      let node: Element | null = event.target;
      while (node && !node.classList.contains('project-explorer')) {
        if (node instanceof HTMLElement && /auto|scroll/.test(getComputedStyle(node).overflowY) && node.scrollHeight > node.clientHeight + 1) {
          if ((event.deltaY > 0 && node.scrollTop + node.clientHeight < node.scrollHeight - 1) || (event.deltaY < 0 && node.scrollTop > 1)) return;
        }
        node = node.parentElement;
      }
      event.preventDefault();
      root.scrollTop += event.deltaY * (event.deltaMode === 1 ? 18 : event.deltaMode === 2 ? root.clientHeight : 1);
    };
    main.addEventListener('wheel', onWheel, { passive: false });
    return () => main.removeEventListener('wheel', onWheel);
  }, [detailId]);

  const closeDetail = useCallback(() => {
    setDetailId(null);
    setProjectsFocus(null);
    setHoveredId(null);
    requestAnimationFrame(() => {
      openerRef.current?.focus({ preventScroll: true });
      invalidateRef.current?.();
    });
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (detailId) {
        if (event.key === 'Escape') {
          event.preventDefault();
          if (document.querySelector('[data-laptop-demo-overlay="true"], .laptop-text-page-overlay')) {
            window.dispatchEvent(new CustomEvent('portfolio:laptop-demo-back'));
          } else closeDetail();
        }
        if (event.key === 'Tab' && !document.querySelector('[data-laptop-demo-overlay="true"], .laptop-text-page-overlay')) {
          const nodes = Array.from(detailRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], iframe, [tabindex="0"]') ?? []).filter((el) => el.getClientRects().length > 0);
          if (!nodes.length) return;
          if (event.shiftKey && document.activeElement === nodes[0]) { event.preventDefault(); nodes[nodes.length - 1].focus(); }
          if (!event.shiftKey && document.activeElement === nodes[nodes.length - 1]) { event.preventDefault(); nodes[0].focus(); }
        }
        return;
      }
      const target = event.target as HTMLElement;
      if (target.closest('.project-explorer') || target.matches('input, textarea, select') || target.isContentEditable) return;
      if (['PageDown', 'PageUp', 'ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) {
        event.preventDefault();
        goTo(event.key === 'Home' ? 0 : event.key === 'End' ? 8 : chapterIndex + (['PageDown', 'ArrowRight'].includes(event.key) ? 1 : -1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [chapterIndex, closeDetail, detailId, goTo]);

  useEffect(() => {
    document.title = `${chapter.label} · Guided Tour | Philemon Mulunda`;
  }, [chapter.label]);

  useEffect(() => {
    if (mobile && detailId) document.body.classList.add('mobile-garage');
    return () => document.body.classList.remove('mobile-garage');
  }, [detailId, mobile]);

  useEffect(() => {
    if (detailId) detailRef.current?.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
  }, [detailId]);

  const openDetail = (index: number) => {
    const item = guidedTour[index];
    if (item.id === 'laptop') { goTo(5); return; }
    openerRef.current = document.activeElement as HTMLElement;
    setDetailId(item.id);
    setProjectsFocus(item.focus ?? null);
  };

  return (
    <main ref={containerRef} data-chapter={chapter.id} className={`guided-tour ${detailId ? 'guided-tour--detail' : ''} ${reducedMotion ? 'guided-tour--reduced' : ''}`}>
      <h1 className="tour-sr-only">A guided tour of Philemon Mulunda’s portfolio</h1>
      <div className="tour-scene" aria-hidden={!detailId && chapter.id !== 'laptop'}>
        <CanvasErrorBoundary>
          <Canvas shadows dpr={mobile ? [1, 1.25] : [1, 1.65]} frameloop="demand" gl={{ antialias: true, powerPreference: mobile ? 'low-power' : 'high-performance' }}>
            <GarageScene
              activeId={detailId ?? chapter.id}
              cameraControlled={!detailId}
              loadedItems={loadedItems}
              screenExplorer={!mobile}
              reducedMotion={reducedMotion}
              cameraDebugEnabled={false}
              hoveredId={hoveredId}
              onHoverChange={setHoveredId}
              onCameraPoseChange={noop}
              onSelect={(id) => {
                if (id === 'laptop') { closeDetail(); goTo(5); return; }
                if (detailId) { setDetailId(id); setProjectsFocus(id === 'projects' ? 'arc' : null); }
              }}
              projectsModelFocus={detailId ? projectsFocus : chapter.focus ?? null}
              onProjectsModelSelect={setProjectsFocus}
              hintOutlineUntilMs={null}
              soloId={mobile && detailId ? detailId : null}
            />
            {!detailId ? <TourCamera progress={progress} invalidateRef={invalidateRef} runner={runnerRef} container={containerRef} reducedMotion={reducedMotion} /> : null}
          </Canvas>
        </CanvasErrorBoundary>
      </div>

      {!detailId ? <><div className="tour-vignette tour-vignette--left" aria-hidden="true" /><div className="tour-vignette tour-vignette--right" aria-hidden="true" /></> : null}

      <header className="tour-header" aria-hidden={Boolean(detailId)}>
        <button type="button" onClick={onExit} className="tour-menu" tabIndex={detailId ? -1 : 0}><span aria-hidden="true">←</span> MENU</button>
        <span className="tour-header__brand"><span className="tour-pixel-mark" aria-hidden="true" /> PHILEMON MULUNDA <span>/ THE GARAGE</span></span>
        <div className="tour-header__links">
          <button type="button" data-motion-toggle aria-pressed={reducedMotion} disabled={systemReducedMotion} tabIndex={detailId ? -1 : 0} onClick={() => {
            setLessMotion(!lessMotion);
            try { sessionStorage.setItem('portfolio4:less-motion', String(!lessMotion)); } catch { /* Storage can be unavailable in private browsing. */ }
          }}>{reducedMotion ? 'LESS MOTION ON' : 'LESS MOTION'}</button>
          {handControlAvailable ? <button type="button" data-hand-control tabIndex={detailId ? -1 : 0} onClick={() => onHandControl(progress.current)}><span aria-hidden="true">✳</span> HAND CONTROL</button> : null}
          <a href="/Philemon_Mulunda_Resume.pdf?v=5e2b7eca" target="_blank" rel="noopener noreferrer" tabIndex={detailId ? -1 : 0}>RÉSUMÉ <span aria-hidden="true">↗</span></a>
        </div>
      </header>

      <div
        className={`tour-scroll ${detailId ? 'tour-scroll--paused' : ''}`}
        ref={scrollRef}
        onScroll={readScroll}
        tabIndex={detailId ? -1 : 0}
        aria-label="Guided portfolio tour — scroll down to explore nine objects"
        role="region"
        aria-hidden={Boolean(detailId)}
      >
        {guidedTour.map((item, index) => (
          <section className={`tour-section ${hasTourMedia(item.id) ? 'tour-section--media' : ''} ${item.id === 'laptop' ? 'tour-section--laptop' : ''}`} data-story-side={item.side} id={`chapter-${item.id}`} key={item.id} aria-labelledby={`tour-title-${item.id}`}>
            <article className="tour-story">
              <p className="tour-eyebrow"><span>{String(index + 1).padStart(2, '0')}</span><i aria-hidden="true" />{item.category}</p>
              <p className="tour-object-label">{item.label}</p>
              <h2 id={`tour-title-${item.id}`}>{item.title}</h2>
              {item.id === 'laptop' && mobile ? <div className="tour-mobile-explorer"><ProjectExplorer guided /></div> : null}
              <TourChapterContent id={item.id} />
              <ul className="tour-tags" aria-label="Highlights">{item.tags.map((tag) => <li key={tag}>{tag}</li>)}</ul>
              {item.id !== 'laptop' ? <button className="tour-story-link" type="button" tabIndex={detailId ? -1 : 0} onClick={() => openDetail(index)}>{item.action}<span aria-hidden="true">↗</span></button> : null}
              {index === 8 ? (
                <div className="tour-ending"><p>That’s the garage. Let’s build something.</p><a href="mailto:pwmulu25@stlawu.edu" tabIndex={detailId ? -1 : 0}>GET IN TOUCH ↗</a></div>
              ) : <p className="tour-next-label"><span aria-hidden="true">↓</span> NEXT / {guidedTour[index + 1].label}</p>}
            </article>
            {hasTourMedia(item.id) ? <TourChapterMedia id={item.id} /> : null}
          </section>
        ))}
      </div>

      {!detailId ? (
        <>
          <nav className="tour-index" aria-label="Tour chapters">
            {guidedTour.map((item, index) => <button key={item.id} type="button" aria-label={`${index + 1}. ${item.label}`} aria-current={chapterIndex === index ? 'step' : undefined} onClick={() => goTo(index)}><span>{String(index + 1).padStart(2, '0')}</span><i aria-hidden="true" /><span className="tour-index__label">{item.label}</span></button>)}
          </nav>
          <div className="tour-runner" ref={runnerRef} aria-hidden="true"><PixelRunner /><span className="tour-runner__shadow" /></div>
          <footer className="tour-footer">
            <span className="tour-footer__hint"><span aria-hidden="true">↓</span> SCROLL TO EXPLORE</span>
            <div className="tour-footer__progress"><span ref={progressBarRef} /></div>
            <span className="tour-footer__count">{String(chapterIndex + 1).padStart(2, '0')} <span>/</span> 09</span>
          </footer>
          <TourAssetStatus />
        </>
      ) : (
        <div className="tour-detail" ref={detailRef} role="dialog" aria-modal="true" aria-label={`${chapter.label} — explore the object`}>
          <div className="tour-detail__toolbar">
            <button type="button" onClick={closeDetail}>← BACK TO TOUR</button>
            <span>EXPLORE THE OBJECT / {chapter.label.toUpperCase()}</span>
          </div>
          <DetailHud activeId={detailId} projectsModelFocus={projectsFocus} onBack={closeDetail} />
        </div>
      )}
    </main>
  );
}
