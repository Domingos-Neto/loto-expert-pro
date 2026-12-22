import { Concurso } from '@/types/lotofacil';

export interface CorrelacaoPar {
  par: [number, number];
  frequencia: number;
}

export interface RepeticaoStats {
  mediaRepeticoes: number;
  modaRepeticoes: number;
  ultimasRepeticoes: number;
  dezenasMaisRepetidas: number[];
}

// Calculate pair correlation matrix from results
export function calcularCorrelacaoPares(resultados: Concurso[], janela: number = 50): Map<string, number> {
  const correlacoes = new Map<string, number>();
  const amostra = resultados.slice(0, janela);

  for (const resultado of amostra) {
    const dezenas = resultado.dezenas.map(d => parseInt(d)).sort((a, b) => a - b);
    for (let i = 0; i < dezenas.length; i++) {
      for (let j = i + 1; j < dezenas.length; j++) {
        const key = `${dezenas[i]}-${dezenas[j]}`;
        correlacoes.set(key, (correlacoes.get(key) || 0) + 1);
      }
    }
  }

  return correlacoes;
}

// Get top correlated pairs
export function getTopPares(correlacoes: Map<string, number>, top: number = 30): CorrelacaoPar[] {
  return Array.from(correlacoes.entries())
    .map(([key, freq]) => {
      const [a, b] = key.split('-').map(Number);
      return { par: [a, b] as [number, number], frequencia: freq };
    })
    .sort((a, b) => b.frequencia - a.frequencia)
    .slice(0, top);
}

// Calculate repetition stats between consecutive draws
export function calcularRepeticaoStats(resultados: Concurso[], janela: number = 30): RepeticaoStats {
  if (!resultados || resultados.length < 2) {
    return { mediaRepeticoes: 7, modaRepeticoes: 7, ultimasRepeticoes: 0, dezenasMaisRepetidas: [] };
  }

  const sorted = [...resultados].sort((a, b) => b.concurso - a.concurso);
  const amostra = sorted.slice(0, janela);
  const repeticoes: number[] = [];
  const contagemRepetidas = new Map<number, number>();

  for (let i = 0; i < amostra.length - 1; i++) {
    const atual = amostra[i].dezenas.map(d => parseInt(d));
    const anterior = amostra[i + 1].dezenas.map(d => parseInt(d));
    const repetidas = atual.filter(n => anterior.includes(n));
    repeticoes.push(repetidas.length);

    for (const n of repetidas) {
      contagemRepetidas.set(n, (contagemRepetidas.get(n) || 0) + 1);
    }
  }

  const media = repeticoes.reduce((a, b) => a + b, 0) / repeticoes.length;

  // Moda
  const freq = new Map<number, number>();
  for (const r of repeticoes) freq.set(r, (freq.get(r) || 0) + 1);
  const moda = Array.from(freq.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] || 7;

  // Dezenas que mais se repetem entre concursos
  const dezenasMaisRepetidas = Array.from(contagemRepetidas.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15)
    .map(([n]) => n);

  // Repetições do último concurso vs penúltimo
  const ultimoAtual = sorted[0]?.dezenas.map(d => parseInt(d)) || [];
  const ultimoAnterior = sorted[1]?.dezenas.map(d => parseInt(d)) || [];
  const ultimasRepeticoes = ultimoAtual.filter(n => ultimoAnterior.includes(n)).length;

  return { mediaRepeticoes: Math.round(media * 10) / 10, modaRepeticoes: moda, ultimasRepeticoes, dezenasMaisRepetidas };
}

// Score a number based on correlation with already selected numbers
export function scorePorCorrelacao(
  numero: number,
  selecionados: number[],
  correlacoes: Map<string, number>,
  maxFreq: number
): number {
  if (selecionados.length === 0) return 0;

  let score = 0;
  for (const sel of selecionados) {
    const key = Math.min(numero, sel) + '-' + Math.max(numero, sel);
    const freq = correlacoes.get(key) || 0;
    score += freq / maxFreq; // normalized 0-1
  }

  return score / selecionados.length;
}
