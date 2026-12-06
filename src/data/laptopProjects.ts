import { engineeringProjects, type EngineeringId } from './engineeringProjects';
import { JIMBO_README_MD_TEXT, ROYA_LINK_README_MD_TEXT } from './laptopReadmeTexts';

export type ProjectId = 'jimbo' | 'roya' | 'resumeagent' | 'diygpt' | 'trading' | 'engineering';
export type ProjectAction =
  | { project: 'engineering'; view: 'notes'; entry: EngineeringId }
  | { project: Exclude<ProjectId, 'engineering'>; view: 'notes' }
  | { project: 'jimbo' | 'roya'; view: 'demo' };
export const laptopProjects = [
  { id: 'jimbo', name: 'JimBo', category: 'FITNESS & SOFTWARE', description: 'AI Gym Mobile and Apple Watch App with gamification, rank system, and Analytical feedback to help first time gym goers.', logo: '/jimbo-logo.png', url: 'https://apps.apple.com/us/app/jimbo-ai-gym-tracker/id6760950960', notes: JIMBO_README_MD_TEXT, stack: ['Artificial Intelligence', 'Product Development', 'Full-Stack Engineering', 'Data Analytics', 'Gamification', 'Business Strategy'] },
  { id: 'roya', name: 'Roya Link', category: 'EDUCATION & ACCESS', description: 'AI Translation software Startup with 2 of my friends. 1st in Earlham College! Top 30 Startup in the US!', logo: '/roya-link-logo.png', url: 'https://www.roya-link.org/', notes: ROYA_LINK_README_MD_TEXT, stack: ['Artificial Intelligence', 'Entrepreneurship', 'Product Development', 'Business Strategy', 'Educational Accessibility', 'Social Impact'] },
  { id: 'resumeagent', name: 'Resume Agent', category: 'CAREERS & AI', description: 'Free Resume evaluator with career specific feedback for me and my friends.', logo: '/resume-document.svg', url: 'https://resumeagent.lol', source: 'https://github.com/Philemon518/ResumeAgent-Backend', stack: ['Next.js', 'FastAPI', 'AI evaluation'] },
  { id: 'diygpt', name: 'Summer Projects 2026', category: 'SUMMER 2026', description: '7 weeks 7 Projects across Physics, Computer Science, and Engineering!', logo: null, mark: '>_', stack: ['Physics', 'Engineering', 'Computer science'] },
  { id: 'trading', name: 'Trading Agent', category: 'MULTI-AGENT SYSTEMS', description: 'A fully automated multi-agent finance framework connected to Alpaca Paper Trading. Starting with $10,000 in paper capital, it returned 10.94% in one month.', logo: null, mark: '↗', url: 'https://github.com/Philemon518/TradingAgents/tree/feat/alpaca-paper-execution', stack: ['Python', 'LangGraph', 'Paper trading'] },
  { id: 'engineering', name: 'Engineering', category: 'HANDS-ON ENGINEERING', description: 'Engineering projects I have worked on.', logo: null, mark: '⚙', stack: ['Electrolysis', 'Automotive repair'] },
] as const;

export function isProjectAction(value: unknown): value is ProjectAction {
  if (!value || typeof value !== 'object') return false;
  const action = value as Record<string, unknown>;
  if (action.project === 'engineering') {
    return action.view === 'notes' && typeof action.entry === 'string' && Object.prototype.hasOwnProperty.call(engineeringProjects, action.entry);
  }
  if (action.view === 'demo') return action.project === 'jimbo' || action.project === 'roya';
  return action.view === 'notes' && laptopProjects.some(project => project.id === action.project);
}
