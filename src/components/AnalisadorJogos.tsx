import { useState, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Hash, Lock, Unlock, Trash2, Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useLotofacil } from '@/hooks/useLotofacil';
import { calcularParametros, calcularAcertos, formatCurrency } from '@/lib/lotofacil-utils';
import {
  NUMEROS_PRIMOS,
  NUMEROS_MOLDURA,
  NUMEROS_FIBONACCI,
  MULTIPLOS_3,
} from '@/types/lotofacil';

type ModoSelecao = 'selecionar' | 'fixar' | 'excluir';

interface ParametroInfo {
  nome: string;
  valor: number;
  status: 'padrao' | 'atencao' | 'fora';
  visivel: boolean;
}

const FAIXAS_PADRAO: Record<string, [number, number]> = {
  impares: [5, 10],
  pares: [5, 10],
  repetidas: [7, 13],
  moldura: [6, 12],
  primos: [3, 7],
  multiplos3: [2, 6],
  fibonaccis: [2, 6],
  soma: [170, 220],
};

export function AnalisadorJogos() {
  const { resultados, ultimoConcurso } = useLotofacil();

  const [selecionadas, setSelecionadas] = useState<number[]>([]);
  const [fixas, setFixas] = useState<number[]>([]);
  const [excluidas, setExcluidas] = useState<number[]>([]);
  const [modo, setModo] = useState<ModoSelecao>('selecionar');

  const [visibilidade, setVisibilidade] = useState<Record<string, boolean>>({
    impares: true,
    pares: true,
    repetidas: true,
    moldura: true,
    primos: true,
    multiplos3: true,
    fibonaccis: true,
    soma: true,
  });

  const [concursoInicial, setConcursoInicial] = useState(1);
  const [concursoFinal, setConcursoFinal] = useState(
    ultimoConcurso?.concurso || 3609
  );

  // Update concursoFinal when data loads
  useMemo(() => {
    if (ultimoConcurso) setConcursoFinal(ultimoConcurso.concurso);
  }, [ultimoConcurso]);

  const handleNumberClick = useCallback(
    (num: number) => {
      if (modo === 'selecionar') {
        setSelecionadas((prev) =>
          prev.includes(num) ? prev.filter((n) => n !== num) : [...prev, num]
        );
        setFixas((prev) => prev.filter((n) => n !== num));
        setExcluidas((prev) => prev.filter((n) => n !== num));
      } else if (modo === 'fixar') {
        if (fixas.includes(num)) {
          setFixas((prev) => prev.filter((n) => n !== num));
        } else {
          setFixas((prev) => [...prev, num]);
          setSelecionadas((prev) => (prev.includes(num) ? prev : [...prev, num]));
          setExcluidas((prev) => prev.filter((n) => n !== num));
        }
      } else if (modo === 'excluir') {
        if (excluidas.includes(num)) {
          setExcluidas((prev) => prev.filter((n) => n !== num));
        } else {
          setExcluidas((prev) => [...prev, num]);
          setSelecionadas((prev) => prev.filter((n) => n !== num));
          setFixas((prev) => prev.filter((n) => n !== num));
        }
      }
    },
    [modo, fixas, excluidas]
  );

  const getNumberState = (num: number) => {
    if (excluidas.includes(num)) return 'excluida';
    if (fixas.includes(num)) return 'fixa';
    if (selecionadas.includes(num)) return 'selecionada';
    return 'default';
  };

  // Calculate parameters in real-time
  const parametros = useMemo((): ParametroInfo[] => {
    if (selecionadas.length === 0) return [];

    const params = calcularParametros(selecionadas);

    // Calculate repetidas against last contest
    let repetidas = 0;
    if (ultimoConcurso) {
      const dezUltimo = ultimoConcurso.dezenas.map((d) => parseInt(d));
      repetidas = selecionadas.filter((n) => dezUltimo.includes(n)).length;
    }

    const getStatus = (val: number, key: string): 'padrao' | 'atencao' | 'fora' => {
      const faixa = FAIXAS_PADRAO[key];
      if (!faixa) return 'padrao';
      if (val >= faixa[0] && val <= faixa[1]) return 'padrao';
      const margem = Math.ceil((faixa[1] - faixa[0]) * 0.3);
      if (val >= faixa[0] - margem && val <= faixa[1] + margem) return 'atencao';
      return 'fora';
    };

    return [
      { nome: 'Ímpares', valor: params.impares, status: getStatus(params.impares, 'impares'), visivel: visibilidade.impares },
      { nome: 'Pares', valor: params.pares, status: getStatus(params.pares, 'pares'), visivel: visibilidade.pares },
      { nome: 'Repetidas', valor: repetidas, status: getStatus(repetidas, 'repetidas'), visivel: visibilidade.repetidas },
      { nome: 'Moldura', valor: params.moldura, status: getStatus(params.moldura, 'moldura'), visivel: visibilidade.moldura },
      { nome: 'Primos', valor: params.primos, status: getStatus(params.primos, 'primos'), visivel: visibilidade.primos },
      { nome: 'Múltiplos de 3', valor: params.multiplos3, status: getStatus(params.multiplos3, 'multiplos3'), visivel: visibilidade.multiplos3 },
      { nome: 'Fibonaccis', valor: params.fibonaccis, status: getStatus(params.fibonaccis, 'fibonaccis'), visivel: visibilidade.fibonaccis },
      { nome: 'Soma', valor: params.soma, status: getStatus(params.soma, 'soma'), visivel: visibilidade.soma },
    ];
  }, [selecionadas, ultimoConcurso, visibilidade]);

  // Game checker - simulate against historical contests
  const conferencia = useMemo(() => {
    if (selecionadas.length < 15 || !resultados.length) return null;

    const jogoArray = selecionadas.sort((a, b) => a - b).slice(0, 15);

    const sortedResults = [...resultados].sort((a, b) => a.concurso - b.concurso);
    const filtered = sortedResults.filter(
      (r) => r.concurso >= concursoInicial && r.concurso <= concursoFinal
    );

    const faixas: Record<number, { qtd: number; ultConc: number | null }> = {
      11: { qtd: 0, ultConc: null },
      12: { qtd: 0, ultConc: null },
      13: { qtd: 0, ultConc: null },
      14: { qtd: 0, ultConc: null },
      15: { qtd: 0, ultConc: null },
    };

    let total = 0;
    for (const r of filtered) {
      const dezenas = r.dezenas.map((d) => parseInt(d));
      const acertos = calcularAcertos(jogoArray, dezenas);
      if (acertos >= 11) {
        faixas[acertos].qtd++;
        faixas[acertos].ultConc = r.concurso;
        total++;
      }
    }

    return { faixas, total };
  }, [selecionadas, resultados, concursoInicial, concursoFinal]);

  const toggleVisibilidade = (key: string) => {
    setVisibilidade((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const paramKeys = ['impares', 'pares', 'repetidas', 'moldura', 'primos', 'multiplos3', 'fibonaccis', 'soma'];

  return (
    <div className="space-y-4">
      {/* Title */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
          <Search className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h2 className="text-lg md:text-xl font-bold text-foreground">Analisador de Jogos</h2>
          <p className="text-xs text-muted-foreground">Selecione dezenas e veja parâmetros e conferência em tempo real</p>
        </div>
      </div>

      {/* 3-panel layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Panel 1: Number Selector */}
        <div className="bg-card rounded-xl border border-border p-3 md:p-4">
          {/* Mode tabs */}
          <div className="flex gap-1 mb-3">
            {([
              { id: 'selecionar' as ModoSelecao, label: 'Selecionar' },
              { id: 'fixar' as ModoSelecao, label: 'Fixar' },
              { id: 'excluir' as ModoSelecao, label: 'Excluir' },
            ]).map((m) => (
              <Button
                key={m.id}
                variant={modo === m.id ? 'default' : 'outline'}
                size="sm"
                onClick={() => setModo(m.id)}
                className="flex-1 text-xs h-8"
              >
                {m.label}
              </Button>
            ))}
          </div>

          {/* Number grid */}
          <div className="grid grid-cols-5 gap-1.5 mb-3">
            {Array.from({ length: 25 }, (_, i) => i + 1).map((num) => {
              const state = getNumberState(num);
              return (
                <motion.button
                  key={num}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => handleNumberClick(num)}
                  className={cn(
                    'aspect-square rounded-lg flex items-center justify-center font-mono font-bold text-sm border-2 transition-all',
                    state === 'selecionada' && 'bg-primary text-primary-foreground border-primary shadow-lg',
                    state === 'fixa' && 'bg-accent text-accent-foreground border-accent shadow-lg',
                    state === 'excluida' && 'bg-destructive/20 text-destructive border-destructive/50 line-through opacity-60',
                    state === 'default' && 'bg-muted/30 text-foreground border-border hover:border-muted-foreground'
                  )}
                >
                  {String(num).padStart(2, '0')}
                </motion.button>
              );
            })}
          </div>

          {/* Counters */}
          <div className="grid grid-cols-3 gap-2">
            <div className="bg-muted/30 rounded-lg p-2 text-center">
              <div className="text-[10px] text-muted-foreground">Dezenas</div>
              <div className="text-lg font-bold font-mono text-primary">{selecionadas.length}</div>
              <button onClick={() => setSelecionadas([])} className="text-muted-foreground hover:text-destructive">
                <Trash2 className="w-3.5 h-3.5 mx-auto" />
              </button>
            </div>
            <div className="bg-muted/30 rounded-lg p-2 text-center">
              <div className="text-[10px] text-muted-foreground">Fixas</div>
              <div className="text-lg font-bold font-mono text-accent">{fixas.length}</div>
              <button onClick={() => setFixas([])} className="text-muted-foreground hover:text-destructive">
                <Trash2 className="w-3.5 h-3.5 mx-auto" />
              </button>
            </div>
            <div className="bg-muted/30 rounded-lg p-2 text-center">
              <div className="text-[10px] text-muted-foreground">Excluídas</div>
              <div className="text-lg font-bold font-mono text-destructive">{excluidas.length}</div>
              <button onClick={() => setExcluidas([])} className="text-muted-foreground hover:text-destructive">
                <Trash2 className="w-3.5 h-3.5 mx-auto" />
              </button>
            </div>
          </div>
        </div>

        {/* Panel 2: Game Parameters */}
        <div className="bg-card rounded-xl border border-border p-3 md:p-4">
          <h3 className="text-sm font-semibold text-muted-foreground mb-3">Parâmetros do Jogo</h3>

          {selecionadas.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-8">
              Selecione dezenas para ver os parâmetros
            </p>
          ) : (
            <div className="space-y-0">
              {/* Table header */}
              <div className="grid grid-cols-3 gap-2 text-[10px] font-semibold text-muted-foreground uppercase pb-1 border-b border-border mb-1 px-1">
                <span>Parâmetro</span>
                <span className="text-center">Qtd</span>
                <span className="text-center">Status</span>
              </div>

              {parametros.map((p, i) => (
                <div
                  key={p.nome}
                  className="grid grid-cols-3 gap-2 items-center py-1.5 px-1 border-b border-border/30 last:border-0"
                >
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => toggleVisibilidade(paramKeys[i])}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      {p.visivel ? (
                        <Unlock className="w-3 h-3" />
                      ) : (
                        <Lock className="w-3 h-3" />
                      )}
                    </button>
                    <span className="text-xs text-foreground">{p.nome}</span>
                  </div>
                  <span className={cn(
                    'text-center text-sm font-bold font-mono',
                    p.visivel ? 'text-foreground' : 'text-muted-foreground/50'
                  )}>
                    {p.visivel ? p.valor : '•'}
                  </span>
                  <div className="flex justify-center">
                    {p.visivel ? (
                      <span
                        className={cn(
                          'text-[10px] font-semibold px-2 py-0.5 rounded-full',
                          p.status === 'padrao' && 'bg-accent/20 text-accent',
                          p.status === 'atencao' && 'bg-warning/20 text-warning',
                          p.status === 'fora' && 'bg-destructive/20 text-destructive'
                        )}
                      >
                        {p.status === 'padrao' ? 'Padrão' : p.status === 'atencao' ? 'Atenção' : 'Fora'}
                      </span>
                    ) : (
                      <span className="text-[10px] text-muted-foreground">Oculto</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Panel 3: Game Checker */}
        <div className="bg-card rounded-xl border border-border p-3 md:p-4">
          <h3 className="text-sm font-semibold text-muted-foreground mb-3">Conferidor de Jogo</h3>

          {/* Contest range inputs */}
          <div className="grid grid-cols-2 gap-2 mb-3">
            <div>
              <label className="text-[10px] text-muted-foreground">Concurso Inicial</label>
              <Input
                type="number"
                value={concursoInicial}
                onChange={(e) => setConcursoInicial(Number(e.target.value))}
                className="h-8 text-xs font-mono"
                min={1}
              />
            </div>
            <div>
              <label className="text-[10px] text-muted-foreground">Concurso Final</label>
              <Input
                type="number"
                value={concursoFinal}
                onChange={(e) => setConcursoFinal(Number(e.target.value))}
                className="h-8 text-xs font-mono"
                min={1}
              />
            </div>
          </div>

          {selecionadas.length < 15 ? (
            <p className="text-xs text-muted-foreground text-center py-6">
              Selecione 15 dezenas para conferir
            </p>
          ) : conferencia ? (
            <div>
              {/* Table header */}
              <div className="grid grid-cols-3 gap-2 text-[10px] font-semibold text-muted-foreground uppercase pb-1 border-b border-border mb-1 px-1">
                <span>Faixa</span>
                <span className="text-center">Qtd.</span>
                <span className="text-center">Últ. conc.</span>
              </div>

              {[11, 12, 13, 14, 15].map((faixa) => (
                <div
                  key={faixa}
                  className="grid grid-cols-3 gap-2 items-center py-1.5 px-1 border-b border-border/30 last:border-0"
                >
                  <span className="text-xs text-foreground font-medium">
                    {faixa} pontos
                  </span>
                  <span className="text-center text-sm font-bold font-mono text-foreground">
                    {conferencia.faixas[faixa].qtd}
                  </span>
                  <span className="text-center text-xs font-mono text-muted-foreground">
                    {conferencia.faixas[faixa].ultConc || '-'}
                  </span>
                </div>
              ))}

              <div className="mt-2 pt-2 border-t border-border flex justify-between items-center px-1">
                <span className="text-xs font-semibold text-muted-foreground">Total</span>
                <span className="text-sm font-bold font-mono text-accent">{conferencia.total}</span>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
