import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Repeat, TrendingUp, Info, BarChart3 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useLotofacil } from '@/hooks/useLotofacil';
import { LotoBall } from '@/components/LotoBall';

interface RepeticaoInfo {
  concurso: number;
  data: string;
  dezenas: number[];
  repetidasAnterior: number[];
  novas: number[];
  qtdRepetidas: number;
}

export function PadroesRepeticao() {
  const { resultados, isLoading } = useLotofacil();
  const [janela, setJanela] = useState('50');

  const analise = useMemo(() => {
    if (!resultados || resultados.length < 2) return null;

    const qtd = Math.min(parseInt(janela), resultados.length);
    const amostra = resultados.slice(0, qtd);
    const repeticoes: RepeticaoInfo[] = [];

    for (let i = 0; i < amostra.length - 1; i++) {
      const atual = amostra[i].dezenas.map(d => parseInt(d));
      const anterior = amostra[i + 1].dezenas.map(d => parseInt(d));
      const repetidas = atual.filter(d => anterior.includes(d));
      const novas = atual.filter(d => !anterior.includes(d));

      repeticoes.push({
        concurso: amostra[i].concurso,
        data: amostra[i].data,
        dezenas: atual,
        repetidasAnterior: repetidas.sort((a, b) => a - b),
        novas: novas.sort((a, b) => a - b),
        qtdRepetidas: repetidas.length,
      });
    }

    // Distribution of repetitions
    const distribuicao = new Map<number, number>();
    for (let i = 0; i <= 15; i++) distribuicao.set(i, 0);
    repeticoes.forEach(r => {
      distribuicao.set(r.qtdRepetidas, (distribuicao.get(r.qtdRepetidas) || 0) + 1);
    });

    const media = repeticoes.reduce((sum, r) => sum + r.qtdRepetidas, 0) / repeticoes.length;
    const moda = Array.from(distribuicao.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] || 0;
    const maxRepeticoes = Math.max(...repeticoes.map(r => r.qtdRepetidas));
    const minRepeticoes = Math.min(...repeticoes.map(r => r.qtdRepetidas));

    // Current repetition (last draw vs second-to-last)
    const ultimaRepeticao = repeticoes[0] || null;

    return { repeticoes, distribuicao, media, moda, maxRepeticoes, minRepeticoes, ultimaRepeticao };
  }, [resultados, janela]);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 bg-muted animate-pulse rounded" />
        <div className="h-64 bg-muted animate-pulse rounded" />
      </div>
    );
  }

  if (!analise) return <p className="text-muted-foreground">Dados insuficientes.</p>;

  const maxDistValue = Math.max(...Array.from(analise.distribuicao.values()));

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-foreground flex items-center gap-2">
            <Repeat className="w-6 h-6 text-primary" />
            Padrões de Repetição
          </h2>
          <p className="text-sm text-muted-foreground">
            Analisa quantas dezenas se repetem entre concursos consecutivos
          </p>
        </div>
        <Select value={janela} onValueChange={setJanela}>
          <SelectTrigger className="w-[160px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="20">Últimos 20</SelectItem>
            <SelectItem value="50">Últimos 50</SelectItem>
            <SelectItem value="100">Últimos 100</SelectItem>
            <SelectItem value="200">Últimos 200</SelectItem>
            <SelectItem value="500">Últimos 500</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Média de Repetições', value: analise.media.toFixed(1), icon: TrendingUp, color: 'text-primary' },
          { label: 'Moda (Mais Comum)', value: analise.moda, icon: BarChart3, color: 'text-accent' },
          { label: 'Máximo', value: analise.maxRepeticoes, icon: TrendingUp, color: 'text-warning' },
          { label: 'Mínimo', value: analise.minRepeticoes, icon: TrendingUp, color: 'text-destructive' },
        ].map((stat, i) => (
          <Card key={i}>
            <CardContent className="p-3 md:p-4 flex items-center gap-3">
              <div className={`w-9 h-9 rounded-lg bg-muted flex items-center justify-center`}>
                <stat.icon className={`w-4 h-4 ${stat.color}`} />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">{stat.label}</p>
                <p className="text-lg font-bold text-foreground">{stat.value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Current repetition highlight */}
      {analise.ultimaRepeticao && (
        <Card className="border-primary/30 bg-primary/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Repeat className="w-4 h-4 text-primary" />
              Último Concurso #{analise.ultimaRepeticao.concurso} — {analise.ultimaRepeticao.qtdRepetidas} repetidas
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <p className="text-xs text-muted-foreground mb-1.5">Repetidas do anterior:</p>
              <div className="flex flex-wrap gap-1.5">
                {analise.ultimaRepeticao.repetidasAnterior.map(d => (
                  <LotoBall key={d} numero={d} size="sm" status="hot" />
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1.5">Novas:</p>
              <div className="flex flex-wrap gap-1.5">
                {analise.ultimaRepeticao.novas.map(d => (
                  <LotoBall key={d} numero={d} size="sm" status="cold" />
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Distribution chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-accent" />
            Distribuição de Repetições
            <Tooltip>
              <TooltipTrigger>
                <Info className="w-3.5 h-3.5 text-muted-foreground" />
              </TooltipTrigger>
              <TooltipContent>
                <p className="max-w-xs text-xs">Quantas vezes cada quantidade de repetições ocorreu nos últimos {janela} concursos</p>
              </TooltipContent>
            </Tooltip>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-1.5">
            {Array.from(analise.distribuicao.entries())
              .filter(([_, count]) => count > 0)
              .sort((a, b) => a[0] - b[0])
              .map(([qtd, count]) => (
                <div key={qtd} className="flex items-center gap-2">
                  <span className="text-xs font-mono w-6 text-right text-muted-foreground">{qtd}</span>
                  <div className="flex-1 h-5 bg-muted rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(count / maxDistValue) * 100}%` }}
                      transition={{ duration: 0.5, delay: qtd * 0.05 }}
                      className="h-full bg-primary/70 rounded-full flex items-center justify-end pr-2"
                    >
                      <span className="text-[10px] font-bold text-primary-foreground">{count}</span>
                    </motion.div>
                  </div>
                  <span className="text-xs text-muted-foreground w-12">
                    {((count / analise.repeticoes.length) * 100).toFixed(0)}%
                  </span>
                </div>
              ))}
          </div>
        </CardContent>
      </Card>

      {/* Recent history */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Últimos 10 Concursos — Repetições</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {analise.repeticoes.slice(0, 10).map((r, i) => (
              <motion.div
                key={r.concurso}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className="flex items-center gap-3 p-2 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
              >
                <span className="text-xs font-mono text-muted-foreground w-16">#{r.concurso}</span>
                <div className="flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {r.dezenas.map(d => (
                      <span
                        key={d}
                        className={`w-6 h-6 rounded-full text-[10px] font-bold flex items-center justify-center ${
                          r.repetidasAnterior.includes(d)
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted-foreground/20 text-muted-foreground'
                        }`}
                      >
                        {String(d).padStart(2, '0')}
                      </span>
                    ))}
                  </div>
                </div>
                <span className={`text-sm font-bold px-2 py-0.5 rounded-full ${
                  r.qtdRepetidas >= 9 ? 'bg-accent/20 text-accent' :
                  r.qtdRepetidas >= 7 ? 'bg-primary/20 text-primary' :
                  'bg-muted text-muted-foreground'
                }`}>
                  {r.qtdRepetidas}
                </span>
              </motion.div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
