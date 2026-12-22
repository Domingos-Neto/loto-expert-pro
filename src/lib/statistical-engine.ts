import type { Concurso } from '@/types/lotofacil';

export interface StatisticalModel {
  probabilities: number[];
  transitions: number[];
  pairs: number[][];
}

export interface StrategyMetrics {
  media: number;
  max: number;
  premios11Plus: number;
  premios12Plus: number;
  premios13Plus: number;
  amostra: number;
  mediaAleatoria: number;
}

const universe = Array.from({ length: 25 }, (_, i) => i + 1);
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

// Beta(12,8) shrinks noisy frequencies toward the fair-draw marginal 15/25.
// Absence does not make a number "due": delays are not probability bonuses.
export function buildStatisticalModel(history: Concurso[]): StatisticalModel {
  const draws = history.slice(0, 120).map(c => new Set(c.dezenas.map(Number)));
  const probabilities = Array(26).fill(0.6) as number[];
  const transitions = Array(26).fill(0.6) as number[];
  const pairs = Array.from({ length: 26 }, () => Array(26).fill(0) as number[]);
  for (const n of universe) {
    let weighted = 0, totalWeight = 0, opportunities = 0, successes = 0;
    draws.forEach((draw, i) => {
      const weight = Math.exp(-i / 45);
      totalWeight += weight;
      if (draw.has(n)) weighted += weight;
      if (i > 0 && draw.has(n) === (draws[0]?.has(n) ?? false)) {
        opportunities++;
        if (draws[i - 1].has(n)) successes++;
      }
    });
    probabilities[n] = (weighted + 12) / (totalWeight + 20);
    transitions[n] = (successes + 12) / (opportunities + 20);
  }
  for (const a of universe) for (let b = a + 1; b <= 25; b++) {
    let countA = 0, countB = 0, joint = 0;
    for (const d of draws) {
      if (d.has(a)) countA++;
      if (d.has(b)) countB++;
      if (d.has(a) && d.has(b)) joint++;
    }
    // Residual co-occurrence, not raw counts (which just favor common numbers).
    // Fixed draw size induces negative association even under uniform randomness.
    const size = draws.length;
    const expected = size ? (countA / size) * (countB / size) * (35 / 36) : 0;
    pairs[a][b] = pairs[b][a] = size ? (joint / size - expected) * size / (size + 40) : 0;
  }
  return { probabilities, transitions, pairs };
}

export function sampleWeighted(weights: number[], count: number, random = Math.random): number[] {
  // Exponential race: weighted sampling without replacement, no duplicate repair.
  return universe.map(n => ({ n, key: -Math.log(Math.max(random(), Number.EPSILON)) / Math.max(weights[n] ?? 1, 0.001) }))
    .sort((a, b) => a.key - b.key).slice(0, count).map(x => x.n).sort((a, b) => a - b);
}

export function intrinsicScore(game: number[], model: StatisticalModel): number {
  const marginal = game.reduce((s, n) => s + model.probabilities[n], 0);
  let interaction = 0;
  for (let i = 0; i < game.length; i++) for (let j = i + 1; j < game.length; j++) interaction += model.pairs[game[i]][game[j]];
  return marginal + interaction / Math.max(game.length, 1);
}

export function advancedCandidate(
  mode: number, model: StatisticalModel, count: number,
  valid: (game: number[]) => boolean, random = Math.random,
): number[] {
  const weights = model.probabilities.map((p, n) => mode === 0 ? p : 0.65 * p + 0.35 * model.transitions[n]);
  let game = sampleWeighted(weights, count, random);
  for (let i = 0; i < 120 && !valid(game); i++) game = sampleWeighted(weights, count, random);
  if (mode === 0) return game;
  let score = intrinsicScore(game, model);
  let best = [...game], bestScore = valid(game) ? score : -Infinity;
  // Population crossover (mode 2) and annealed swap search (mode 1).
  // Objective uses training estimates only, never the draw being evaluated.
  for (let step = 0; step < 60; step++) {
    const outside = universe.filter(n => !game.includes(n));
    const child = [...game];
    if (mode === 2 && step % 8 === 0) {
      const parent = sampleWeighted(weights, count, random);
      const crossoverWeights = weights.map((w, n) => w * (game.includes(n) || parent.includes(n) ? 1.5 : 1));
      child.splice(0, child.length, ...sampleWeighted(crossoverWeights, count, random));
    } else {
      child[Math.floor(random() * count)] = outside[Math.floor(random() * outside.length)];
      child.sort((a, b) => a - b);
    }
    if (!valid(child)) continue;
    const next = intrinsicScore(child, model);
    const temperature = 0.15 * (1 - step / 60) + 0.001;
    if (next > score || (mode === 1 && random() < Math.exp((next - score) / temperature))) {
      game = child;
      score = next;
    }
    if (next > bestScore) { best = child; bestScore = next; }
  }
  return best;
}

export function metricsFromHits(hits: number[], count: number): StrategyMetrics {
  return {
    media: hits.length ? hits.reduce((s, n) => s + n, 0) / hits.length : 0,
    max: hits.length ? Math.max(...hits) : 0,
    premios11Plus: hits.filter(n => n >= 11).length,
    premios12Plus: hits.filter(n => n >= 12).length,
    premios13Plus: hits.filter(n => n >= 13).length,
    amostra: hits.length,
    mediaAleatoria: count * 15 / 25,
  };
}

export function runChronologicalEngine(
  input: Concurso[], count: number, iterations: number, window: number,
  valid: (game: number[]) => boolean,
  legacyFactory: (history: Concurso[]) => ((index: number) => number[]),
  random = Math.random,
) {
  // Reject malformed draws and duplicate contests before creating disjoint windows.
  const seen = new Set<number>();
  const history = [...input].sort((a, b) => b.concurso - a.concurso).filter(c => {
    const numbers = c.dezenas.map(Number);
    if (seen.has(c.concurso) || numbers.length !== 15 || new Set(numbers).size !== 15 || numbers.some(n => !Number.isInteger(n) || n < 1 || n > 25)) return false;
    seen.add(c.concurso);
    return true;
  });
  const names = ['Núcleo Estatístico', 'Correlação Estatística', 'Markov Cadeia', 'Fechamento Pro', 'Trios Fortes', 'Bayes Regularizado', 'Recozimento Simulado', 'Evolução Genética'];
  const cache = new Map<number, { model: StatisticalModel; legacy: (index: number) => number[] }>();
  const context = (offset: number) => {
    const stored = cache.get(offset);
    if (stored) return stored;
    const training = history.slice(offset);
    const created = { model: buildStatisticalModel(training), legacy: legacyFactory(training) };
    cache.set(offset, created);
    return created;
  };
  const generate = (index: number, offset: number) => {
    const ctx = context(offset);
    if (index >= 5) return advancedCandidate(index - 5, ctx.model, count, valid, random);
    let game = ctx.legacy(index);
    for (let attempt = 0; attempt < 24 && !valid(game); attempt++) game = ctx.legacy(index);
    return game;
  };
  const hit = (game: number[], draw: Concurso) => game.filter(n => draw.dezenas.map(Number).includes(n)).length;
  const holdoutSize = clamp(Math.trunc(window), 0, Math.max(0, history.length - 30));
  const calibrationSize = Math.min(8, Math.max(0, history.length - holdoutSize - 20));
  const ranking = names.map((nome, index) => {
    const hits: number[] = [];
    for (let i = holdoutSize + calibrationSize - 1; i >= holdoutSize; i--) {
      const game = generate(index, i + 1);
      if (valid(game)) hits.push(hit(game, history[i]));
    }
    const mean = hits.length ? hits.reduce((s, n) => s + n, 0) / hits.length : count * 0.6;
    const variance = hits.length ? hits.reduce((s, n) => s + (n - mean) ** 2, 0) / hits.length : 0;
    // Conservative calibration score penalizes instability and shrinks small samples.
    const mediaScore = (hits.length * mean + 10 * count * 0.6) / (hits.length + 10)
      - 0.15 * Math.sqrt(variance / Math.max(1, hits.length))
      - (calibrationSize ? (calibrationSize - hits.length) / calibrationSize : 0);
    return { nome, index, mediaScore, melhorAcerto: hits.length ? Math.max(...hits) : 0, amostra: hits.length };
  }).sort((a, b) => b.mediaScore - a.mediaScore);
  const winner = calibrationSize ? ranking[0].index : 5;
  const holdoutHits: number[] = [];
  // Winner is frozen BEFORE observing holdout outcomes. At each origin only
  // older contests train its model. No candidate is selected by holdout hits.
  for (let i = holdoutSize - 1; i >= 0; i--) {
    const game = generate(winner, i + 1);
    if (valid(game)) holdoutHits.push(hit(game, history[i]));
  }
  const model = context(0).model;
  let best: number[] = [], bestScore = -Infinity;
  const limit = clamp(Math.trunc(iterations) || 100, 8, 1000);
  const unique = new Set<string>();
  for (let i = 0; i < limit; i++) {
    const game = generate(winner, 0);
    if (!valid(game) || unique.has(game.join(','))) continue;
    unique.add(game.join(','));
    const score = intrinsicScore(game, model);
    if (score > bestScore) { best = game; bestScore = score; }
  }
  // Never silently return a ticket violating the user's filters.
  if (!best.length) {
    for (let i = 0; i < 3000; i++) {
      const game = sampleWeighted(Array(26).fill(1), count, random);
      if (valid(game)) { best = game; break; }
    }
  }
  if (!best.length) throw new Error('Não foi possível gerar um jogo com estes filtros. Amplie os intervalos e tente novamente.');
  return {
    jogo: best,
    backtest: metricsFromHits(holdoutHits, count),
    estrategia: names[winner],
    estatisticasEstrategias: ranking.map(({ index: _index, ...entry }) => entry),
  };
}