import { lazy, Suspense, type ReactNode } from 'react';
import posts from '../data/agentPosts.json';
import { engineeringProjects, type EngineeringId } from '../data/engineeringProjects';
import { laptopProjects, type ProjectAction } from '../data/laptopProjects';
import { PostMedia, type SummerWeek } from './ProjectPosts';

const JimBo = lazy(() => import('./JimBoDemoApp').then((module) => ({ default: module.JimBoDemoApp })));
const RoyaLink = lazy(() => import('./RoyaLinkDemoApp').then((module) => ({ default: module.RoyaLinkDemoApp })));

function ProjectNotes({ title, tags, children }: { title: string; tags: readonly string[]; children: ReactNode }) {
  return <section className="project-workspace project-notes" aria-label={`${title} notes`}>
    <div className="project-notes__body">
      <ul className="project-note-tags" aria-label="Project tags">
        {tags.map(tag => <li key={tag}>{tag}</li>)}
      </ul>
      {children}
    </div>
  </section>;
}

function EngineeringNotes({ entry }: { entry: EngineeringId }) {
  const project = engineeringProjects[entry];
  return <ProjectNotes title={project.title} tags={project.tags}>
    {project.paragraphs.map(text => <p key={text}>{text}</p>)}
    {'repairs' in project && <>
      <h3>Completed repairs and modifications</h3>
      <ul className="crv-repairs">
        {project.repairs.map(([system, work]) => <li key={system}><strong>{system}:</strong> {work}</li>)}
      </ul>
      <p>{project.outcome}</p>
    </>}
    <div className="engineering-photos">
      {project.photos.map(photo => <figure key={photo.src}>
        <img src={photo.src} alt={photo.alt} loading="lazy" decoding="async" />
        <figcaption>{photo.caption}</figcaption>
      </figure>)}
    </div>
  </ProjectNotes>;
}

export function ProjectWorkspace({ action, week, onClose }: { action: ProjectAction; week: SummerWeek | null; onClose: () => void }) {
  const project = laptopProjects.find(item => item.id === action.project)!;
  if (action.view === 'demo') return <div className="project-workspace project-workspace--screen">
    <Suspense fallback={<p className="project-workspace__loading" role="status">Opening {project.name}…</p>}>
      {action.project === 'jimbo' ? <JimBo onClose={onClose} embedded /> : <RoyaLink onClose={onClose} embedded />}
    </Suspense>
  </div>;
  if (action.project === 'engineering') return <EngineeringNotes entry={action.entry} />;
  if (action.project === 'diygpt' && week) return <ProjectNotes title={week.title} tags={week.tags}>
    <PostMedia urn={week.urn} url={week.url} />
  </ProjectNotes>;
  if (action.project === 'resumeagent' || action.project === 'trading') {
    const post = posts[action.project];
    return <ProjectNotes title={project.name} tags={project.stack}><PostMedia urn={post.urn} url={post.url} /></ProjectNotes>;
  }
  if (!('notes' in project)) return null;
  return <ProjectNotes title={project.name} tags={project.stack}>
    {project.notes.split('\n\n').map(text => <p key={text}>{text}</p>)}
  </ProjectNotes>;
}
