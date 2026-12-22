import {
  Concurso,
  JogoParametros,
  CicloInfo,
  TemperaturaAnalise,
  FiltrosGeracao,
  NUMEROS_PRIMOS,
  NUMEROS_MOLDURA,
  NUMEROS_FIBONACCI,
  MULTIPLOS_3,
  FILTROS_PADRAO,
  GRID_LINHAS,
  GRID_COLUNAS,
} from '@/types/lotofacil';
import { validarVisaoHumana } from '@/lib/human-vision-utils';
import { calcularCorrelacaoPares, calcularRepeticaoStats } from '@/lib/correlation-utils';
import { runChronologicalEngine, type StrategyMetrics } from '@/lib/statistical-engine';

// Calculate game parameters
export function calcularParametros(dezenas: number[]): JogoParametros {
  const pares = dezenas.filter(d => d % 2 === 0).length;
  const impares = dezenas.length - pares;
  const primos = dezenas.filter(d => NUMEROS_PRIMOS.includes(d)).length;
  const moldura = dezenas.filter(d => NUMEROS_MOLDURA.includes(d)).length;
  const soma = dezenas.reduce((a, b) => a + b, 0);
  const fibonaccis = dezenas.filter(d => NUMEROS_FIBONACCI.includes(d)).length;
  const multiplos3 = dezenas.filter(d => MULTIPLOS_3.includes(d)).length;

  return {
    pares,
    impares,
    primos,
    moldura,
    soma,
    repetidas: 0, // Calculated separately when comparing
    fibonaccis,
    multiplos3,
  };
}

// Calculate cycle information
export function calcularCiclo(resultados: Concurso[]): CicloInfo {
  if (!resultados || resultados.length === 0) {
    return {
      status: 'ABERTO',
      numeroCiclo: 0,
      totalDezenas: 25,
      dezenasQueJaSairam: [],
      dezenasFaltantes: Array.from({ length: 25 }, (_, i) => i + 1),
      concursosNoCiclo: 0,
    };
  }

  // Sort by contest number ascending
  const sortedResults = [...resultados].sort((a, b) => a.concurso - b.concurso);

  let cicloCount = 1;
  let dezenasAtuais = new Set<number>();
  let concursosNoCicloAtual = 0;

  for (const resultado of sortedResults) {
    const dezenas = resultado.dezenas.map(d => parseInt(d));
    
    dezenas.forEach(d => dezenasAtuais.add(d));
    concursosNoCicloAtual++;

    if (dezenasAtuais.size === 25) {
      cicloCount++;
      dezenasAtuais = new Set<number>();
      concursosNoCicloAtual = 0;
    }
  }

  const dezenasQueJaSairam = Array.from(dezenasAtuais).sort((a, b) => a - b);
  const dezenasFaltantes = Array.from({ length: 25 }, (_, i) => i + 1)
    .filter(n => !dezenasAtuais.has(n));

  return {
    status: dezenasFaltantes.length === 0 ? 'FECHADO' : 'ABERTO',
    numeroCiclo: cicloCount,
    totalDezenas: 25,
    dezenasQueJaSairam,
    dezenasFaltantes,
    concursosNoCiclo: concursosNoCicloAtual,
  };
}

// Analyze temperature (hot/warm/cold numbers)
export function analisarTemperatura(resultados: Concurso[], janela: number = 15): TemperaturaAnalise {
  if (!resultados || resultados.length === 0) {
    return {
      quentes: [],
      mornas: [],
      frias: Array.from({ length: 25 }, (_, i) => i + 1),
      frequencias: new Map(),
    };
  }

  const amostra = resultados.slice(0, janela);
  const frequencias = new Map<number, number>();

  // Initialize all numbers with 0
  for (let i = 1; i <= 25; i++) {
    frequencias.set(i, 0);
  }

  // Count frequencies
  for (const resultado of amostra) {
    for (const dezena of resultado.dezenas) {
      const num = parseInt(dezena);
      frequencias.set(num, (frequencias.get(num) || 0) + 1);
    }
  }

  // Sort by frequency
  const ranking = Array.from(frequencias.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([num]) => num);

  return {
    quentes: ranking.slice(0, 10),
    mornas: ranking.slice(10, 18),
    frias: ranking.slice(18),
    frequencias,
  };
}

// Calculate delay for each number
export function calcularAtrasos(resultados: Concurso[]): Map<number, number> {
  const atrasos = new Map<number, number>();
  
  for (let i = 1; i <= 25; i++) {
    atrasos.set(i, 0);
  }

  if (!resultados || resultados.length === 0) {
    return atrasos;
  }

  const sortedResults = [...resultados].sort((a, b) => b.concurso - a.concurso);

  for (let num = 1; num <= 25; num++) {
    let delay = 0;
    for (const resultado of sortedResults) {
      const dezenas = resultado.dezenas.map(d => parseInt(d));
      if (dezenas.includes(num)) {
        break;
      }
      delay++;
    }
    atrasos.set(num, delay);
  }

  return atrasos;
}

// Validate game against filters (enhanced with row/column/consecutive checks)
export function validarJogo(dezenas: number[], filtros: FiltrosGeracao): boolean {
  if (dezenas.length < 15 || dezenas.length > 20 || new Set(dezenas).size !== dezenas.length || dezenas.some(n => !Number.isInteger(n) || n < 1 || n > 25)) return false;
  const params = calcularParametros(dezenas);

  if (params.pares < filtros.paresMin || params.pares > filtros.paresMax) return false;
  if (params.soma < filtros.somaMin || params.soma > filtros.somaMax) return false;
  if (params.moldura < filtros.molduraMin || params.moldura > filtros.molduraMax) return false;
  if (params.primos < filtros.primosMin || params.primos > filtros.primosMax) return false;

  // Row distribution: avoid completely empty rows (full rows OK for 18+ dezenas)
  for (const linha of GRID_LINHAS) {
    const count = dezenas.filter(d => linha.includes(d)).length;
    if (count === 0) return false;
    if (dezenas.length <= 17 && count === 5) return false;
  }

  // Column distribution: avoid completely empty columns
  for (const coluna of GRID_COLUNAS) {
    const count = dezenas.filter(d => coluna.includes(d)).length;
    if (count === 0) return false;
    if (dezenas.length <= 17 && count === 5) return false;
  }

  // Consecutive numbers: max 4 consecutive allowed (historical pattern)
  const sorted = [...dezenas].sort((a, b) => a - b);
  let maxConsec = 1, curConsec = 1;
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] === sorted[i - 1] + 1) {
      curConsec++;
      maxConsec = Math.max(maxConsec, curConsec);
    } else {
      curConsec = 1;
    }
  }
  if (maxConsec > 4) return false;

  return true;
}

// Generate a game using the statistical engine with correlation, repetition, delay and distribution data
export function gerarJogoInteligente(
  temperatura: TemperaturaAnalise,
  filtros: FiltrosGeracao,
  qtdDezenas: number = 15,
  jogosExistentes: number[][] = [],
  opcoes?: {
    correlacoes?: Map<string, number>;
    repeticaoStats?: { mediaRepeticoes: number; modaRepeticoes: number; dezenasMaisRepetidas: number[] };
    ultimoConcursoDezenas?: number[];
    atrasos?: Map<number, number>;
  }
): number[] {
  const maxTentativas = 2000;
  let tentativa = 0;

  // Pre-calculate max correlation frequency for normalization
  let maxCorrelFreq = 1;
  if (opcoes?.correlacoes) {
    for (const freq of opcoes.correlacoes.values()) {
      if (freq > maxCorrelFreq) maxCorrelFreq = freq;
    }
  }

  // Pre-calculate max delay for normalization
  let maxDelay = 1;
  if (opcoes?.atrasos) {
    for (const d of opcoes.atrasos.values()) {
      if (d > maxDelay) maxDelay = d;
    }
  }

  while (tentativa < maxTentativas) {
    tentativa++;

    const jogo = new Set<number>();

    // STEP 1: Repetition-aware seeding — carry over numbers from last draw
    if (opcoes?.ultimoConcursoDezenas && opcoes?.repeticaoStats) {
      const targetRepeticoes = opcoes.repeticaoStats.modaRepeticoes;
      const lastDraw = [...opcoes.ultimoConcursoDezenas];
      shuffleArray(lastDraw);
      const variance = Math.floor(Math.random() * 5) - 2;
      const qtdRepetir = Math.max(0, Math.min(
        targetRepeticoes + variance,
        lastDraw.length
      ));
      for (let i = 0; i < qtdRepetir && jogo.size < qtdDezenas; i++) {
        jogo.add(lastDraw[i]);
      }
    }

    // STEP 2: Delay-weighted selection — favor "overdue" numbers
    if (opcoes?.atrasos && jogo.size < qtdDezenas) {
      const delayNumbers = Array.from({ length: 25 }, (_, i) => i + 1)
        .filter(n => !jogo.has(n))
        .map(n => ({
          num: n,
          weight: Math.pow((opcoes.atrasos!.get(n) || 0) / maxDelay, 1.5) + 0.1,
        }));

      // Pick 2-4 overdue numbers with weighted random
      const qtdDelay = 2 + Math.floor(Math.random() * 3);
      for (let i = 0; i < qtdDelay && delayNumbers.length > 0 && jogo.size < qtdDezenas; i++) {
        const totalW = delayNumbers.reduce((s, d) => s + d.weight, 0);
        let r = Math.random() * totalW;
        let chosen = delayNumbers.length - 1;
        for (let k = 0; k < delayNumbers.length; k++) {
          r -= delayNumbers[k].weight;
          if (r <= 0) { chosen = k; break; }
        }
        jogo.add(delayNumbers[chosen].num);
        delayNumbers.splice(chosen, 1);
      }
    }

    // STEP 3: Add hot numbers with randomized quantity (25-40% of target)
    const pctQuentes = 0.25 + Math.random() * 0.15;
    const qtdQuentes = Math.floor(qtdDezenas * pctQuentes);
    const quentesDisponiveis = [...temperatura.quentes].filter(n => !jogo.has(n));
    shuffleArray(quentesDisponiveis);
    for (let i = 0; i < Math.min(qtdQuentes, quentesDisponiveis.length) && jogo.size < qtdDezenas; i++) {
      jogo.add(quentesDisponiveis[i]);
    }

    // STEP 4: Correlation-guided WEIGHTED RANDOM selection for remaining slots
    if (opcoes?.correlacoes && jogo.size < qtdDezenas) {
      const selecionados = Array.from(jogo);
      const candidatos = Array.from({ length: 25 }, (_, i) => i + 1)
        .filter(n => !jogo.has(n));

      const scored = candidatos.map(n => {
        let score = 0;
        for (const sel of selecionados) {
          const key = Math.min(n, sel) + '-' + Math.max(n, sel);
          score += (opcoes.correlacoes!.get(key) || 0) / maxCorrelFreq;
        }
        // Temperature bonus
        if (temperatura.mornas.includes(n)) score += 0.3;
        if (temperatura.frias.includes(n)) score += 0.15;
        // Delay bonus
        if (opcoes?.atrasos) {
          score += ((opcoes.atrasos.get(n) || 0) / maxDelay) * 0.2;
        }
        score = Math.max(score, 0.05);
        return { num: n, score };
      });

      const slotsToFill = qtdDezenas - jogo.size;
      for (let s = 0; s < slotsToFill && scored.length > 0; s++) {
        const totalWeight = scored.reduce((sum, item) => sum + item.score, 0);
        let rand = Math.random() * totalWeight;
        let chosen = scored.length - 1;
        for (let k = 0; k < scored.length; k++) {
          rand -= scored[k].score;
          if (rand <= 0) { chosen = k; break; }
        }
        jogo.add(scored[chosen].num);
        scored.splice(chosen, 1);
      }
    }

    // STEP 5: Add warm numbers if still needed
    const mornasDisponiveis = [...temperatura.mornas].filter(n => !jogo.has(n));
    shuffleArray(mornasDisponiveis);
    for (let i = 0; i < mornasDisponiveis.length && jogo.size < qtdDezenas; i++) {
      jogo.add(mornasDisponiveis[i]);
    }

    // STEP 6: Fill remaining with random
    const restantes = Array.from({ length: 25 }, (_, i) => i + 1).filter(n => !jogo.has(n));
    shuffleArray(restantes);
    for (const n of restantes) {
      if (jogo.size >= qtdDezenas) break;
      jogo.add(n);
    }

    const dezenasArray = Array.from(jogo).sort((a, b) => a - b);

    // Validate against enhanced filters
    if (!validarJogo(dezenasArray, filtros)) continue;

    // Human vision validation — ensures expert-level spatial quality
    if (!validarVisaoHumana(dezenasArray)) continue;

    // Check for duplicates in existing games
    if (filtros.evitarRepeticao && jogosExistentes.length > 0) {
      const isDuplicate = jogosExistentes.some(existing => {
        const intersection = existing.filter(n => dezenasArray.includes(n));
        return intersection.length >= 13;
      });
      if (isDuplicate) continue;
    }

    return dezenasArray;
  }

  // Fallback: return a valid random game (shuffled, not sequential)
  const fallback = Array.from({ length: 25 }, (_, i) => i + 1);
  shuffleArray(fallback);
  return fallback.slice(0, qtdDezenas).sort((a, b) => a - b);
}

// ============================================================
// NOVA ESTRATÉGIA: GERADOR ULTRA + BACKTEST HISTÓRICO
// ============================================================
// Em vez de pontuar candidatos só por heurísticas, simulamos cada um
// contra os últimos N concursos REAIS e escolhemos o que TERIA acertado
// mais. Seleção por desempenho histórico, não por padrão abstrato.

export function gerarCandidatoNucleo(
  resultados: Concurso[],
  atrasos: Map<number, number>,
  qtd: number = 15
): number[] {
  if (!resultados || resultados.length === 0) {
    const r = Array.from({ length: 25 }, (_, i) => i + 1);
    shuffleArray(r);
    return r.slice(0, qtd).sort((a, b) => a - b);
  }

  const janela = resultados.slice(0, 50);
  const freq = new Map<number, number>();
  for (let i = 1; i <= 25; i++) freq.set(i, 0);
  for (const c of janela) for (const d of c.dezenas) {
    const n = parseInt(d);
    freq.set(n, (freq.get(n) || 0) + 1);
  }
  const topFreq = Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([n]) => n);

  const ultimo = resultados[0].dezenas.map(d => parseInt(d));
  const jogo = new Set<number>();

  // Repetição: 8-10 do último concurso (modal histórica)
  const qtdRep = 8 + Math.floor(Math.random() * 3);
  const ultShuf = [...ultimo];
  shuffleArray(ultShuf);
  for (let i = 0; i < qtdRep && jogo.size < qtd; i++) jogo.add(ultShuf[i]);

  // Núcleo top-freq
  for (const n of topFreq) {
    if (jogo.size >= qtd - 2) break;
    jogo.add(n);
  }

  // 1 atrasada
  const atrasadas = Array.from(atrasos.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([n]) => n)
    .filter(n => !jogo.has(n));
  if (atrasadas.length > 0 && jogo.size < qtd) {
    jogo.add(atrasadas[Math.floor(Math.random() * Math.min(3, atrasadas.length))]);
  }

  for (const n of topFreq) {
    if (jogo.size >= qtd) break;
    jogo.add(n);
  }

  let arr = Array.from(jogo).sort((a, b) => a - b);

  // Reparo: 2-4 por linha (evita linhas vazias/cheias)
  for (let t = 0; t < 30; t++) {
    let prob = -1;
    for (let i = 0; i < GRID_LINHAS.length; i++) {
      const c = arr.filter(d => GRID_LINHAS[i].includes(d)).length;
      if (c === 0 || c === 5) { prob = i; break; }
    }
    if (prob === -1) break;
    const linha = GRID_LINHAS[prob];
    const naLinha = arr.filter(d => linha.includes(d));
    if (naLinha.length === 5) {
      const remover = naLinha.sort((a, b) => (freq.get(a) || 0) - (freq.get(b) || 0))[0];
      arr = arr.filter(d => d !== remover);
    }
    if (arr.length < qtd) {
      const cand = linha.filter(d => !arr.includes(d))
        .sort((a, b) => (freq.get(b) || 0) - (freq.get(a) || 0));
      if (cand.length > 0) arr.push(cand[0]);
    }
    arr = arr.sort((a, b) => a - b);
  }

  while (arr.length > qtd) arr.pop();
  while (arr.length < qtd) {
    const faltam = Array.from({ length: 25 }, (_, i) => i + 1).filter(n => !arr.includes(n));
    arr.push(faltam[Math.floor(Math.random() * faltam.length)]);
    arr.sort((a, b) => a - b);
  }
  return arr;
}

export function backtestJogo(jogo: number[], resultados: Concurso[], janela: number = 10): {
  media: number; max: number; premios11Plus: number;
} {
  const amostra = resultados.slice(0, janela);
  if (amostra.length === 0) return { media: 0, max: 0, premios11Plus: 0 };
  let total = 0, max = 0, premios = 0;
  for (const c of amostra) {
    const dez = c.dezenas.map(d => parseInt(d));
    const acertos = jogo.filter(n => dez.includes(n)).length;
    total += acertos;
    if (acertos > max) max = acertos;
    if (acertos >= 11) premios++;
  }
  return { media: total / amostra.length, max, premios11Plus: premios };
}

// ============================================================
// NOVAS ESTRATÉGIAS DE PROS — MARKOV, FECHAMENTO, TRIOS FORTES
// ============================================================

// Markov transition: P(num | last_draw). Constrói matriz "se X saiu, qual a
// chance de Y sair no próximo concurso?" — captura sequências reais.
export function calcularMatrizMarkov(resultados: Concurso[], janela: number = 100): Map<number, Map<number, number>> {
  const matriz = new Map<number, Map<number, number>>();
  for (let i = 1; i <= 25; i++) matriz.set(i, new Map());
  const sorted = [...resultados].sort((a, b) => b.concurso - a.concurso).slice(0, janela);
  // sorted[0] = mais recente; iteramos do mais antigo → mais novo
  for (let i = sorted.length - 1; i > 0; i--) {
    const cur = sorted[i].dezenas.map(d => parseInt(d));
    const next = sorted[i - 1].dezenas.map(d => parseInt(d));
    for (const c of cur) {
      const row = matriz.get(c)!;
      for (const n of next) {
        row.set(n, (row.get(n) || 0) + 1);
      }
    }
  }
  return matriz;
}

// Strong trios: triplas de dezenas que mais co-ocorrem nos últimos N concursos
export function calcularTriosFortes(resultados: Concurso[], janela: number = 50): number[][] {
  const cont = new Map<string, number>();
  const amostra = resultados.slice(0, janela);
  for (const c of amostra) {
    const d = c.dezenas.map(x => parseInt(x)).sort((a, b) => a - b);
    for (let i = 0; i < d.length; i++)
      for (let j = i + 1; j < d.length; j++)
        for (let k = j + 1; k < d.length; k++) {
          const key = `${d[i]}-${d[j]}-${d[k]}`;
          cont.set(key, (cont.get(key) || 0) + 1);
        }
  }
  return Array.from(cont.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 30)
    .map(([k]) => k.split('-').map(Number));
}

// Estratégia Markov: parte das dezenas do último sorteio e seleciona as que
// historicamente mais "puxam" cada uma delas no próximo concurso.
export function gerarCandidatoMarkov(
  resultados: Concurso[],
  matriz: Map<number, Map<number, number>>,
  atrasos: Map<number, number>,
  qtd: number = 15
): number[] {
  if (!resultados.length) {
    const r = Array.from({ length: 25 }, (_, i) => i + 1);
    shuffleArray(r);
    return r.slice(0, qtd).sort((a, b) => a - b);
  }
  const ultimo = resultados[0].dezenas.map(d => parseInt(d));
  const scores = new Map<number, number>();
  for (let n = 1; n <= 25; n++) scores.set(n, 0);
  for (const u of ultimo) {
    const row = matriz.get(u);
    if (!row) continue;
    for (const [target, freq] of row.entries()) {
      scores.set(target, (scores.get(target) || 0) + freq);
    }
  }
  // bonus pequeno para atrasadas
  for (const [n, atr] of atrasos.entries()) {
    scores.set(n, (scores.get(n) || 0) + Math.min(atr * 0.4, 5));
  }
  const ranked = Array.from(scores.entries()).sort((a, b) => b[1] - a[1]).map(([n]) => n);
  const jogo = new Set<number>();
  // injeta 2-3 surpresas com weighted random para evitar determinismo total
  const top = ranked.slice(0, qtd + 5);
  shuffleArray(top);
  for (const n of top.slice(0, qtd)) jogo.add(n);
  let arr = Array.from(jogo).sort((a, b) => a - b);
  while (arr.length < qtd) {
    const faltam = Array.from({ length: 25 }, (_, i) => i + 1).filter(n => !arr.includes(n));
    arr.push(faltam[Math.floor(Math.random() * faltam.length)]);
  }
  return arr.slice(0, qtd).sort((a, b) => a - b);
}

// Estratégia "Fechamento de Ciclo" — joga PRO. Usa dezenas atrasadas + faltantes
// do ciclo + repetição moderada do último concurso. Estratégia de jogadores
// experientes que apostam que dezenas "devedoras" tendem a sair em sequência.
export function gerarCandidatoFechamento(
  resultados: Concurso[],
  atrasos: Map<number, number>,
  qtd: number = 15
): number[] {
  if (!resultados.length) {
    const r = Array.from({ length: 25 }, (_, i) => i + 1);
    shuffleArray(r);
    return r.slice(0, qtd).sort((a, b) => a - b);
  }
  const ultimo = resultados[0].dezenas.map(d => parseInt(d));
  const jogo = new Set<number>();

  // 6-7 atrasadas (devedoras) — núcleo da estratégia
  const atrasadas = Array.from(atrasos.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([n]) => n);
  for (let i = 0; i < 7 && jogo.size < qtd; i++) jogo.add(atrasadas[i]);

  // 7-8 do último concurso (modal repetição)
  const ultShuf = [...ultimo];
  shuffleArray(ultShuf);
  for (const n of ultShuf) {
    if (jogo.size >= qtd - 1) break;
    jogo.add(n);
  }

  // completa com top frequência
  const freq = new Map<number, number>();
  for (let i = 1; i <= 25; i++) freq.set(i, 0);
  for (const c of resultados.slice(0, 30))
    for (const d of c.dezenas) {
      const n = parseInt(d);
      freq.set(n, (freq.get(n) || 0) + 1);
    }
  const topF = Array.from(freq.entries()).sort((a, b) => b[1] - a[1]).map(([n]) => n);
  for (const n of topF) {
    if (jogo.size >= qtd) break;
    jogo.add(n);
  }
  return Array.from(jogo).sort((a, b) => a - b).slice(0, qtd);
}

// Estratégia Trios Fortes: monta jogo em torno dos trios de dezenas que mais
// co-ocorrem historicamente. Estratégia clássica de bolões profissionais.
export function gerarCandidatoTrios(
  trios: number[][],
  resultados: Concurso[],
  qtd: number = 15
): number[] {
  if (trios.length === 0 || resultados.length === 0) {
    const r = Array.from({ length: 25 }, (_, i) => i + 1);
    shuffleArray(r);
    return r.slice(0, qtd).sort((a, b) => a - b);
  }
  const jogo = new Set<number>();
  const triosShuf = [...trios];
  shuffleArray(triosShuf);
  // pega 3-4 trios fortes (cobre ~9-12 dezenas)
  for (const t of triosShuf) {
    if (jogo.size >= 12) break;
    for (const n of t) jogo.add(n);
  }
  // completa com último concurso + freq
  const ultimo = resultados[0].dezenas.map(d => parseInt(d));
  shuffleArray(ultimo);
  for (const n of ultimo) {
    if (jogo.size >= qtd) break;
    jogo.add(n);
  }
  const todas = Array.from({ length: 25 }, (_, i) => i + 1);
  shuffleArray(todas);
  for (const n of todas) {
    if (jogo.size >= qtd) break;
    jogo.add(n);
  }
  return Array.from(jogo).sort((a, b) => a - b).slice(0, qtd);
}

// Chronological strategy calibration, untouched holdout, then current-data refit.
export function gerarMelhorJogoComBacktest(
  _temperatura: TemperaturaAnalise,
  resultados: Concurso[],
  _atrasos: Map<number, number>,
  filtros: FiltrosGeracao,
  opcoes?: {
    correlacoes?: Map<string, number>;
    repeticaoStats?: { mediaRepeticoes: number; modaRepeticoes: number; dezenasMaisRepetidas: number[] };
    ultimoConcursoDezenas?: number[];
    qtd?: number;
    iteracoes?: number;
    janelaBacktest?: number;
    jogosExistentes?: number[][];
  }
): {
  jogo: number[];
  backtest: StrategyMetrics;
  estrategia: string;
  estatisticasEstrategias: { nome: string; mediaScore: number; melhorAcerto: number; amostra: number }[];
} {
  const qtd = opcoes?.qtd ?? 15;
  if (!Number.isInteger(qtd) || qtd < 15 || qtd > 20) throw new Error('Selecione entre 15 e 20 dezenas.');
  const valid = (game: number[]) => game.length === qtd && validarJogo(game, filtros)
    && (!filtros.evitarRepeticao || !(opcoes?.jogosExistentes ?? []).some(existing => existing.filter(n => game.includes(n)).length >= 13));
  return runChronologicalEngine(resultados, qtd, opcoes?.iteracoes ?? 500, opcoes?.janelaBacktest ?? 20, valid, training => {
    // Every structure uses only contests older than its prediction origin.
    // Never fall back to held-out results for short histories (look-ahead bias).
    const temperature = analisarTemperatura(training, 15);
    const delays = calcularAtrasos(training);
    const pairs = calcularCorrelacaoPares(training, 50);
    const repetition = calcularRepeticaoStats(training, 30);
    const last = training[0]?.dezenas.map(Number);
    const markov = calcularMatrizMarkov(training, 100);
    const trios = calcularTriosFortes(training, 50);
    return index => {
      switch (index) {
        case 0: return gerarCandidatoNucleo(training, delays, qtd);
        case 1: return gerarJogoInteligente(temperature, filtros, qtd, [], {
          correlacoes: pairs, repeticaoStats: repetition, ultimoConcursoDezenas: last, atrasos: delays,
        });
        case 2: return gerarCandidatoMarkov(training, markov, delays, qtd);
        case 3: return gerarCandidatoFechamento(training, delays, qtd);
        default: return gerarCandidatoTrios(trios, training, qtd);
      }
    };
  });
}

// Calculate how many numbers match between two games
export function calcularAcertos(jogo: number[], resultado: number[]): number {
  return jogo.filter(n => resultado.includes(n)).length;
}

// Format currency in BRL
export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

// Format date in Brazilian format
export function formatDate(dateStr: string): string {
  try {
    const [day, month, year] = dateStr.split('/');
    return `${day}/${month}/${year}`;
  } catch {
    return dateStr;
  }
}

// Shuffle array (Fisher-Yates)
export function shuffleArray<T>(array: T[]): T[] {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

// Calculate confidence score for a game
export function calcularScoreConfianca(
  dezenas: number[],
  filtros: FiltrosGeracao,
  temperatura?: TemperaturaAnalise | null,
  correlacoes?: Map<string, number>,
  repeticaoStats?: { mediaRepeticoes: number; modaRepeticoes: number; dezenasMaisRepetidas: number[] },
  ultimoConcursoDezenas?: number[]
): { total: number; filtros: number; temperatura: number; correlacao: number; repeticao: number; equilibrio: number; label: 'Excelente' | 'Bom' | 'Regular' | 'Fraco'; cor: 'accent' | 'primary' | 'warning' | 'destructive' } {
  const params = calcularParametros(dezenas);
  let scoreFiltros = 0;
  let scoreTemp = 0;
  let scoreCorrel = 0;
  let scoreRep = 0;
  let scoreEquil = 0;

  // 1. FILTROS (25 pts) - how well params fit within filter ranges
  const checkRange = (val: number, min: number, max: number) => {
    if (val >= min && val <= max) {
      const mid = (min + max) / 2;
      const range = (max - min) / 2;
      return range > 0 ? 1 - Math.abs(val - mid) / range * 0.3 : 1;
    }
    return 0;
  };
  scoreFiltros += checkRange(params.pares, filtros.paresMin, filtros.paresMax) * 6.25;
  scoreFiltros += checkRange(params.soma, filtros.somaMin, filtros.somaMax) * 6.25;
  scoreFiltros += checkRange(params.moldura, filtros.molduraMin, filtros.molduraMax) * 6.25;
  scoreFiltros += checkRange(params.primos, filtros.primosMin, filtros.primosMax) * 6.25;

  // 2. TEMPERATURA (25 pts) - balance of hot/warm/cold
  if (temperatura) {
    const quentes = dezenas.filter(d => temperatura.quentes.includes(d)).length;
    const mornas = dezenas.filter(d => temperatura.mornas.includes(d)).length;
    const frias = dezenas.filter(d => temperatura.frias.includes(d)).length;
    // Ideal: ~40% hot, ~35% warm, ~25% cold for 15 numbers
    const idealQ = dezenas.length * 0.4, idealM = dezenas.length * 0.35, idealF = dezenas.length * 0.25;
    const devQ = Math.abs(quentes - idealQ) / idealQ;
    const devM = Math.abs(mornas - idealM) / idealM;
    const devF = Math.abs(frias - idealF) / idealF;
    scoreTemp = Math.max(0, 25 * (1 - (devQ + devM + devF) / 3));
  }

  // 3. CORRELAÇÃO (25 pts) - avg correlation score of pairs in the game
  if (correlacoes && correlacoes.size > 0) {
    let maxFreq = 1;
    for (const f of correlacoes.values()) if (f > maxFreq) maxFreq = f;
    let totalCorr = 0, count = 0;
    for (let i = 0; i < dezenas.length; i++) {
      for (let j = i + 1; j < dezenas.length; j++) {
        const key = Math.min(dezenas[i], dezenas[j]) + '-' + Math.max(dezenas[i], dezenas[j]);
        totalCorr += (correlacoes.get(key) || 0) / maxFreq;
        count++;
      }
    }
    scoreCorrel = count > 0 ? (totalCorr / count) * 25 : 0;
  }

  // 4. REPETIÇÃO (15 pts) - alignment with historical repetition patterns
  if (repeticaoStats && ultimoConcursoDezenas) {
    const repetidas = dezenas.filter(d => ultimoConcursoDezenas.includes(d)).length;
    const diff = Math.abs(repetidas - repeticaoStats.modaRepeticoes);
    scoreRep = Math.max(0, 15 * (1 - diff / 5));
  }

  // 5. EQUILÍBRIO (10 pts) - fibonacci, multiplos3 balance
  const fibCount = dezenas.filter(d => NUMEROS_FIBONACCI.includes(d)).length;
  const m3Count = dezenas.filter(d => MULTIPLOS_3.includes(d)).length;
  const idealFib = dezenas.length * (7 / 25); // ~4.2 for 15
  const idealM3 = dezenas.length * (8 / 25); // ~4.8 for 15
  scoreEquil = Math.max(0, 10 * (1 - (Math.abs(fibCount - idealFib) / idealFib + Math.abs(m3Count - idealM3) / idealM3) / 2));

  const total = Math.round(scoreFiltros + scoreTemp + scoreCorrel + scoreRep + scoreEquil);

  let label: 'Excelente' | 'Bom' | 'Regular' | 'Fraco';
  let cor: 'accent' | 'primary' | 'warning' | 'destructive';
  if (total >= 75) { label = 'Excelente'; cor = 'accent'; }
  else if (total >= 55) { label = 'Bom'; cor = 'primary'; }
  else if (total >= 35) { label = 'Regular'; cor = 'warning'; }
  else { label = 'Fraco'; cor = 'destructive'; }

  return {
    total,
    filtros: Math.round(scoreFiltros),
    temperatura: Math.round(scoreTemp),
    correlacao: Math.round(scoreCorrel),
    repeticao: Math.round(scoreRep),
    equilibrio: Math.round(scoreEquil),
    label,
    cor,
  };
}

// Generate unique ID
export function generateId(): string {
  return Math.random().toString(36).substring(2, 9);
}

// Get status badge class based on parameter
export function getStatusClass(
  value: number,
  min: number,
  max: number,
  optimal?: { min: number; max: number }
): 'normal' | 'warning' | 'out-of-range' {
  if (optimal) {
    if (value >= optimal.min && value <= optimal.max) return 'normal';
    if (value >= min && value <= max) return 'warning';
  }
  if (value >= min && value <= max) return 'normal';
  return 'out-of-range';
}


/**
 * Texto exibido para o nível do índice. O índice mede o quanto o jogo segue os
 * filtros estatísticos escolhidos; NÃO indica chance de ganhar (o sorteio é aleatório).
 */
export function rotuloAderencia(label: string | undefined | null): string {
  switch (label) {
    case 'Excelente': return 'Muito alinhado';
    case 'Bom': return 'Alinhado';
    case 'Regular': return 'Parcialmente alinhado';
    case 'Fraco': return 'Pouco alinhado';
    default: return label ?? '-';
  }
}
