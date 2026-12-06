import type { laptopProjects, ProjectAction } from '../data/laptopProjects';
import { engineeringProjects, type EngineeringId } from '../data/engineeringProjects';
import { SummerProjects, type SummerWeek } from './ProjectPosts';

type Project = typeof laptopProjects[number];

export function ProjectIcon({ project }: { project: Project }) {
  return project.logo ? <img className="project-icon" src={project.logo} alt="" /> :
    <span className={`project-icon project-icon--${project.id}`} aria-hidden="true">{project.mark}</span>;
}

export function ProjectFolder({ project, week, onSelect, onOpen }: {
  project: Project;
  week: SummerWeek | null;
  onSelect: (week: SummerWeek | null) => void;
  onOpen: (action: ProjectAction) => void;
}) {
  if (project.id === 'engineering') return <div className="summer-projects engineering-folders" aria-label="Engineering project folders">
    {(Object.keys(engineeringProjects) as EngineeringId[]).map(entry =>
      <button type="button" key={entry} data-entry={entry} onClick={() => onOpen({ project: 'engineering', view: 'notes', entry })}>
        <i className="summer-folder-icon" aria-hidden="true" /><strong>{engineeringProjects[entry].title}</strong><span aria-hidden="true">›</span>
      </button>)}
  </div>;
  if (project.id === 'diygpt') return <SummerProjects week={week} onSelect={onSelect} onOpenNotes={() => onOpen({ project: 'diygpt', view: 'notes' })} />;
  const hasDemo = project.id === 'jimbo' || project.id === 'roya';
  return <div className="project-actions">
    {hasDemo && <button type="button" onClick={() => onOpen({ project: project.id, view: 'demo' })}>Try demo <span aria-hidden="true">→</span></button>}
    {project.id === 'resumeagent' && <a href={project.url} target="_blank" rel="noreferrer">Try it for yourself <span aria-hidden="true">↗</span></a>}
    <button type="button" onClick={() => onOpen({ project: project.id, view: 'notes' })}>{hasDemo ? 'Project overview' : 'Read project notes'} <span aria-hidden="true">→</span></button>
    {project.id !== 'roya' && <a href={project.id === 'resumeagent' ? project.source : project.url} target="_blank" rel="noreferrer">
      {project.id === 'resumeagent' ? 'Backend repository' : project.id === 'trading' ? 'Repository' : 'AppStore'} <span aria-hidden="true">↗</span>
    </a>}
  </div>;
}
