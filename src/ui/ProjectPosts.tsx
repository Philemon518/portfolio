import weeks from '../data/summerProjects.json';

export function PostMedia({ urn, url }: { urn: string; url: string }) {
  return <div className="post-media">
    <a href={url} target="_blank" rel="noreferrer">Open on LinkedIn ↗</a>
    <iframe title="Original LinkedIn post and media" src={`https://www.linkedin.com/embed/feed/update/${urn}`} />
  </div>;
}

export type SummerWeek = typeof weeks[number];

export function SummerProjects({ week, onSelect, onOpenNotes }: {
  week: SummerWeek | null;
  onSelect: (week: SummerWeek | null) => void;
  onOpenNotes: () => void;
}) {
  if (!week) return <div className="summer-projects" aria-label="Weekly project folders">
    {weeks.map(item => <button key={item.week} type="button" onClick={() => onSelect(item)}>
      <i className="summer-folder-icon" aria-hidden="true" /><small>Week {item.week}</small>
      <strong>{item.title}</strong><span aria-hidden="true">›</span>
    </button>)}
  </div>;

  return <div className="summer-files">
    <button type="button" className="summer-back" onClick={() => onSelect(null)}>← Summer Projects 2026</button>
    {week.repo && <a href={week.repo} target="_blank" rel="noreferrer">Repository ↗</a>}
    <button type="button" onClick={onOpenNotes}>Read project notes</button>
    {week.url && <a className="summer-linkedin" href={week.url} target="_blank" rel="noreferrer">Open on LinkedIn ↗</a>}
  </div>;
}
