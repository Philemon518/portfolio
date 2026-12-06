import { engineeringProjects } from '../data/engineeringProjects';
import { ProjectFolder, ProjectIcon } from './ProjectFolder';
import type { SummerWeek } from './ProjectPosts';
import { useLayoutEffect, useRef, useState } from 'react';
import { laptopProjects, type ProjectAction, type ProjectId } from '../data/laptopProjects';
import { ProjectWorkspace } from './ProjectWorkspace';

/** Screen-local navigation keeps every application within the laptop bezel. */
export function ProjectExplorer({ guided = false }: { guided?: boolean }) {
  const [selected, setSelected] = useState<ProjectId | null>(null);
  const [action, setAction] = useState<ProjectAction | null>(null);
  const [week, setWeek] = useState<SummerWeek | null>(null);
  const [query, setQuery] = useState('');
  const main = useRef<HTMLDivElement>(null);
  const project = laptopProjects.find((item) => item.id === selected);
  const matches = laptopProjects.filter((item) => `${item.name} ${item.description} ${item.stack.join(' ')}`.toLowerCase().includes(query.toLowerCase()));
  const select = (id: ProjectId | null) => { setWeek(null); setSelected(id); setAction(null); setQuery(''); };
  const closeApp = () => { setAction(null); requestAnimationFrame(() => (main.current?.querySelector<HTMLButtonElement>(action?.project === 'engineering' ? `[data-entry="${action.entry}"]` : '.project-actions button, .summer-files button'))?.focus({ preventScroll: true })); };
  const back = () => { if (action) closeApp(); else if (week) setWeek(null); else select(null); };
  useLayoutEffect(() => { if (main.current) { main.current.scrollTop = 0; if (action) main.current.focus({ preventScroll: true }); } }, [selected, action, week]);

  return <section className="project-explorer" aria-label="Portfolio project explorer" onPointerDown={e => e.stopPropagation()} onPointerUp={e => e.stopPropagation()} onClick={e => e.stopPropagation()} onDoubleClick={e => e.stopPropagation()} onKeyDown={(event) => {
    if (event.key === 'Escape' && (action || selected)) { event.preventDefault(); event.stopPropagation(); back(); }
  }}>
    <header className="project-explorer__toolbar">
      <div className="project-explorer__lights" aria-hidden="true"><i /><i /><i /></div>
      {selected && <button className="project-explorer__back" type="button" aria-label={action?.project === 'engineering' ? 'Back to Engineering' : action ? 'Back to project folder' : week ? 'Back to summer projects' : 'Back to all projects'} onClick={back}>←</button>}
      <span className="project-explorer__title">{action?.project === 'engineering' ? engineeringProjects[action.entry].title : week?.title ?? project?.name ?? 'Projects'}{action ? <small> / {action.view === 'demo' ? 'Demo' : 'Notes'}</small> : null}</span>
      <label className="project-explorer__search"><span aria-hidden="true">⌕</span><input aria-label="Search projects" value={query} placeholder="Search projects" onChange={(event) => { setQuery(event.target.value); setWeek(null); setSelected(null); setAction(null); }} /></label>
    </header>
    <div className="project-explorer__layout">
      <nav className="project-explorer__sidebar" aria-label="Project folders">
        <p>WORKSPACE</p>
        <button type="button" aria-current={!selected ? 'page' : undefined} onClick={() => select(null)}><span aria-hidden="true">▦</span> All projects</button>
        <p>SELECTED WORK</p>
        {laptopProjects.map((item) => <button key={item.id} type="button" aria-current={selected === item.id ? 'page' : undefined} onClick={() => select(item.id)}><span className={`project-explorer__dot project-explorer__dot--${item.id}`} />{item.name}</button>)}
        <span className="project-explorer__owner">PHILEMON<br />MULUNDA<span>Ideas into software.</span></span>
      </nav>
      <div className={`project-explorer__main ${action ? 'project-explorer__main--app' : ''}`} ref={main} tabIndex={0} aria-label={action ? `${project?.name} ${action.view}` : 'Project files'}>
        {action ? <ProjectWorkspace key={`${action.project}-${action.view}`} action={action} week={week} onClose={closeApp} /> : <>
          <p className="project-explorer__path"><button type="button" onClick={() => select(null)}>Portfolio</button><span>/</span>{project?.name ?? 'Selected work'}</p>
          {project ? <>
            <div className="project-explorer__project-heading"><ProjectIcon project={project} /><div><p>{project.category}</p><h3 data-brand={project.id}>{week?.title ?? project.name}</h3>{!week && <span>{project.description}</span>}</div></div>
            <ProjectFolder project={project} week={week} onSelect={setWeek} onOpen={setAction} />
          </> : <>
            <h3 className="project-explorer__intro">Ideas into software.</h3>
            <p className="project-explorer__description">These are some of the projects I have done. Interact with it to find out more!</p>
            <div className="project-explorer__cards">{matches.map((item) => <button key={item.id} type="button" aria-label={`Open ${item.name} folder`} onClick={() => select(item.id)}><ProjectIcon project={item} /><span><small>{item.category}</small><strong data-brand={item.id}>{item.name}<span aria-hidden="true">↗</span></strong><p>{item.description}</p></span></button>)}</div>
            {!matches.length ? <p className="project-explorer__empty">No projects match “{query}”.</p> : null}
          </>}
        </>}
      </div>
    </div>
    <footer><span>{action ? 'APPLICATION / IN LAPTOP' : project?.id === 'diygpt' ? '7 weekly projects' : project ? project.name : `${matches.length} projects`}</span>{guided ? <button type="button" onClick={() => window.dispatchEvent(new CustomEvent('portfolio:continue-tour'))}>Continue tour ↓</button> : <span>PHILEMON’S WORKSPACE</span>}</footer>
  </section>;
}
