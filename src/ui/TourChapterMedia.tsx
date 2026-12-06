import type { ItemId } from '../data/portfolioItems';

function Photo({ src, alt, caption, menu = false }: { src: string; alt: string; caption?: string; menu?: boolean }) {
  return <figure className={`tour-gallery-photo ${menu ? 'tour-gallery-photo--menu' : ''}`}><a href={src} target="_blank" rel="noopener noreferrer" aria-label={`View full image: ${alt}`}><img src={src} alt={alt} loading="lazy" decoding="async" /></a>{caption ? <figcaption>{caption}</figcaption> : null}</figure>;
}

export function TourChapterMedia({ id }: { id: ItemId }) {
  return <aside className="tour-media" aria-label={`${id === 'projects' ? 'Engineering project' : id === 'coffee' ? 'Coffee HL' : 'St. Lawrence'} photos`}>
    <p className="tour-media__label">FROM THE ARCHIVE <span aria-hidden="true">↙</span></p>
    {id === 'projects' ? <>
      <Photo src="/engineering/arc-hho-generator.jpg" alt="My 48 plate HHO Generator" caption="My 48 plate HHO Generator" />
      <Photo src="/engineering/helicopter-engine.png" alt="My small Helicopter Combustion Engine" caption="My small Helicopter Combustion Engine" />
    </> : id === 'coffee' ? <>
      <Photo src="/coffee-hl/alum-meeting.png" alt="Coffee HL team meeting an alum" caption="Scheduled Business meeting with Alum!" />
      <div className="tour-media__menus"><Photo src="/coffee-hl/menu-hot.png" alt="Coffee HL hot drinks menu" menu /><Photo src="/coffee-hl/menu-cold.png" alt="Coffee HL cold drinks menu" menu /></div>
      <div className="tour-media__charity"><img src="/coffee-hl/icrc-logo.png" alt="International Committee of the Red Cross logo" loading="lazy" decoding="async" /><span>All profits reinvested or<br />donated to charity.</span></div>
    </> : <Photo src="/posters/slu-campus-polaroid.png" alt="St. Lawrence University campus" caption="Canton, NY" />}
  </aside>;
}
