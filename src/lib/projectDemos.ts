/** Browser adaptation of src/ngram.py; sources and licenses: docs/project-demos.md. */
export function trainNGram(text: string, contextLength: number) {
  const length = Math.max(1, Math.min(10, Math.floor(contextLength)));
  const vocab = Array.from(new Set(text)).sort();
  const counts = new Map<string, Map<string, number>>();
  for (let i = length; i < text.length; i++) {
    const context = text.slice(i - length, i);
    const row = counts.get(context) ?? new Map<string, number>();
    row.set(text[i], (row.get(text[i]) ?? 0) + 1);
    counts.set(context, row);
  }
  return { length, vocab, counts };
}
export function nextCharacters(model: ReturnType<typeof trainNGram>, prompt: string, temperature = 1) {
  const context = prompt.slice(-model.length).padStart(model.length, ' ');
  const counts = model.counts.get(context);
  const weights = model.vocab.map((char) => ({ char, weight: (counts?.get(char) ?? 0) + 0.01 }));
  // Log-space normalization keeps low-temperature sampling numerically stable.
  const max = Math.max(...weights.map((item) => Math.log(item.weight)));
  const adjusted = weights.map((item) => ({ char: item.char, weight: temperature <= 0 ? Number(Math.log(item.weight) === max) : Math.exp((Math.log(item.weight) - max) / temperature) }));
  const sum = adjusted.reduce((total, item) => total + item.weight, 0);
  return { context, matched: !!counts, choices: adjusted.map(({ char, weight }) => ({ char, probability: weight / sum })).sort((a, b) => b.probability - a.probability) };
}
export function generateCharacters(model: ReturnType<typeof trainNGram>, prompt: string, length: number, temperature: number, random: () => number = Math.random) {
  let output = prompt;
  for (let i = 0; i < Math.min(120, Math.max(0, length)); i++) {
    const { choices } = nextCharacters(model, output, temperature);
    let sample = Math.max(0, Math.min(0.999999, random()));
    let char = choices[choices.length - 1]?.char ?? '';
    for (const choice of choices) { sample -= choice.probability; if (sample < 0) { char = choice.char; break; } }
    output += char;
  }
  return output;
}

/** Same four-decimal, cash-only sizing as execution/agent.py; no broker integration. */
export function sizeSimulatedBuy(cash: number, allocation: number, price: number) {
  if (![cash, allocation, price].every(Number.isFinite) || cash <= 0 || allocation <= 0 || price <= 0) return 0;
  return Math.floor(Math.min(cash, cash * Math.min(100, allocation) / 100) / price * 10000) / 10000;
}
export type TradingScenario = 'approved' | 'risk' | 'stop';
export function simulateExecution(scenario: TradingScenario, cash: number, allocation: number) {
  if (scenario === 'risk') return { action: 'HOLD', shares: 0, notional: 0, price: 100, reason: 'Risk manager rejects the new position. Cash stays available.' };
  if (scenario === 'stop') return { action: 'SELL', shares: 10, notional: 840, price: 84, reason: 'Sample price $84 is below the stored $90 stop. Exit the 10-share fixture even within its hold window.' };
  const shares = sizeSimulatedBuy(cash, allocation, 100);
  return { action: shares > 0 ? 'BUY' : 'HOLD', shares, notional: Math.round(shares * 100 * 100) / 100, price: 100, reason: 'Size the approved proposal from available cash only. Existing holdings are excluded.' };
}
