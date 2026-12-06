import { useMemo, useState } from 'react';
import { diyGptCorpus } from '../data/diyGptCorpus';
import { generateCharacters, nextCharacters, trainNGram } from '../lib/projectDemos';

export default function DiyGptDemo() {
  const [context, setContext] = useState(3);
  const [temperature, setTemperature] = useState(0);
  const [prompt, setPrompt] = useState('Once upon a time, ');
  const [output, setOutput] = useState('');
  const model = useMemo(() => trainNGram(diyGptCorpus, context), [context]);
  const next = nextCharacters(model, output || prompt, temperature);
  return <section className="mini-app mini-app--gpt" aria-label="DIY GPT language model demo">
    <header><span className="mini-app__badge">RUNNING LOCALLY / N-GRAM BASELINE</span><h3>One character at a time.</h3><p>Summer 2026. From counting patterns to building a transformer in NumPy.</p></header>
    <div className="mini-app__columns">
      <div>
        <label>Start a sentence<input aria-label="Start a sentence" value={prompt} maxLength={120} onChange={(event) => { setPrompt(event.target.value); setOutput(''); }} /></label>
        <div className="mini-app__controls"><label>Context<select aria-label="Context length" value={context} onChange={(event) => { setContext(Number(event.target.value)); setOutput(''); }}>{[2, 3, 4, 10].map((n) => <option value={n} key={n}>{n} characters</option>)}</select></label><label>Temperature<select aria-label="Temperature" value={temperature} onChange={(event) => setTemperature(Number(event.target.value))}><option value={0}>0 · most likely</option><option value={0.6}>0.6 · focused</option><option value={1}>1 · exploratory</option></select></label></div>
        <button className="mini-app__primary" type="button" onClick={() => setOutput(generateCharacters(model, prompt, 70, temperature))}>Generate 70 characters →</button>
        <div className="gpt-output" aria-label="Generated text" aria-live="polite">{output ? <><span>{prompt}</span>{output.slice(prompt.length)}</> : <span>Your generated text appears here.</span>}</div>
      </div>
      <aside className="gpt-probabilities"><h4>Next character</h4><code>“{next.context.replace(/ /g, '·')}”</code><p>{next.matched ? 'A pattern found in the training sample.' : 'Unseen context: smoothing gives every character a chance.'}</p>{next.choices.slice(0, 5).map(({ char, probability }) => <div key={char}><span>{char === ' ' ? 'space' : char === '\n' ? '↵' : char}</span><meter min={0} max={1} value={probability} /><b>{Math.round(probability * 100)}%</b></div>)}</aside>
    </div>
    <details><summary>What is actually running?</summary><p>A TypeScript port of the repository’s Shannon-style n-gram model, trained on its {diyGptCorpus.length}-character public sample. The RNN and transformer are part of the full NumPy project. This tiny baseline predicts characters, not answers to questions.</p><pre>{diyGptCorpus}</pre></details>
  </section>;
}
