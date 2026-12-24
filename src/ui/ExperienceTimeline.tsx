import { useLayoutEffect, useRef, useState } from 'react';
import '../styles-experience-timeline.css';

const milestones = [
  {
    year: 'Aug 2022', dates: 'August 2022 – May 2024', city: 'Hong Kong',
    title: 'Li Po Chun United World College', role: 'International Baccalaureate',
    story: ['Studied alongside classmates from 94 nationalities.', 'Co-founded Coffee HL with two friends and donated $500 to charity.', 'Explored qubits and quantum computing at HKUST’s summer programme.'],
    photo: '/coffee-hl/alum-meeting.png', alt: 'Meeting a coffee industry alum with the Coffee HL team', caption: 'Coffee HL, Hong Kong',
  },
  {
    year: 'May 2024', dates: 'Founded May 2024', city: 'Global',
    title: 'Empowering Angels', role: 'Co-founder',
    story: [
      'Co-founded Empowering Angels after graduating from LPC with two friends.',
      'Shared educational resources, hosted webinars, and raised funds with sponsors to help underprivileged students cover their education costs.',
      'Saw students struggle to use educational videos in other languages. That experience led the three of us to start Roya Link.',
    ],
    photo: '/empowering-angels-logo.jpg', logo: { width: 1024, height: 867, maxWidth: 240 },
    alt: 'Blue wings rising from an open book', caption: 'Empowering Angels Club',
  },
  {
    year: 'Jul 2024', dates: 'July 2024 – August 2025', city: 'Moss, Norway',
    title: 'BCC STI', role: 'Operations and Logistics Intern',
    story: [
      'Led a team of 12 and volunteers in retrieving equipment from storage, rigging events, and managing teardowns.',
      'Proposed and implemented an AI-assisted inventory search system that cut volunteer search time by 25%.',
    ],
  },
  {
    year: 'Dec 2024', dates: 'Founded December 2024', city: 'Education technology',
    title: 'Roya Link', role: 'Co-founder & CTO',
    story: [
      'With my two Empowering Angels co-founders, I built AI software to translate educational YouTube videos into any language. More than 2,000 beta testers joined in three months.',
      'As CTO, I led development of the audio segmentation, sentence timing, and AI generation pipelines.',
      'Won first place at the Earlham College Hult Prize startup competition. We earned an invitation to the national competition in Boston and placed in the US top 30.',
    ],
    logos: [
      { src: '/roya-link-logo.png', caption: 'Roya Link' },
      { src: '/hult-prize.png', caption: 'Hult Prize' },
    ],
  },
  {
    year: 'Aug 2025', dates: 'Expected May 2029', city: 'Canton, New York',
    title: 'St. Lawrence University', role: 'Physics & Computer Science Double Major',
    story: [
      'In my first semester, I launched JimBo, an iOS gym app with AI coaching, ranks, and progress analytics for beginners.',
      'Adapted TauricResearch’s multi-agent trader in freshman spring. It returned 10.94% in one month of automated paper trading.',
      'Designed and 3D-printed Blender geometry models for my Calculus III students as a TA in spring 2026.',
      'Built seven engineering projects in seven weeks during freshman summer and posted each on LinkedIn.',
      'Built Resume Agent in sophomore fall to give friends detailed, career-specific AI feedback on their resumes.',
    ],
    photo: '/posters/slu-campus-polaroid.png', alt: 'An aerial view of the St. Lawrence University campus in autumn', caption: 'St. Lawrence University, Canton',
    mobileTitleLogo: '/posters/st-lawrence.png',
  },
];

const last = milestones.length - 1;
const clamp = (value: number) => Math.max(0, Math.min(1, value));

export default function ExperienceTimeline({ mobileLayout }: { mobileLayout: boolean }) {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const windowFrame = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLOListElement>(null);
  const chapterStarts = useRef<number[]>([]);
  const [active, setActive] = useState(0);

  useLayoutEffect(() => {
    const scene = section.current!;
    const screen = stage.current!;
    const viewport = windowFrame.current!;
    const belt = strip.current!;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const stops = Array.from(belt.children) as HTMLLIElement[];
    let frame = 0;
    let heights: number[] = [];
    let hold = 0;
    let transition = 1;

    function paint() {
      frame = 0;
      const top = scene.getBoundingClientRect().top;
      const distance = Math.max(0, -top);
      const starts = chapterStarts.current;
      let index = 0;
      while (index < last && distance >= starts[index + 1]) index++;
      const elapsed = distance - starts[index];
      const progress = index === last ? 0 : clamp((elapsed - hold - heights[index]) / transition);
      const eased = reduce.matches ? Math.round(progress) : progress * progress * (3 - 2 * progress);
      const position = index + eased;
      scene.toggleAttribute('data-final', position === last);
      const entrance = reduce.matches ? 1 : clamp(1 - Math.max(0, top) / (screen.clientHeight * .84));
      const visibleIndex = Math.round(position);
      setActive(visibleIndex);
      scene.style.setProperty('--exp-progress', String(position / last));
      scene.style.setProperty('--exp-entrance', String(entrance));
      belt.style.setProperty('--exp-shift', `${-position * 100}%`);
      stops.forEach((stop, i) => {
        // Read a tall card from top to bottom before sliding to the next one.
        const read = i === last ? 0 : Math.max(0, Math.min(heights[i], distance - starts[i] - hold / 2));
        stop.style.setProperty('--exp-read', `${-read}px`);
        const away = reduce.matches ? 0 : Math.max(Math.min(1, Math.abs(i - position)), 1 - entrance);
        stop.style.setProperty('--exp-away', String(away));
      });
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(paint);
    }
    function measure() {
      const height = screen.offsetHeight;
      hold = height * .25;
      transition = Math.max(1, height * .75);
      heights = stops.map(stop => Math.max(0, stop.offsetHeight - viewport.clientHeight));
      let start = 0;
      chapterStarts.current = heights.map((overflow, index) => {
        const offset = start;
        start += index < last ? hold + overflow + transition : hold;
        return offset;
      });
      scene.style.setProperty('--journey-height', `${height + start}px`);
      // Once the final date arrives, any extra content belongs to the page itself.
      scene.style.paddingBottom = `${heights[last]}px`;
      schedule();
    }
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(screen);
    resize.observe(viewport);
    stops.forEach(stop => resize.observe(stop));
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', measure);
    reduce.addEventListener('change', measure);
    return () => {
      resize.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', measure);
      reduce.removeEventListener('change', measure);
      cancelAnimationFrame(frame);
    };
  }, []);

  function goTo(index: number) {
    const scene = section.current!;
    const offset = chapterStarts.current[index];
    if (offset === undefined) return;
    window.scrollTo({
      top: Math.ceil(window.scrollY + scene.getBoundingClientRect().top + offset),
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }

  return <section className="experience-scene" id="experience" data-scene ref={section} tabIndex={-1} aria-labelledby="experience-heading">
    <div className="experience-scene__journey">
      <div className="experience-scene__stage" ref={stage}>
        <div className="experience-scene__inner">
          <h2 id="experience-heading">Experience<span aria-hidden="true">.</span></h2>
          <nav className="experience-years" aria-label="Experience milestones">
            <div className="experience-years__rail" aria-hidden="true" />
            {milestones.map((item, index) => <button type="button" key={item.year} aria-label={`${item.year}, ${item.title}`} aria-current={active === index ? 'step' : undefined} onClick={() => goTo(index)} onKeyDown={event => {
              const delta = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
              if (!delta) return;
              event.preventDefault();
              const next = Math.max(0, Math.min(last, index + delta));
              const controls = event.currentTarget.parentElement!.querySelectorAll('button');
              controls[next].focus({ preventScroll: true });
              goTo(next);
            }}>{item.year}<i aria-hidden="true" /></button>)}
          </nav>
          <div ref={windowFrame} className="experience-scene__window">
            <ol className="experience-strip" ref={strip} aria-label="Experience in chronological order">
              {milestones.map(item => {
                const titleLogo = mobileLayout && item.mobileTitleLogo;
                return <li className="experience-stop" key={item.year} data-title-logo={titleLogo ? '' : undefined}>
                  <div className="experience-stop__copy">
                    <div className="experience-stop__heading">
                      <p className="experience-stop__city">{item.city}</p>
                      <h3>{item.title}{titleLogo && <img src={titleLogo} width="64" height="64" loading="lazy" alt="" />}</h3>
                      <p className="experience-stop__role"><strong>{item.role}</strong><span>{item.dates}</span></p>
                    </div>
                    <ul className="experience-stop__story">{item.story.map(point => <li key={point}>{point}</li>)}</ul>
                  </div>
                  {!titleLogo && <div className="experience-stop__media">
                    {item.logos && <div className="experience-logos">
                      {item.logos.map(logo => (
                        <figure className="experience-photo" key={logo.src}>
                          <img src={logo.src} alt="" loading="lazy" />
                          <figcaption>{logo.caption}</figcaption>
                        </figure>
                      ))}
                    </div>}
                    {item.photo ? <figure className={item.logo ? 'experience-photo experience-photo--logo' : 'experience-photo'} style={item.logo && { maxWidth: item.logo.maxWidth }}>
                      <img src={item.photo} alt={item.alt} width={item.logo?.width ?? 480} height={item.logo?.height ?? 300} loading="lazy" />
                      {item.caption && <figcaption>{item.caption}</figcaption>}
                    </figure> : item.title === 'BCC STI' ?
                      <figure className="experience-stat"><div className="experience-stat__crowd" aria-hidden="true" /><strong>10,000</strong><figcaption>Attendees at the largest events</figcaption></figure> : null}
                  </div>}
                </li>;
              })}
            </ol>
          </div>
        </div>
      </div>
    </div>
  </section>;
}
