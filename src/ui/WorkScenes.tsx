import { useState, type CSSProperties } from 'react';
import { laptopProjects, type ProjectId } from '../data/laptopProjects';
import '../styles-work-scenes.css';

type FolderProject = typeof laptopProjects[number];

// Pixel stamps are drawn on a 16 × 16 grid so the silhouette stays crisp at every size.
const stamps: Record<ProjectId, string> = {
  engineering: 'M1 3h3v3h3V3h2v5L7 10l7 5-2 1-7-6H3L1 8z',
  jimbo: 'M0 6h2V4h2V2h2v5h4V2h2v2h2v2h2v4h-2v2h-2v2h-2V9H6v5H4v-2H2v-2H0z',
  roya: 'M0 2h5v1h2v1h2V3h2V2h5v11h-5v1H9v1H7v-1H5v-1H0zm2 2v7h3v1h2V6H5V5H4V4zm12 0h-2v1h-1v1H9v6h2v-1h3z',
  resumeagent: 'M3 0h8v2h2v2h2v12H3zm2 2v12h8V6H9V2zm1 5h3v2H6zm0 3h6v1H6z',
  diygpt: 'M0 3h2v2h2v2h2v2H4v2H2v2H0v-2h2V9h2V7H2V5H0zm7 9h8v2H7z',
  trading: 'M1 14v-3h2V9h2V7h2v2h2V7h2V5H9V3h6v6h-2V7h-1v2h-2v2H8v1H6v-2H5v1H4v2H3v1z',
};

const finishes: Record<ProjectId, { color: string; angle: number }> = {
  engineering: { color: '#a8bed4', angle: -3 },
  jimbo: { color: '#e7ae81', angle: -7 },
  roya: { color: '#9ccfc2', angle: -4 },
  resumeagent: { color: '#e5a5a8', angle: 0 },
  diygpt: { color: '#bbb0d9', angle: 4 },
  trading: { color: '#c5ce87', angle: 7 },
};

function FolderArt({ project }: { project: FolderProject }) {
  const { id, logo } = project;
  const face = 'M4 29H48V27H91V29H93V70H91V72H4V70H2V31H4Z';
  return <svg className="work-folder__art" viewBox="0 0 96 84" aria-hidden="true" focusable="false">
    <defs>
      <pattern id={`folder-dots-${id}`} width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0 0h1v1H0z" fill="#25271f" /></pattern>
    </defs>
    <g className="work-folder__drawing" shapeRendering="crispEdges">
      <path className="work-folder__back" d="M6 16h27v2h3v3h51v2h3v44h-3v3H5v-3H3V19h3z" />
      <path d="M7 18h24v2H7zm29 5h49v2H36z" fill="#fff9d4" opacity=".45" />
      <g className="work-folder__sheets">
        <path d="M12 18h49v2h12v41H12z" fill="#91998a" transform="rotate(-5 42 57)" />
        <path d="M16 13h43v2h4v2h6v46H16z" fill="#fcf0ce" transform="rotate(5 42 57)" />
        {logo
          ? <image href={logo} x="21" y="16" width="11" height="11" transform="rotate(5 42 57)" />
          : <path d={stamps[id]} fill="#56604d" transform="translate(22 15) scale(.64)" />}
        <path d="M39 19h16v1H39zm0 4h21v1H39z" fill="#6b705b" />
      </g>
      <g className="work-folder__front">
        <path d={face} fill="var(--folder-tint)" />
        <path d={face} fill={`url(#folder-dots-${id})`} opacity=".15" />
        <path d="M4 30h44v-1h42v2H49v1H4z" fill="#fff5dc" opacity=".72" />
        <path d="M4 66h86v-5h3v9h-2v2H4z" fill="#292823" opacity=".22" />
        <path d="M9 33h2v27H9z" fill="#fffae3" opacity=".2" />
        <path d={stamps[id]} fill="#32372d" transform="translate(39 38) scale(1.25)" />
        <path d="M79 60h5v2h-5zm-3 0h1v2h-1z" fill="#39372d" opacity=".5" />
      </g>
    </g>
  </svg>;
}

export function ProjectsScene({ onOpen }: { onOpen: (id: ProjectId) => void }) {
  return <section id="projects" className="work-scene work-projects" tabIndex={-1} data-scene aria-labelledby="work-projects-title">
    <div className="work-scene__inner">
      <header className="work-projects__heading">
        <h2 id="work-projects-title" className="work-title scene-reveal" data-reveal>Project folders<span aria-hidden="true">.</span></h2>
        <p className="work-lede scene-reveal" data-reveal data-delay=".08">These are some of the projects I have done. Interact with it to find out more!</p>
      </header>
      <ul className="work-shelf">
        {laptopProjects.map((project, index) => <li key={project.id} data-reveal data-delay={index * .055}
          style={{ '--shelf-offset': 2 - index, '--folder-tint': finishes[project.id].color, '--folder-angle': `${finishes[project.id].angle}deg` } as CSSProperties}>
          <button className="work-folder" type="button" aria-haspopup="dialog" onClick={() => onOpen(project.id)}>
            <FolderArt project={project} />
            <span className="work-folder__label" data-brand={project.id}>{project.name}</span>
            <span className="work-folder__summary">{project.description}</span>
          </button>
        </li>)}
      </ul>
    </div>
  </section>;
}

const skillGroups = [
  {
    title: 'Software Engineering',
    skills: ['Python', 'Java', 'JavaScript / TypeScript', 'SQL', 'Flutter / Dart', 'React', 'FastAPI', 'REST APIs', 'Git & GitHub'],
  },
  {
    title: 'Artificial Intelligence',
    skills: ['Machine Learning', 'Neural Networks', 'Large Language Models', 'Agentic AI', 'RAG', 'Computer Vision', 'Prompt Engineering', 'AI Evaluation', 'Vector Databases'],
  },
  {
    title: 'Data & Quantitative Analysis',
    skills: ['Statistical Analysis', 'Mathematical Modelling', 'Data Visualization', 'Exploratory Data Analysis', 'Performance Evaluation', 'NumPy', 'Pandas', 'PostgreSQL', 'Microsoft Excel'],
  },
  {
    title: 'Business & Strategy',
    skills: ['Business Model Analysis', 'Market Research', 'Competitive Analysis', 'Strategic Problem-Solving', 'Product Strategy', 'Market Validation', 'KPI Analysis', 'Cost-Benefit Analysis', 'Business Case Development'],
  },
  {
    title: 'Operations & Management',
    skills: ['Process Optimization', 'Root Cause Analysis', 'Bottleneck Identification', 'Resource Allocation', 'Logistics Management', 'Workflow Automation', 'Project Management', 'Team Leadership', 'Stakeholder Communication'],
  },
  {
    title: 'Physics & Engineering',
    skills: ['First-Principles Problem-Solving', 'Experimental Design', 'Systems Thinking', 'Computational Physics', 'Numerical Methods', 'Mechanical Systems', 'Research & Development', 'Scientific Analysis', 'Sustainable Innovation'],
  },
];

export function StackScene() {
  const [groupIndex, setGroupIndex] = useState(0);
  const group = skillGroups[groupIndex];

  return <section id="stack" className="work-scene work-stack" tabIndex={-1} data-scene aria-labelledby="work-stack-title">
    <div className="work-scene__inner work-stack__layout">
      <div className="work-stack__copy">
        <h2 id="work-stack-title" className="work-title scene-reveal" data-reveal>Skill Stack<span aria-hidden="true">.</span></h2>
        <div className="work-stack__selectors" role="group" aria-label="Skill categories">
          {skillGroups.map(({ title }, index) => <div key={title} className="scene-reveal" data-reveal data-delay={.07 + .07 * index}>
            <button type="button" aria-pressed={index === groupIndex} aria-controls="work-terminal-output" onClick={() => setGroupIndex(index)}>
              <span aria-hidden="true" />{title}
            </button>
          </div>)}
        </div>
      </div>
      <div className="work-terminal" data-reveal data-delay=".05">
        <div className="work-terminal__case">
          <div className="work-terminal__glass" id="work-terminal-output" role="region" aria-live="polite" aria-label={`${group.title} skills`}>
            <div key={group.title} className="work-terminal__output">
              <p className="work-terminal__prompt"><span aria-hidden="true">›&nbsp;</span>{group.title}</p>
              <ul>{group.skills.map((skill, index) => <li key={skill} style={{ '--row-index': index } as CSSProperties}>{skill}</li>)}
                <li className="work-terminal__caret-row" aria-hidden="true"><span className="work-terminal__cursor" /></li>
              </ul>
            </div>
          </div>
          <div className="work-terminal__hardware" aria-hidden="true"><i /><b /></div>
        </div>
        <div className="work-terminal__stand" aria-hidden="true" />
      </div>
    </div>
  </section>;
}
