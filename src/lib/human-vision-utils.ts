// Human Vision Layer — Expert-level Lotofácil analysis
// Simulates the intuition of experienced players who evaluate games visually

import { QUADRANTES, GRID_LINHAS, GRID_COLUNAS } from '@/types/lotofacil';

// === QUADRANT ANALYSIS ===
export interface QuadranteAnalise {
  distribuicao: Record<string, number>; // Q1-Q5 counts
  equilibrado: boolean;
  score: number; // 0-100
}

export function analisarQuadrantes(dezenas: number[]): QuadranteAnalise {
  const distribuicao: Record<string, number> = {};
  for (const [q, nums] of Object.entries(QUADRANTES)) {
    distribuicao[q] = dezenas.filter(d => nums.includes(d)).length;
  }

  // Expert rule: all quadrants should have at least 1 number, ideal is proportional to quadrant size
  const vazios = Object.values(distribuicao).filter(v => v === 0).length;
  const totalQuadrantes = Object.keys(QUADRANTES).length;
  
  // Calculate deviation from ideal proportional distribution
  let desvioTotal = 0;
  for (const [q, nums] of Object.entries(QUADRANTES)) {
    const ideal = (dezenas.length * nums.length) / 25;
    desvioTotal += Math.abs(distribuicao[q] - ideal);
  }
  
  const maxDesvio = dezenas.length; // theoretical max deviation
  const score = Math.max(0, Math.round(100 * (1 - desvioTotal / maxDesvio) - vazios * 15));

  return {
    distribuicao,
    equilibrado: vazios === 0 && desvioTotal < dezenas.length * 0.4,
    score: Math.max(0, Math.min(100, score)),
  };
}

// === TERMINAL DIGIT ANALYSIS ===
export interface TerminalAnalise {
  distribuicao: Record<number, number>; // terminal 0-9 → count
  terminaisUsados: number;
  score: number;
}

export function analisarTerminais(dezenas: number[]): TerminalAnalise {
  const distribuicao: Record<number, number> = {};
  for (let i = 0; i <= 9; i++) distribuicao[i] = 0;

  for (const d of dezenas) {
    const terminal = d % 10;
    distribuicao[terminal]++;
  }

  const terminaisUsados = Object.values(distribuicao).filter(v => v > 0).length;
  
  // Expert rule: 15 dezenas should cover 7-9 terminals. Concentration in few terminals = bad
  const maxConcentracao = Math.max(...Object.values(distribuicao));
  
  // Score: reward diversity, penalize concentration
  let score = (terminaisUsados / 10) * 60;
  score += Math.max(0, 40 - (maxConcentracao - 2) * 15);
  
  return {
    distribuicao,
    terminaisUsados,
    score: Math.max(0, Math.min(100, Math.round(score))),
  };
}

// === GAP / LACUNA ANALYSIS ===
export interface LacunaAnalise {
  lacunas: number[]; // gaps between consecutive sorted numbers
  mediaLacuna: number;
  maxLacuna: number;
  score: number;
}

export function analisarLacunas(dezenas: number[]): LacunaAnalise {
  const sorted = [...dezenas].sort((a, b) => a - b);
  const lacunas: number[] = [];
  
  for (let i = 1; i < sorted.length; i++) {
    lacunas.push(sorted[i] - sorted[i - 1]);
  }

  const mediaLacuna = lacunas.length > 0 ? lacunas.reduce((a, b) => a + b, 0) / lacunas.length : 0;
  const maxLacuna = lacunas.length > 0 ? Math.max(...lacunas) : 0;
  
  // Expert rule: gaps should be varied (not all 1s = sequential, not huge gaps = clustered)
  // Ideal average gap for 15 of 25 is ~1.7, for 18 of 25 is ~1.4
  const idealMedia = (25 - dezenas.length) / (dezenas.length - 1);
  const desvioMedia = Math.abs(mediaLacuna - idealMedia);
  
  // Variance of gaps — too uniform is suspicious, too wild is bad
  const variance = lacunas.length > 0 
    ? lacunas.reduce((sum, g) => sum + Math.pow(g - mediaLacuna, 2), 0) / lacunas.length 
    : 0;
  
  let score = 100;
  score -= desvioMedia * 20;
  score -= maxLacuna > 5 ? (maxLacuna - 5) * 10 : 0;
  score -= variance > 3 ? (variance - 3) * 5 : 0;
  // Penalize all-consecutive (variance = 0, all gaps = 1)
  if (variance === 0 && mediaLacuna === 1) score -= 30;
  
  return {
    lacunas,
    mediaLacuna: Math.round(mediaLacuna * 100) / 100,
    maxLacuna,
    score: Math.max(0, Math.min(100, Math.round(score))),
  };
}

// === DIAGONAL ANALYSIS ===
// Main diagonals of the 5x5 grid
const DIAGONAL_PRINCIPAL = [1, 7, 13, 19, 25]; // top-left to bottom-right
const DIAGONAL_SECUNDARIA = [5, 9, 13, 17, 21]; // top-right to bottom-left
const DIAGONAL_SUP = [2, 8, 14, 20]; // parallel above main
const DIAGONAL_INF = [6, 12, 18, 24]; // parallel below main

export interface DiagonalAnalise {
  principal: number;
  secundaria: number;
  coberturaDiagonal: number; // % of diagonal cells covered
  score: number;
}

export function analisarDiagonais(dezenas: number[]): DiagonalAnalise {
  const principal = dezenas.filter(d => DIAGONAL_PRINCIPAL.includes(d)).length;
  const secundaria = dezenas.filter(d => DIAGONAL_SECUNDARIA.includes(d)).length;
  const supCount = dezenas.filter(d => DIAGONAL_SUP.includes(d)).length;
  const infCount = dezenas.filter(d => DIAGONAL_INF.includes(d)).length;
  
  const totalDiagonalCells = new Set([...DIAGONAL_PRINCIPAL, ...DIAGONAL_SECUNDARIA, ...DIAGONAL_SUP, ...DIAGONAL_INF]).size;
  const cobertas = new Set(
    dezenas.filter(d => 
      DIAGONAL_PRINCIPAL.includes(d) || DIAGONAL_SECUNDARIA.includes(d) || 
      DIAGONAL_SUP.includes(d) || DIAGONAL_INF.includes(d)
    )
  ).size;
  
  const coberturaDiagonal = Math.round((cobertas / totalDiagonalCells) * 100);
  
  // Expert: good games cover 50-70% of diagonal cells
  let score = 100;
  if (coberturaDiagonal < 30) score -= 30;
  if (coberturaDiagonal > 85) score -= 15;
  // Both diagonals should have presence
  if (principal === 0 || secundaria === 0) score -= 20;
  // Ideal: 2-4 on main, 2-3 on secondary
  if (principal >= 2 && principal <= 4) score += 0; else score -= 10;
  if (secundaria >= 2 && secundaria <= 3) score += 0; else score -= 5;
  
  return {
    principal,
    secundaria,
    coberturaDiagonal,
    score: Math.max(0, Math.min(100, score)),
  };
}

// === ROW/COLUMN DISTRIBUTION ===
export interface LinhasColunaAnalise {
  linhas: number[]; // count per row
  colunas: number[]; // count per column
  score: number;
}

export function analisarLinhasColunas(dezenas: number[]): LinhasColunaAnalise {
  const linhas = GRID_LINHAS.map(row => dezenas.filter(d => row.includes(d)).length);
  const colunas = GRID_COLUNAS.map(col => dezenas.filter(d => col.includes(d)).length);
  
  const idealPerRow = dezenas.length / 5;
  const desvioLinhas = linhas.reduce((sum, l) => sum + Math.abs(l - idealPerRow), 0);
  const desvioColunas = colunas.reduce((sum, c) => sum + Math.abs(c - idealPerRow), 0);
  
  let score = 100;
  score -= desvioLinhas * 5;
  score -= desvioColunas * 5;
  // Penalize empty rows/columns
  score -= linhas.filter(l => l === 0).length * 20;
  score -= colunas.filter(c => c === 0).length * 20;
  
  return {
    linhas,
    colunas,
    score: Math.max(0, Math.min(100, Math.round(score))),
  };
}

// === COMPOSITE HUMAN VISION SCORE ===
export interface VisaoHumanaCompleta {
  quadrantes: QuadranteAnalise;
  terminais: TerminalAnalise;
  lacunas: LacunaAnalise;
  diagonais: DiagonalAnalise;
  linhasColunas: LinhasColunaAnalise;
  scoreTotal: number; // 0-100 weighted average
  veredicto: 'Expert' | 'Bom' | 'Mediano' | 'Fraco';
  dicas: string[];
}

export function analisarVisaoHumana(dezenas: number[]): VisaoHumanaCompleta {
  const quadrantes = analisarQuadrantes(dezenas);
  const terminais = analisarTerminais(dezenas);
  const lacunas = analisarLacunas(dezenas);
  const diagonais = analisarDiagonais(dezenas);
  const linhasColunas = analisarLinhasColunas(dezenas);

  // Weighted composite: quadrants 25%, terminals 20%, gaps 20%, diagonals 15%, rows/cols 20%
  const scoreTotal = Math.round(
    quadrantes.score * 0.25 +
    terminais.score * 0.20 +
    lacunas.score * 0.20 +
    diagonais.score * 0.15 +
    linhasColunas.score * 0.20
  );

  let veredicto: VisaoHumanaCompleta['veredicto'];
  if (scoreTotal >= 80) veredicto = 'Expert';
  else if (scoreTotal >= 60) veredicto = 'Bom';
  else if (scoreTotal >= 40) veredicto = 'Mediano';
  else veredicto = 'Fraco';

  // Generate human-readable tips
  const dicas: string[] = [];
  
  if (quadrantes.score < 60) {
    const vazios = Object.entries(quadrantes.distribuicao).filter(([, v]) => v === 0).map(([k]) => k);
    if (vazios.length > 0) dicas.push(`Quadrante(s) vazio(s): ${vazios.join(', ')}`);
    else dicas.push('Desequilíbrio entre quadrantes');
  }
  
  if (terminais.terminaisUsados < 7) {
    dicas.push(`Apenas ${terminais.terminaisUsados} terminais — diversifique os finais`);
  }
  
  if (terminais.score < 50) {
    const maxTerminal = Object.entries(terminais.distribuicao)
      .sort(([, a], [, b]) => b - a)[0];
    dicas.push(`Terminal ${maxTerminal[0]} muito concentrado (${maxTerminal[1]}x)`);
  }
  
  if (lacunas.maxLacuna > 5) {
    dicas.push(`Lacuna grande de ${lacunas.maxLacuna} números — distribua melhor`);
  }
  
  if (diagonais.principal === 0 || diagonais.secundaria === 0) {
    dicas.push('Diagonal principal ou secundária sem cobertura');
  }
  
  const { linhas, colunas } = linhasColunas;
  if (linhas.some(l => l === 0)) dicas.push('Linha(s) sem nenhuma dezena');
  if (colunas.some(c => c === 0)) dicas.push('Coluna(s) sem nenhuma dezena');
  
  if (dicas.length === 0) dicas.push('Jogo com excelente distribuição visual!');

  return { quadrantes, terminais, lacunas, diagonais, linhasColunas, scoreTotal, veredicto, dicas };
}

// === VALIDATION FOR GENERATOR ===
// Returns true if game passes human vision minimum requirements
export function validarVisaoHumana(dezenas: number[]): boolean {
  const quadrantes = analisarQuadrantes(dezenas);
  const terminais = analisarTerminais(dezenas);
  const lacunas = analisarLacunas(dezenas);
  const diagonais = analisarDiagonais(dezenas);

  // Minimum requirements for "human-quality" game
  if (quadrantes.score < 30) return false;
  if (terminais.terminaisUsados < 6) return false;
  if (lacunas.maxLacuna > 7) return false;
  if (diagonais.principal === 0 && diagonais.secundaria === 0) return false;

  return true;
}
