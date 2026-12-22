import type { ScoreConfianca, Concurso } from '@/types/lotofacil';
import { generateId, calcularAcertos } from '@/lib/lotofacil-utils';

const STORAGE_KEY = 'lotofacil-recomendacoes-historico';
const MAX_ITEMS = 100;

export interface RecomendacaoHistorico {
  id: string;
  dezenas: number[];
  score: ScoreConfianca;
  visaoHumanaScore?: number;
  concursoAlvo: number; // próximo concurso quando foi gerada
  timestamp: string; // ISO
  conferida?: {
    acertos: number;
    dezenasResultado: number[];
    dataConferencia: string;
  };
}

export function carregarRecomendacoes(): RecomendacaoHistorico[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as RecomendacaoHistorico[];
  } catch {
    return [];
  }
}

function salvarLista(lista: RecomendacaoHistorico[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(lista.slice(0, MAX_ITEMS)));
}

export function adicionarRecomendacao(rec: Omit<RecomendacaoHistorico, 'id' | 'timestamp'>): RecomendacaoHistorico {
  const lista = carregarRecomendacoes();
  // Evita duplicar: se já houver recomendação nas últimas 2h para o mesmo concursoAlvo com mesmas dezenas, não duplica
  const agora = Date.now();
  const dup = lista.find(r =>
    r.concursoAlvo === rec.concursoAlvo &&
    r.dezenas.length === rec.dezenas.length &&
    r.dezenas.every(d => rec.dezenas.includes(d)) &&
    agora - new Date(r.timestamp).getTime() < 2 * 60 * 60 * 1000
  );
  if (dup) return dup;

  const nova: RecomendacaoHistorico = {
    ...rec,
    id: generateId(),
    timestamp: new Date().toISOString(),
  };
  salvarLista([nova, ...lista]);
  return nova;
}

export function removerRecomendacao(id: string) {
  const lista = carregarRecomendacoes().filter(r => r.id !== id);
  salvarLista(lista);
}

export function limparHistorico() {
  localStorage.removeItem(STORAGE_KEY);
}

/**
 * Confere recomendações pendentes contra os resultados disponíveis.
 * Retorna a lista atualizada e quantas foram conferidas agora.
 */
export function conferirRecomendacoesPendentes(resultados: Concurso[]): {
  lista: RecomendacaoHistorico[];
  novasConferencias: number;
} {
  const lista = carregarRecomendacoes();
  let novas = 0;
  const mapaResultados = new Map<number, number[]>();
  for (const r of resultados) {
    mapaResultados.set(r.concurso, r.dezenas.map(d => parseInt(d)));
  }
  const atualizada = lista.map(rec => {
    if (rec.conferida) return rec;
    const dezenasResultado = mapaResultados.get(rec.concursoAlvo);
    if (!dezenasResultado) return rec;
    const acertos = calcularAcertos(rec.dezenas, dezenasResultado);
    novas++;
    return {
      ...rec,
      conferida: {
        acertos,
        dezenasResultado,
        dataConferencia: new Date().toISOString(),
      },
    };
  });
  if (novas > 0) salvarLista(atualizada);
  return { lista: atualizada, novasConferencias: novas };
}
