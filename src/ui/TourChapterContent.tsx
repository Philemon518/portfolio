import type { ReactNode } from 'react';
import { portfolioItems, type ItemId } from '../data/portfolioItems';
import { WHOAMI_BODY, WHOAMI_TITLE } from './JuggernogDetailPanel';
import { PLATE_HK_LPC_TITLE, PLATE_HK_LPC_INTRO, PLATE_HK_LPC_META, PLATE_HK_HKUST_TITLE, PLATE_HK_HKUST_INTRO, PLATE_HK_HKUST_META } from './PlateHkDetailPanel';
import { ARC_REACTOR_MAIN_TITLE, ARC_REACTOR_MAIN_BODY, ARC_REACTOR_SIDE_TITLE, ARC_REACTOR_SIDE_PARAS } from './ArcReactorDetailPanel';
import { COFFEE_STATS_LINES } from './CoffeeHlDetailPanel';
import { PLATE_NO_MAIN_TITLE, PLATE_NO_MAIN_BODY, PLATE_NO_ATTRS_LINES, PLATE_NO_WHAT_DID } from './PlateNoDetailPanel';
import { SLU_INTRO_TITLE, SLU_INTRO_BODY, SLU_RESUME_DEGREE_TITLE, SLU_RESUME_LINES } from './StLawrenceDetailPanel';
import { PLATE_NY_MAIN_BODY, PLATE_NY_ATTRS_LINES, PLATE_NY_WHAT_DID } from './PlateNyDetailPanel';

function StoryBlock({ title, children }: { title: string; children: ReactNode }) {
  return <section className="tour-content-block"><h3>{title}</h3>{children}</section>;
}

function Lines({ items }: { items: readonly string[] }) {
  return <ul className="tour-original-list">{items.map((line) => <li key={line}>{line}</li>)}</ul>;
}

/** The existing portfolio stories and media, presented in the vertical tour itself. */
export function TourChapterContent({ id }: { id: ItemId }) {
  const item = portfolioItems[id];
  switch (id) {
    case 'juggernog':
      return <div className="tour-original-content">
        <StoryBlock title={item.name}><p>{item.description}</p></StoryBlock>
        <StoryBlock title={WHOAMI_TITLE}>{WHOAMI_BODY.split('\n\n').map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</StoryBlock>
      </div>;
    case 'plate-hk':
      return <div className="tour-original-content">
        <StoryBlock title={PLATE_HK_LPC_TITLE}><p>{PLATE_HK_LPC_INTRO}</p><Lines items={PLATE_HK_LPC_META} /></StoryBlock>
        <StoryBlock title={PLATE_HK_HKUST_TITLE}><p>{PLATE_HK_HKUST_INTRO}</p><Lines items={PLATE_HK_HKUST_META} /></StoryBlock>
      </div>;
    case 'projects':
      return <div className="tour-original-content">
        <StoryBlock title={ARC_REACTOR_MAIN_TITLE}><p>{ARC_REACTOR_MAIN_BODY}</p></StoryBlock>
        <StoryBlock title={ARC_REACTOR_SIDE_TITLE}>{ARC_REACTOR_SIDE_PARAS.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</StoryBlock>
        <a className="tour-reference-link" href="https://www.youtube.com/watch?v=FDVrM929s70&t=314s" target="_blank" rel="noopener noreferrer">Watch the Alex Lab reference video ↗</a>
      </div>;
    case 'coffee':
      return <div className="tour-original-content">
        <StoryBlock title={item.name}><p>{item.description}</p></StoryBlock>
        <StoryBlock title="Attributes"><Lines items={COFFEE_STATS_LINES} /></StoryBlock>

      </div>;
    case 'plate-no':
      return <div className="tour-original-content">
        <StoryBlock title={PLATE_NO_MAIN_TITLE}><p>{PLATE_NO_MAIN_BODY}</p></StoryBlock>
        <StoryBlock title="Attributes"><Lines items={PLATE_NO_ATTRS_LINES.slice(0, 2)} /><h4>What I did</h4><Lines items={PLATE_NO_WHAT_DID} /></StoryBlock>
      </div>;
    case 'laptop':
      return <div className="tour-original-content">
        <StoryBlock title={item.name}><p>{item.description}</p><p>The project explorer is ready to use as you arrive. Open a folder, read the notes, or try a demo — keep scrolling whenever you like.</p></StoryBlock>
      </div>;
    case 'stlawrence':
      return <div className="tour-original-content">
        <StoryBlock title={SLU_INTRO_TITLE}><p>{SLU_INTRO_BODY}</p></StoryBlock>
        <StoryBlock title={SLU_RESUME_DEGREE_TITLE}><Lines items={SLU_RESUME_LINES} /></StoryBlock>
      </div>;
    case 'plate-ny':
      return <div className="tour-original-content">
        <StoryBlock title="Calculus 3 Math Teacher Assistant at St. Lawrence University"><p>{PLATE_NY_MAIN_BODY}</p></StoryBlock>
        <StoryBlock title="Attributes"><Lines items={PLATE_NY_ATTRS_LINES.slice(0, 2)} /><h4>What I did</h4><Lines items={PLATE_NY_WHAT_DID} /></StoryBlock>
      </div>;
    case 'crv':
      return <div className="tour-original-content"><StoryBlock title={item.name}><p>{item.description}</p></StoryBlock></div>;
  }
}
