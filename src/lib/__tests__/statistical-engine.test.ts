import { describe, expect, it, vi } from 'vitest';
import { advancedCandidate, buildStatisticalModel, metricsFromHits, runChronologicalEngine, sampleWeighted } from '@/lib/statistical-engine';
import { analisarTemperatura, calcularAtrasos, gerarMelhorJogoComBacktest, validarJogo } from '@/lib/lotofacil-utils';
import { FILTROS_PADRAO, type Concurso } from '@/types/lotofacil';

const ticket = [1, 2, 4, 6, 8, 10, 11, 13, 15, 17, 18, 20, 22, 24, 25];
const history = (size: number): Concurso[] => Array.from({ length: size }, (_, i) => ({
  concurso: size - i, data: '01/01/2026', dezenas: ticket.map(String), premiacoes: [],
  acumulou: false, acumuladaProxConcurso: 0, dataProxConcurso: '',
}));
function seeded() {
  let seed = 17;
  return () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
}

describe('mathematical strategy engine', () => {
  it('uses the fair-draw prior when there is no evidence', () => {
    const model = buildStatisticalModel([]);
    expect(model.probabilities.slice(1)).toEqual(Array(25).fill(0.6));
    expect(model.transitions.slice(1)).toEqual(Array(25).fill(0.6));
    expect(model.pairs.flat().every(n => n === 0)).toBe(true);
  });
  it('samples unique bounded numbers for all supported ticket sizes', () => {
    for (let size = 15; size <= 20; size++) {
      const game = sampleWeighted(Array(26).fill(0.6), size, seeded());
      expect(game).toHaveLength(size);
      expect(new Set(game).size).toBe(size);
      expect(game.every(n => n >= 1 && n <= 25)).toBe(true);
    }
  });
  it('preserves structural constraints in annealing and genetic candidates', () => {
    for (const mode of [0, 1, 2]) {
      const valid = (game: number[]) => validarJogo(game, FILTROS_PADRAO);
      const game = advancedCandidate(mode, buildStatisticalModel(history(50)), 15, valid, seeded());
      expect(valid(game)).toBe(true);
    }
  });
  it('trains every evaluation origin exclusively on older contests', () => {
    const input = history(55);
    const origins: number[][] = [];
    const result = runChronologicalEngine(input, 15, 8, 5, () => true, training => {
      origins.push(training.map(c => c.concurso));
      return () => [...ticket];
    }, seeded());
    for (let contest = 55; contest >= 51; contest--) {
      const training = origins.find(ids => ids[0] === contest - 1);
      expect(training).toBeDefined();
      expect(training?.every(id => id < contest)).toBe(true);
    }
    expect(result.backtest.amostra).toBe(5);
    expect(result.backtest.mediaAleatoria).toBe(9);
    expect(origins.some(ids => ids[0] === 55)).toBe(true);
  });
  it('never selects a strategy using holdout outcomes', () => {
    const input = history(55);
    const factory = () => () => [...ticket];
    const first = runChronologicalEngine(input, 15, 8, 5, () => true, factory, seeded());
    const changed = input.map((c, i) => i < 5 ? { ...c, dezenas: Array.from({ length: 15 }, (_, n) => String(n + 5)) } : c);
    const second = runChronologicalEngine(changed, 15, 8, 5, () => true, factory, seeded());
    expect(second.estrategia).toBe(first.estrategia);
    expect(second.estatisticasEstrategias).toEqual(first.estatisticasEstrategias);
  });
  it('reports no holdout performance with insufficient history', () => {
    const result = runChronologicalEngine(history(4), 15, 8, 20, () => true, () => () => ticket, seeded());
    expect(result.backtest.amostra).toBe(0);
    expect(result.backtest.media).toBe(0);
    expect(result.estrategia).toBe('Bayes Regularizado');
  });
  it('counts exact hit thresholds and fair-draw baseline', () => {
    expect(metricsFromHits([9, 11, 12, 13, 15], 15)).toEqual({
      media: 12, max: 15, premios11Plus: 4, premios12Plus: 3, premios13Plus: 2, amostra: 5, mediaAleatoria: 9,
    });
  });
  it('rejects malformed tickets and impossible generation requests', () => {
    expect(validarJogo([...ticket.slice(1), 25], FILTROS_PADRAO)).toBe(false);
    expect(validarJogo([...ticket.slice(1), 26], FILTROS_PADRAO)).toBe(false);
    expect(() => runChronologicalEngine([], 15, 8, 20, () => false, () => () => ticket, seeded())).toThrow('Amplie');
  });
  it('integrates all eight strategies and returns a filter-valid next ticket', () => {
    const input = history(50);
    const spy = vi.spyOn(Math, 'random').mockImplementation(seeded());
    try {
      const result = gerarMelhorJogoComBacktest(analisarTemperatura(input), input, calcularAtrasos(input), FILTROS_PADRAO, { iteracoes: 16, janelaBacktest: 5 });
      expect(result.estatisticasEstrategias).toHaveLength(8);
      expect(validarJogo(result.jogo, FILTROS_PADRAO)).toBe(true);
    } finally { spy.mockRestore(); }
  });
});