import { engineeringProjects } from '../data/engineeringProjects';
import { ProjectFolder, ProjectIcon } from './ProjectFolder';
import type { SummerWeek } from './ProjectPosts';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { laptopProjects, type ProjectAction, type ProjectId } from '../data/laptopProjects';
import { usePortfolioMotion } from '../lib/usePortfolioMotion';
import { ProjectWorkspace } from './ProjectWorkspace';
import HarbourScene from './HarbourScene';
import PortfolioContact from './PortfolioContact';
import ExperienceTimeline from './ExperienceTimeline';
import { ProjectsScene, StackScene } from './WorkScenes';

type Props = { returnDistanceFromBottom: number | null; onEnterGarage?: () => void };
const navGroups = [
  [['intro', 'Intro'], ['projects', 'Projects']],
  [['stack', 'Skill Stack'], ['experience', 'Experience'], ['contact', 'Contact']],
] as const;

function ProjectDialog({ id, onClose }: { id: ProjectId; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [action, setAction] = useState<ProjectAction | null>(null);
  const project = laptopProjects.find((item) => item.id === id)!;
  const [week, setWeek] = useState<SummerWeek | null>(null);
  const controls = useRef<HTMLDivElement>(null);
  const app = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = dialog.current;
    const opener = document.activeElement as HTMLElement | null;
    node?.showModal();
    return () => {
      node?.close();
      opener?.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    if (action) app.current?.focus({ preventScroll: true });
  }, [action]);

  const back = () => {
    setAction(null);
    requestAnimationFrame(() => controls.current?.querySelector<HTMLButtonElement>(action?.project === 'engineering' ? `[data-entry="${action.entry}"]` : 'button')?.focus({ preventScroll: true }));
  };

  return <dialog className={`scroll-project-dialog${action?.view === 'notes' ? ' scroll-project-dialog--notes' : ''}`} ref={dialog} aria-labelledby="scroll-project-name" onCancel={(event) => {
    event.preventDefault();
    if (action) back();
    else if (week) setWeek(null);
    else onClose();
  }} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="scroll-project-dialog__inner">
      <header>
        <div className="project-folder-title"><ProjectIcon project={project} /><h2 id="scroll-project-name" data-brand={project.id}>{action?.project === 'engineering' ? engineeringProjects[action.entry].title : week?.title ?? project.name}</h2></div>
        <button type="button" onClick={onClose} aria-label="Close project folder">×</button>
      </header>
      {action ? <>
        <button className="scroll-project-dialog__back" type="button" onClick={back}>← {action.project === 'engineering' ? 'Back to Engineering' : 'Back to folder'}</button>
        <div className="project-explorer scroll-project-dialog__app" tabIndex={-1} ref={app}>
          <ProjectWorkspace action={action} week={week} onClose={back} />
        </div>
      </> : <div className="scroll-project-dialog__details" ref={controls}>
        {!week && <p>{project.description}</p>}
        {!week && <div className="scroll-tags">{project.stack.map((item) => <span key={item}>{item}</span>)}</div>}
        <ProjectFolder project={project} week={week} onSelect={setWeek} onOpen={setAction} />
      </div>}
    </div>
  </dialog>;
}

function IntroBadge() {
  const slot = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = slot.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => {
      node.dataset.dropped = String(entry.isIntersecting || entry.boundingClientRect.bottom <= 0);
    }, { rootMargin: '0px 0px -22% 0px' });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return <div className="intro-badge-slot" ref={slot}>
    <figure className="intro-badge">
      <div className="intro-badge__slot" aria-hidden="true"><i className="intro-badge__lanyard" /></div>
      <img src="/phil-intro-portrait.jpg" width="800" height="800" alt="Portrait of Philemon Weiming Mulunda" decoding="async" />
      <figcaption>
        <strong>Philemon Weiming Mulunda</strong>
        <ul><li>Consultant</li><li>Engineer</li><li>Entrepreneur</li></ul>
        <div className="intro-badge__school">St. Lawrence University</div>
      </figcaption>
    </figure>
  </div>;
}

function goToSection(id: string) {
  const target = document.getElementById(id);
  if (!target) return;
  target.focus({ preventScroll: true });
  (target.closest('.scene-hold') ?? target).scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
}

export default function ScrollPortfolio({ returnDistanceFromBottom, onEnterGarage }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const [openProject, setOpenProject] = useState<ProjectId | null>(null);
  const mobileLayout = !onEnterGarage;
  useLayoutEffect(() => {
    document.title = 'Philemon Weiming Mulunda — Portfolio';
    const garageButton = root.current?.querySelector<HTMLButtonElement>('.portfolio-contact__enter');
    if (returnDistanceFromBottom !== null && garageButton) {
      const bottom = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      window.scrollTo({ top: Math.max(0, bottom - returnDistanceFromBottom), behavior: 'instant' });
      garageButton.focus({ preventScroll: true });
    } else {
      const requested = document.getElementById(returnDistanceFromBottom !== null ? 'contact' : window.location.hash.slice(1));
      const first = requested?.matches('[data-scene]') ? requested : document.getElementById('title');
      (first?.closest('.scene-hold') ?? first)?.scrollIntoView({ behavior: 'instant' });
      first?.focus({ preventScroll: true });
    }
  }, [returnDistanceFromBottom]);
  usePortfolioMotion(root);

  return <div className="scroll-portfolio" ref={root}>
    <header className="scroll-nav">
      <nav aria-label="Portfolio sections">
        {navGroups.map((links) => <div className="scroll-nav__links" key={links[0][0]}>
          {links.map(([id, label]) => <a key={id} href={`#${id}`} onClick={(event) => {
            event.preventDefault();
            goToSection(id);
          }}>{label}</a>)}
        </div>)}
      </nav>
    </header>
    <main>
      <div className="scroll-opening" data-opening>
        <div className="scroll-opening__backdrop" aria-hidden="true">
          <HarbourScene /><div className="scroll-opening__shade" />
        </div>
        <div className="scene-hold scene-hold--title">
        <section id="title" className="scroll-title" tabIndex={-1} data-scene aria-labelledby="scroll-name">
          <div className="scroll-title__type">
            <p className="scroll-title__kicker">Personal portfolio</p>
            <h1 id="scroll-name">
              <span>Philemon <span className="scroll-title__middle">Weiming</span></span>{' '}
              <span>Mulunda<span className="scroll-title__period" aria-hidden="true">.</span></span>
            </h1>
          </div>
          <div className="scroll-title__foot">
            <span className="scroll-title__location"><i aria-hidden="true" />Hong Kong Harbour</span>
            <a href="#intro" onClick={(event) => { event.preventDefault(); goToSection('intro'); }}>Scroll to explore <i className="scroll-down-arrow" aria-hidden="true" /></a>
          </div>
        </section>
        </div>
        <div className="scene-hold scene-hold--intro">
        <section id="intro" data-scene className={mobileLayout ? 'scroll-intro scroll-intro--mobile' : 'scroll-intro'} aria-labelledby="scroll-intro-title" tabIndex={-1}>
          <div className="scroll-intro__inner">
            <div className="scroll-intro__copy">
              <p className="scene-overline scene-reveal" data-reveal>Introduction</p>
              <h2 className="scene-reveal" data-reveal data-delay=".06" id="scroll-intro-title">Hi, I’m <em>Phil.</em></h2>
              {mobileLayout && <IntroBadge />}
              <div className="scroll-intro__bio scene-reveal" data-reveal data-delay=".13">
                <p>I am a rising junior and UWC Scholar at St. Lawrence University, double majoring in Physics and Computer Science. Growing up in Hong Kong with Chinese and Zambian heritage, interning in Norway, and pursuing my education in the United States have shaped my global perspective and adaptability.</p>
                <p>I am passionate about technology, business strategy, and sustainability. I like to approach complex problems from first principles, combining technical expertise with strategic thinking to identify opportunities, challenge conventional approaches, and improve efficiency through innovation.</p>
                <p>Curious, driven, and committed to continuous learning, I strive to go beyond expectations and develop meaningful solutions that create lasting value.</p>
              </div>
              <button className="intro-resume scene-reveal" type="button" data-reveal data-delay=".2"
                onClick={() => window.open('/Philemon_Mulunda_Resume.pdf?v=5e2b7eca', '_blank', 'noopener,noreferrer')}>
                Resume <span aria-hidden="true">↗</span>
              </button>
            </div>
            {!mobileLayout && <IntroBadge />}
          </div>
        </section>
        </div>
      </div>
      <div className="scene-hold"><ProjectsScene onOpen={setOpenProject} /></div>
      <div className="scene-hold"><StackScene /></div>
      <ExperienceTimeline mobileLayout={mobileLayout} />
    </main>

    <div className="scene-hold"><PortfolioContact onEnterGarage={onEnterGarage} /></div>
    {openProject && <ProjectDialog id={openProject} onClose={() => setOpenProject(null)} />}
  </div>;
}
