import { useState, useEffect, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Concurso, CicloInfo, TemperaturaAnalise } from '@/types/lotofacil';
import { calcularCiclo, analisarTemperatura, calcularAtrasos } from '@/lib/lotofacil-utils';

const API_PRIMARY = 'https://loteriascaixa-api.herokuapp.com/api/lotofacil';
const API_CAIXA = 'https://servicebus2.caixa.gov.br/portaldeloterias/api/lotofacil';

interface CaixaApiResponse {
  numero: number;
  dataApuracao: string;
  listaDezenas: string[];
  dezenasSorteadasOrdemSorteio: string[];
  acumulado: boolean;
  numeroConcursoProximo: number;
  dataProximoConcurso: string;
  valorEstimadoProximoConcurso: number;
  valorAcumuladoProximoConcurso: number;
  valorArrecadado: number;
  localSorteio: string;
  nomeMunicipioUFSorteio: string;
  listaRateioPremio: {
    descricaoFaixa: string;
    faixa: number;
    numeroDeGanhadores: number;
    valorPremio: number;
  }[];
  listaMunicipioUFGanhadores: {
    ganhadores: number;
    municipio: string;
    uf: string;
  }[];
}

function mapCaixaToConcurso(c: CaixaApiResponse): Concurso {
  return {
    concurso: c.numero,
    data: c.dataApuracao,
    dezenas: c.listaDezenas,
    acumulou: c.acumulado,
    acumuladaProxConcurso: c.valorAcumuladoProximoConcurso,
    dataProxConcurso: c.dataProximoConcurso,
    proximoConcurso: c.numeroConcursoProximo,
    dataProximoConcurso: c.dataProximoConcurso,
    valorEstimadoProximoConcurso: c.valorEstimadoProximoConcurso,
    premiacoes: (c.listaRateioPremio || []).map(p => ({
      descricao: p.descricaoFaixa,
      faixa: p.faixa,
      ganhadores: p.numeroDeGanhadores,
      valorPremio: p.valorPremio,
    })),
    localGanhadores: (c.listaMunicipioUFGanhadores || []).map(g => ({
      ganhadores: g.ganhadores,
      municipio: g.municipio,
      uf: g.uf,
    })),
  };
}

async function fetchFromPrimary(): Promise<Concurso[]> {
  const response = await fetch(API_PRIMARY);
  if (!response.ok) throw new Error('Primary API failed');
  const data = await response.json();
  return data.sort((a: Concurso, b: Concurso) => b.concurso - a.concurso);
}

async function fetchFromCaixa(): Promise<Concurso[]> {
  const response = await fetch(API_CAIXA, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
  });
  if (!response.ok) throw new Error('Caixa API failed');
  const data: CaixaApiResponse = await response.json();
  return [mapCaixaToConcurso(data)];
}

function isDataStale(resultados: Concurso[]): boolean {
  if (!resultados || resultados.length === 0) return true;
  const ultimo = resultados[0];
  if (!ultimo.dataProximoConcurso) return false;
  const parts = ultimo.dataProximoConcurso.split('/');
  if (parts.length !== 3) return false;
  const [day, month, year] = parts;
  const dataSorteio = new Date(parseInt(year), parseInt(month) - 1, parseInt(day), 21, 0, 0);
  const diffHoras = (Date.now() - dataSorteio.getTime()) / (1000 * 60 * 60);
  return diffHoras > 3;
}

async function fetchResultados(): Promise<Concurso[]> {
  let primaryData: Concurso[] | null = null;
  let primaryError: Error | null = null;

  // Try primary first
  try {
    primaryData = await fetchFromPrimary();
  } catch (err) {
    primaryError = err as Error;
  }

  // If primary succeeded and is fresh, use it
  if (primaryData && !isDataStale(primaryData)) {
    return primaryData;
  }

  // Primary is stale or failed — try Caixa backup
  try {
    const caixaData = await fetchFromCaixa();
    
    if (primaryData && caixaData.length > 0) {
      const caixaConcurso = caixaData[0].concurso;
      const primaryConcurso = primaryData[0].concurso;
      
      if (caixaConcurso > primaryConcurso) {
        // Caixa has newer data — merge it at the front
        return [caixaData[0], ...primaryData];
      }
      // Same concurso — primary has more history
      return primaryData;
    }
    
    if (caixaData.length > 0) {
      return caixaData;
    }
  } catch {
    // Caixa also failed
  }

  // Return whatever we have
  if (primaryData) return primaryData;
  throw primaryError || new Error('Falha ao carregar resultados de todas as fontes');
}

export function useLotofacil() {
  const [ciclo, setCiclo] = useState<CicloInfo | null>(null);
  const [temperatura, setTemperatura] = useState<TemperaturaAnalise | null>(null);
  const [atrasos, setAtrasos] = useState<Map<number, number>>(new Map());

  const {
    data: resultados,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['lotofacil-resultados'],
    queryFn: fetchResultados,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchInterval: (query) => {
      const data = query.state.data;
      if (data && isDataStale(data)) {
        return 5 * 60 * 1000; // 5 min auto-refresh when stale
      }
      return false;
    },
  });

  useEffect(() => {
    if (resultados && resultados.length > 0) {
      const cicloInfo = calcularCiclo(resultados);
      setCiclo(cicloInfo);

      const tempAnalise = analisarTemperatura(resultados, 15);
      setTemperatura(tempAnalise);

      const atrasosMap = calcularAtrasos(resultados);
      setAtrasos(atrasosMap);
    }
  }, [resultados]);

  const ultimoConcurso = resultados?.[0] || null;

  const getNumeroStatus = useCallback(
    (numero: number): 'hot' | 'warm' | 'cold' | 'default' => {
      if (!temperatura) return 'default';
      if (temperatura.quentes.includes(numero)) return 'hot';
      if (temperatura.mornas.includes(numero)) return 'warm';
      if (temperatura.frias.includes(numero)) return 'cold';
      return 'default';
    },
    [temperatura]
  );

  const getNumeroAtraso = useCallback(
    (numero: number): number => {
      return atrasos.get(numero) || 0;
    },
    [atrasos]
  );

  return {
    resultados: resultados || [],
    ultimoConcurso,
    ciclo,
    temperatura,
    atrasos,
    isLoading,
    isError,
    error,
    refetch,
    getNumeroStatus,
    getNumeroAtraso,
  };
}
