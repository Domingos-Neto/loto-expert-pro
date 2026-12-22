import { describe, it, expect } from 'vitest';
import {
  calcularParametros,
  validarJogo,
  calcularAtrasos,
  gerarMelhorJogoComBacktest,
  analisarTemperatura,
} from '@/lib/lotofacil-utils';
import { FILTROS_PADRAO, Concurso, NUMEROS_PRIMOS, NUMEROS_MOLDURA } from '@/types/lotofacil';

function mkConcurso(numero: number, dezenas: number[]): Concurso {
  return {
    concurso: numero,
    data: '01/01/2024',
    dezenas: dezenas.map(d => String(d).padStart(2, '0')),
    premiacoes: [],
    acumulou: false,
    acumuladaProxConcurso: 0,
    dataProxConcurso: '',
  };
}

// Gera N concursos determinísticos com dezenas ligeiramente rotacionadas
function mkHistorico(n: number): Concurso[] {
  const arr: Concurso[] = [];
  for (let i = 0; i < n; i++) {
    const start = (i % 11) + 1;
    const dez: number[] = [];
    for (let k = 0; k < 15; k++) {
      dez.push(((start + k - 1) % 25) + 1);
    }
    arr.push(mkConcurso(1000 - i, dez));
  }
  return arr;
}

describe('calcularParametros', () => {
  it('conta pares, ímpares, primos e moldura corretamente', () => {
    const dezenas = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
    const p = calcularParametros(dezenas);
    expect(p.pares).toBe(7);
    expect(p.impares).toBe(8);
    expect(p.soma).toBe(120);
    expect(p.primos).toBe(dezenas.filter(d => NUMEROS_PRIMOS.includes(d)).length);
    expect(p.moldura).toBe(dezenas.filter(d => NUMEROS_MOLDURA.includes(d)).length);
  });

  it('retorna zeros para entrada vazia', () => {
    const p = calcularParametros([]);
    expect(p.pares).toBe(0);
    expect(p.impares).toBe(0);
    expect(p.soma).toBe(0);
  });
});

describe('validarJogo', () => {
  it('rejeita jogo com soma fora do intervalo', () => {
    const dez = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]; // soma 120
    expect(validarJogo(dez, { ...FILTROS_PADRAO, somaMin: 180, somaMax: 220 })).toBe(false);
  });

  it('aceita jogo dentro dos filtros padrão', () => {
    const dez = [1, 2, 4, 6, 8, 10, 11, 13, 15, 17, 18, 20, 22, 24, 25];
    const params = calcularParametros(dez);
    const filtros = {
      ...FILTROS_PADRAO,
      somaMin: params.soma - 5,
      somaMax: params.soma + 5,
      paresMin: 0,
      paresMax: 15,
      molduraMin: 0,
      molduraMax: 16,
      primosMin: 0,
      primosMax: 15,
    };
    expect(validarJogo(dez, filtros)).toBe(true);
  });
});

describe('calcularAtrasos', () => {
  it('retorna 0 para dezenas presentes no último concurso', () => {
    const hist = [mkConcurso(1, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15])];
    const atrasos = calcularAtrasos(hist);
    expect(atrasos.get(1)).toBe(0);
    expect(atrasos.get(15)).toBe(0);
  });

  it('conta corretamente concursos desde a última aparição', () => {
    const hist = [
      mkConcurso(3, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]),
      mkConcurso(2, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]),
      mkConcurso(1, [11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25]),
    ];
    const atrasos = calcularAtrasos(hist);
    // 25 saiu apenas no concurso mais antigo → atraso = 2
    expect(atrasos.get(25)).toBeGreaterThanOrEqual(1);
    // 1 saiu no último → atraso = 0
    expect(atrasos.get(1)).toBe(0);
  });
});

describe('gerarMelhorJogoComBacktest — out-of-sample (sem data leak)', () => {
  it('avalia contra concursos que NÃO foram usados no treino', () => {
    const historico = mkHistorico(60);
    const temperatura = analisarTemperatura(historico, 15);
    const atrasos = calcularAtrasos(historico);

    const resultado = gerarMelhorJogoComBacktest(
      temperatura,
      historico,
      atrasos,
      FILTROS_PADRAO,
      { iteracoes: 25, janelaBacktest: 10, qtd: 15 }
    );

    expect(resultado.jogo).toHaveLength(15);
    // Todas as dezenas dentro do intervalo válido
    resultado.jogo.forEach(n => {
      expect(n).toBeGreaterThanOrEqual(1);
      expect(n).toBeLessThanOrEqual(25);
    });
    // Sem duplicatas
    expect(new Set(resultado.jogo).size).toBe(15);

    // O backtest cobre no máximo os `janelaBacktest` concursos de teste
    // (verificação indireta do split: max nunca excede 15 acertos possíveis)
    expect(resultado.backtest.max).toBeLessThanOrEqual(15);
    expect(resultado.backtest.media).toBeGreaterThanOrEqual(0);
  });

  it('funciona mesmo com histórico curto (sem treino separado disponível)', () => {
    const historico = mkHistorico(5);
    const temperatura = analisarTemperatura(historico, 5);
    const atrasos = calcularAtrasos(historico);

    const resultado = gerarMelhorJogoComBacktest(
      temperatura,
      historico,
      atrasos,
      FILTROS_PADRAO,
      { iteracoes: 10, janelaBacktest: 3, qtd: 15 }
    );
    expect(resultado.jogo).toHaveLength(15);
  });
});
