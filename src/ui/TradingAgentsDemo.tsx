import { useState } from 'react';
import { simulateExecution, type TradingScenario } from '../lib/projectDemos';

const stages = ['Analysts', 'Research debate', 'Trader', 'Risk manager', 'Execution'];
const money = (amount: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(amount);
export default function TradingAgentsDemo() {
  const [step, setStep] = useState(0);
  const [cash, setCash] = useState(2000);
  const [allocation, setAllocation] = useState(50);
  const [scenario, setScenario] = useState<TradingScenario>('approved');
  const result = simulateExecution(scenario, cash, allocation);
  const messages = [
    'Fundamentals: sample revenue is improving. News: a new product launch. Technicals: momentum is positive. These are prepared fixture signals.',
    'Bull: operating progress supports the thesis. Bear: valuation and volatility could undermine it. The research team weighs both arguments.',
    `Proposal: buy DEMO at a sample $100 entry; $90 stop; $120 target; 3–6 month horizon. Requested allocation: ${allocation}% of available cash.`,
    scenario === 'risk' ? 'VETO: the fixture risk limit is exceeded. Do not open a new position.' : scenario === 'stop' ? 'Existing position: 10 shares. Sample price $84 has breached the stored $90 stop; an exit overrides the hold window.' : 'APPROVED: keep the stop and holding horizon attached to the proposal. Size against cash rather than portfolio equity.',
    result.reason,
  ];
  return <section className="mini-app mini-app--trading" aria-label="TradingAgents simulation">
    <header><span className="mini-app__badge">SIMULATION / SAMPLE DATA / NO ORDERS</span><h3>Many perspectives. One plan.</h3><p>My execution-agent fork of TauricResearch’s TradingAgents.</p></header>
    <div className="mini-app__controls trading-controls"><label>Scenario<select aria-label="Trading scenario" value={scenario} onChange={(event) => { setScenario(event.target.value as TradingScenario); setStep(0); }}><option value="approved">Approved proposal</option><option value="risk">Risk veto</option><option value="stop">Stop-loss exit</option></select></label><label>Available cash<select aria-label="Available cash" value={cash} onChange={(event) => { setCash(Number(event.target.value)); setStep(0); }}>{[1000, 2000, 5000].map((amount) => <option key={amount} value={amount}>{money(amount)}</option>)}</select></label><label>Cash allocation: {allocation}%<input aria-label="Cash allocation" type="range" min={10} max={100} step={10} value={allocation} onChange={(event) => { setAllocation(Number(event.target.value)); setStep(0); }} /></label></div>
    <ol className="trading-stages">{stages.map((stage, index) => <li key={stage} data-complete={index < step} aria-current={index === step ? 'step' : undefined}><span>{index < step ? '✓' : index + 1}</span>{stage}</li>)}</ol>
    <div className="trading-memo" aria-live="polite"><span>DEMO / {stages[step].toUpperCase()}</span><p>{messages[step]}</p>{step === 4 ? <div className="trading-result"><b>{result.action}</b><span>{result.shares} shares × {money(result.price)}<strong>{money(result.notional)}</strong></span></div> : null}</div>
    <div className="mini-app__actions"><button type="button" disabled={step === 0} onClick={() => setStep((value) => value - 1)}>← Previous</button><button className="mini-app__primary" type="button" onClick={() => setStep((value) => value === 4 ? 0 : value + 1)}>{step === 4 ? 'Replay simulation ↺' : `Next: ${stages[step + 1]} →`}</button></div>
    <p className="mini-app__footnote">{money(10000)} of existing holdings are excluded from buy sizing. All agent messages are scripted; no live prices, model calls, brokerage connection, or orders.</p>
  </section>;
}
