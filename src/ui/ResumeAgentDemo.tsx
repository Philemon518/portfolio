import { useState } from 'react';

// Category names and weights match the public backend's software_engineering_intern/role.json.
const categories = [
  { name: 'Open Source', max: 35, scores: [7, 18], evidence: ['Personal repositories show initiative; no external contributions are documented.', 'Two accepted fixes to an external library include tests and a maintainer review.'], next: 'Show reviewed contributions to projects maintained by others.' },
  { name: 'Self Projects', max: 30, scores: [18, 25], evidence: ['A full-stack scheduling project has source code and documentation.', 'The scheduling app has a working demo and a documented reduction in booking conflicts.'], next: 'Link a working demo and describe measurable user impact.' },
  { name: 'Production Experience', max: 25, scores: [8, 14], evidence: ['A campus team project demonstrates collaboration; production ownership is limited.', 'A campus deployment serves a student club, with issue triage and release notes.'], next: 'Explain deployment, maintenance, and your individual responsibilities.' },
  { name: 'Technical Skills', max: 10, scores: [7, 8], evidence: ['Python, TypeScript, SQL, and Git are supported by project examples.', 'Tests, SQL migrations, and a documented API support the listed skills.'], next: 'Connect each listed skill to concrete implementation evidence.' },
];
export default function ResumeAgentDemo() {
  const [step, setStep] = useState(0);
  const [improved, setImproved] = useState(false);
  const variant = improved ? 1 : 0;
  const score = categories.reduce((sum, category) => sum + category.scores[variant], 0);
  return <section className="mini-app mini-app--resume" aria-label="ResumeAgent sample evaluation">
    <header><span className="mini-app__badge">RESUMEAGENT.LOL / SAMPLE PREVIEW</span><h3>Feedback you can act on.</h3><p>A fictional CV. The real intern rubric. Prepared example results.</p></header>
    <ol className="mini-app__steps">{['Rubric', 'Sample CV', 'Evidence & results'].map((label, index) => <li key={label} aria-current={step === index ? 'step' : undefined}>{String(index + 1).padStart(2, '0')} {label}</li>)}</ol>
    {step === 0 ? <div><h4>Software Engineering Intern</h4><p>The backend rubric evaluates four categories, with up to 100 category points and up to 20 bonus points.</p><div className="resume-weights">{categories.map((category) => <div key={category.name}><span>{category.name}</span><b>{category.max}</b></div>)}</div><button className="mini-app__primary" type="button" onClick={() => setStep(1)}>Choose this rubric →</button></div> : step === 1 ? <div><div className="resume-sample"><b>Alex · fictional sample candidate</b><p>Python, TypeScript, SQL. Built a campus scheduling app and worked on a student team.</p><p>{improved ? 'Added: accepted external pull requests, a live app with measured impact, and deployment responsibilities.' : 'The initial CV lists technologies and a repository, with little detail about outcomes.'}</p></div><label className="mini-app__check"><input type="checkbox" checked={improved} onChange={(event) => setImproved(event.target.checked)} /> Add stronger project evidence</label><div className="mini-app__actions"><button type="button" onClick={() => setStep(0)}>← Rubric</button><button className="mini-app__primary" type="button" onClick={() => setStep(2)}>View sample evaluation →</button></div></div> : <div>
      <div className="resume-score"><strong>{score}<small>/100</small></strong><span>Category subtotal<br /><small>Bonus 0 · deductions 0 · maximum final score 120</small></span></div>
      <div className="resume-results">{categories.map((category) => <details key={category.name}><summary><span>{category.name}</span><b>{category.scores[variant]}/{category.max}</b></summary><meter min={0} max={category.max} value={category.scores[variant]} /><p><b>Evidence:</b> {category.evidence[variant]}</p><p><b>Next band:</b> {category.next}</p></details>)}</div>
      <button type="button" onClick={() => setStep(1)}>← Change the sample CV</button>
    </div>}
    <p className="mini-app__footnote">Prepared scores illustrate the interface; this preview does not upload a CV or call an AI model. Full evaluation and PDF reports are available at <a href="https://resumeagent.lol" target="_blank" rel="noopener noreferrer">resumeagent.lol ↗</a>.</p>
  </section>;
}
