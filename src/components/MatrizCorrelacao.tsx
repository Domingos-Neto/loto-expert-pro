import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { GitBranch, Info, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useLotofacil } from '@/hooks/useLotofacil';

interface ParInfo {
  a: number;
  b: number;
  frequencia: number;
  percentual: number;
}

interface TrioInfo {
  a: number;
  b: number;
  c: number;
  frequencia: number;
  percentual: number;
}

export function MatrizCorrelacao() {
  const { resultados, isLoading } = useLotofacil();
  const [janela, setJanela] = useState('100');

  const analise = useMemo(() => {
    if (!resultados || resultados.length < 2) return null;

    const qtd = Math.min(parseInt(janela), resultados.length);
    const amostra = resultados.slice(0, qtd);

    // Count pair frequencies
    const pares = new Map<string, number>();
    for (const r of amostra) {
      const dez = r.dezenas.map(d => parseInt(d)).sort((a, b) => a - b);
      for (let i = 0; i < dez.length; i++) {
        for (let j = i + 1; j < dez.length; j++) {
          const key = `${dez[i]}-${dez[j]}`;
          pares.set(key, (pares.get(key) || 0) + 1);
        }
      }
    }

    // Top 30 pairs
    const topPares: ParInfo[] = Array.from(pares.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 30)
      .map(([key, freq]) => {
        const [a, b] = key.split('-').map(Number);
        return { a, b, frequencia: freq, percentual: (freq / qtd) * 100 };
      });

    // Bottom 30 pairs (rarest)
    const bottomPares: ParInfo[] = Array.from(pares.entries())
      .sort((a, b) => a[1] - b[1])
      .slice(0, 30)
      .map(([key, freq]) => {
        const [a, b] = key.split('-').map(Number);
        return { a, b, frequencia: freq, percentual: (freq / qtd) * 100 };
      });

    // Count trio frequencies (top only, expensive computation)
    const trios = new Map<string, number>();
    for (const r of amostra) {
      const dez = r.dezenas.map(d => parseInt(d)).sort((a, b) => a - b);
      for (let i = 0; i < dez.length; i++) {
        for (let j = i + 1; j < dez.length; j++) {
          for (let k = j + 1; k < dez.length; k++) {
            const key = `${dez[i]}-${dez[j]}-${dez[k]}`;
            trios.set(key, (trios.get(key) || 0) + 1);
          }
        }
      }
    }

    const topTrios: TrioInfo[] = Array.from(trios.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20)
      .map(([key, freq]) => {
        const [a, b, c] = key.split('-').map(Number);
        return { a, b, c, frequencia: freq, percentual: (freq / qtd) * 100 };
      });

    // Correlation matrix (25x25) for heatmap
    const matrix: number[][] = Array.from({ length: 25 }, () => Array(25).fill(0));
    for (const [key, freq] of pares.entries()) {
      const [a, b] = key.split('-').map(Number);
      matrix[a - 1][b - 1] = freq;
      matrix[b - 1][a - 1] = freq;
    }
    const maxFreq = Math.max(...Array.from(pares.values()));

    return { topPares, bottomPares, topTrios, matrix, maxFreq, totalConcursos: qtd };
  }, [resultados, janela]);

  if (isLoading) {
    return <div className="h-64 bg-muted animate-pulse rounded" />;
  }

  if (!analise) return <p className="text-muted-foreground">Dados insuficientes.</p>;

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-foreground flex items-center gap-2">
            <GitBranch className="w-6 h-6 text-accent" />
            Matriz de Correlação
          </h2>
          <p className="text-sm text-muted-foreground">
            Descubra quais dezenas mais aparecem juntas
          </p>
        </div>
        <Select value={janela} onValueChange={setJanela}>
          <SelectTrigger className="w-[160px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="50">Últimos 50</SelectItem>
            <SelectItem value="100">Últimos 100</SelectItem>
            <SelectItem value="200">Últimos 200</SelectItem>
            <SelectItem value="500">Últimos 500</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Tabs defaultValue="pares" className="space-y-4">
        <TabsList className="grid grid-cols-3 w-full max-w-md">
          <TabsTrigger value="pares">Top Pares</TabsTrigger>
          <TabsTrigger value="raros">Pares Raros</TabsTrigger>
          <TabsTrigger value="trios">Top Trios</TabsTrigger>
        </TabsList>

        {/* Top Pairs */}
        <TabsContent value="pares">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-accent" />
                30 Pares Mais Frequentes
                <Tooltip>
                  <TooltipTrigger><Info className="w-3.5 h-3.5 text-muted-foreground" /></TooltipTrigger>
                  <TooltipContent><p className="max-w-xs text-xs">Pares de dezenas que mais aparecem juntos nos últimos {janela} concursos</p></TooltipContent>
                </Tooltip>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {analise.topPares.map((p, i) => (
                  <motion.div
                    key={`${p.a}-${p.b}`}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.02 }}
                    className="flex items-center gap-2 p-2 rounded-lg bg-muted/50 hover:bg-accent/10 transition-colors"
                  >
                    <span className="text-xs text-muted-foreground w-5">#{i + 1}</span>
                    <div className="flex items-center gap-1">
                      <span className="w-7 h-7 rounded-full bg-accent text-accent-foreground text-xs font-bold flex items-center justify-center">
                        {String(p.a).padStart(2, '0')}
                      </span>
                      <span className="text-muted-foreground text-xs">+</span>
                      <span className="w-7 h-7 rounded-full bg-accent text-accent-foreground text-xs font-bold flex items-center justify-center">
                        {String(p.b).padStart(2, '0')}
                      </span>
                    </div>
                    <span className="ml-auto text-sm font-bold text-foreground">{p.frequencia}×</span>
                    <span className="text-xs text-muted-foreground">({p.percentual.toFixed(0)}%)</span>
                  </motion.div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Rare Pairs */}
        <TabsContent value="raros">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-destructive" />
                30 Pares Mais Raros
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {analise.bottomPares.map((p, i) => (
                  <motion.div
                    key={`${p.a}-${p.b}`}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.02 }}
                    className="flex items-center gap-2 p-2 rounded-lg bg-muted/50 hover:bg-destructive/10 transition-colors"
                  >
                    <span className="text-xs text-muted-foreground w-5">#{i + 1}</span>
                    <div className="flex items-center gap-1">
                      <span className="w-7 h-7 rounded-full bg-destructive/20 text-destructive text-xs font-bold flex items-center justify-center">
                        {String(p.a).padStart(2, '0')}
                      </span>
                      <span className="text-muted-foreground text-xs">+</span>
                      <span className="w-7 h-7 rounded-full bg-destructive/20 text-destructive text-xs font-bold flex items-center justify-center">
                        {String(p.b).padStart(2, '0')}
                      </span>
                    </div>
                    <span className="ml-auto text-sm font-bold text-foreground">{p.frequencia}×</span>
                    <span className="text-xs text-muted-foreground">({p.percentual.toFixed(0)}%)</span>
                  </motion.div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Top Trios */}
        <TabsContent value="trios">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-primary" />
                20 Trios Mais Frequentes
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {analise.topTrios.map((t, i) => (
                  <motion.div
                    key={`${t.a}-${t.b}-${t.c}`}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.03 }}
                    className="flex items-center gap-2 p-2 rounded-lg bg-muted/50 hover:bg-primary/10 transition-colors"
                  >
                    <span className="text-xs text-muted-foreground w-5">#{i + 1}</span>
                    <div className="flex items-center gap-1">
                      {[t.a, t.b, t.c].map((d, j) => (
                        <span key={j} className="w-7 h-7 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center">
                          {String(d).padStart(2, '0')}
                        </span>
                      ))}
                    </div>
                    <span className="ml-auto text-sm font-bold text-foreground">{t.frequencia}×</span>
                    <span className="text-xs text-muted-foreground">({t.percentual.toFixed(0)}%)</span>
                  </motion.div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Mini Heatmap */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            Mapa de Calor — Correlação entre Dezenas
            <Tooltip>
              <TooltipTrigger><Info className="w-3.5 h-3.5 text-muted-foreground" /></TooltipTrigger>
              <TooltipContent><p className="max-w-xs text-xs">Quanto mais escura a célula, mais vezes o par de dezenas apareceu junto</p></TooltipContent>
            </Tooltip>
          </CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <div className="min-w-[500px]">
            {/* Header row */}
            <div className="flex">
              <div className="w-7 h-7 flex-shrink-0" />
              {Array.from({ length: 25 }, (_, i) => (
                <div key={i} className="w-7 h-7 flex items-center justify-center text-[9px] font-mono text-muted-foreground flex-shrink-0">
                  {String(i + 1).padStart(2, '0')}
                </div>
              ))}
            </div>
            {/* Matrix rows */}
            {analise.matrix.map((row, i) => (
              <div key={i} className="flex">
                <div className="w-7 h-7 flex items-center justify-center text-[9px] font-mono text-muted-foreground flex-shrink-0">
                  {String(i + 1).padStart(2, '0')}
                </div>
                {row.map((val, j) => {
                  if (i === j) {
                    return <div key={j} className="w-7 h-7 bg-muted/30 flex-shrink-0" />;
                  }
                  const intensity = analise.maxFreq > 0 ? val / analise.maxFreq : 0;
                  return (
                    <Tooltip key={j}>
                      <TooltipTrigger asChild>
                        <div
                          className="w-7 h-7 flex-shrink-0 border border-background/50 cursor-pointer hover:ring-1 hover:ring-primary transition-all"
                          style={{
                            backgroundColor: `hsl(var(--primary) / ${Math.max(intensity * 0.9, 0.05)})`,
                          }}
                        />
                      </TooltipTrigger>
                      <TooltipContent>
                        <p className="text-xs">{String(i + 1).padStart(2, '0')} + {String(j + 1).padStart(2, '0')}: {val}× ({((val / analise.totalConcursos) * 100).toFixed(0)}%)</p>
                      </TooltipContent>
                    </Tooltip>
                  );
                })}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
