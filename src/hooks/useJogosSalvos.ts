import { useCallback, useState } from 'react';
import type { JogoGerado } from '@/types/lotofacil';

const STORAGE_KEY = 'lotofacil-jogos-salvos';

function readLocal(): JogoGerado[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return parsed.map((j: any) => ({ ...j, timestamp: new Date(j.timestamp) }));
  } catch {
    return [];
  }
}

function writeLocal(jogos: JogoGerado[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(jogos));
  } catch {}
}

/**
 * Hook de persistência de jogos salvos.
 * Os jogos ficam apenas no aparelho do usuário (localStorage); não há conta,
 * login nem banco de dados na nuvem.
 * Mantém a mesma interface de useState<JogoGerado[]>.
 */
export function useJogosSalvos(): [
  JogoGerado[],
  (updater: JogoGerado[] | ((prev: JogoGerado[]) => JogoGerado[])) => void,
  { isAuthenticated: boolean; isLoading: boolean }
] {
  const [jogos, setJogosState] = useState<JogoGerado[]>(() => readLocal());

  const setJogos = useCallback(
    (updater: JogoGerado[] | ((prev: JogoGerado[]) => JogoGerado[])) => {
      setJogosState(prev => {
        const next = typeof updater === 'function' ? (updater as any)(prev) : updater;
        writeLocal(next);
        return next;
      });
    },
    []
  );

  return [jogos, setJogos, { isAuthenticated: false, isLoading: false }];
}
