import { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { useLotofacil } from '@/hooks/useLotofacil';
import { Grid3X3, TrendingUp, BarChart3 } from 'lucide-react';
import { cn } from '@/lib/utils';

// Lotofácil board layout: 5 rows x 5 cols
// 01 02 03 04 05
// 06 07 08 09 10
// 11 12 13 14 15
// 16 17 18 19 20
// 21 22 23 24 25

// Quadrant definitions (2x2 + center cross)
const QUADRANTES = {
  'Superior Esquerdo': [1, 2, 6, 7],
  'Superior Direito': [4, 5, 9, 10],
  'Inferior Esquerdo': [16, 17, 21, 22],
  'Inferior Direito': [19, 20, 24, 25],
  'Centro': [3, 8, 11, 12, 13, 14, 15, 18, 23],
} as const;

type QuadranteNome = keyof typeof QUADRANTES;

const QUADRANTE_CORES: Record<QuadranteNome, string> = {
  'Superior Esquerdo': 'bg-blue-500/20 border-blue-500/40 text-blue-300',
  'Superior Direito': 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300',
  'Inferior Esquerdo': 'bg-amber-500/20 border-amber-500/40 text-amber-300',
  'Inferior Direito': 'bg-rose-500/20 border-rose-500/40 text-rose-300',
  'Centro': 'bg-purple-500/20 border-purple-500/40 text-purple-300',
};

const QUADRANTE_BG: Record<QuadranteNome, string> = {
  'Superior Esquerdo': 'bg-blue-500/10',
  'Superior Direito': 'bg-emerald-500/10',
  'Inferior Esquerdo': 'bg-amber-500/10',
  'Inferior Direito': 'bg-rose-500/10',
  'Centro': 'bg-purple-500/10',
};

function getQuadrante(num: number): QuadranteNome {
  for (const [nome, nums] of Object.entries(QUADRANTES)) {
    if ((nums as readonly number[]).includes(num)) return nome as QuadranteNome;
  }
  return 'Centro';
}

function calcularDistribuicao(dezenas: number[]): Record<QuadranteNome, number> {
  const dist: Record<QuadranteNome, number> = {
    'Superior Esquerdo': 0,
    'Superior Direito': 0,
    'Inferior Esquerdo': 0,
    'Inferior Direito': 0,
    'Centro': 0,
  };
  for (const d of dezenas) {
    dist[getQuadrante(d)]++;
  }
  return dist;
}

export function AnaliseQuadrantes() {
  const { resultados, isLoading } = useLotofacil();
  const [janela, setJanela] = useState(50);

  const analise = useMemo(() => {
    if (!resultados || resultados.length === 0) return null;

    const amostra = resultados.slice(0, Math.min(janela, resultados.length));

    // Aggregate distribution
    const totais: Record<QuadranteNome, number> = {
      'Superior Esquerdo': 0, 'Superior Direito': 0,
      'Inferior Esquerdo': 0, 'Inferior Direito': 0, 'Centro': 0,
    };
    const distribuicoes: Record<QuadranteNome, number>[] = [];

    for (const r of amostra) {
      const dezenas = r.dezenas.map(d => parseInt(d));
      const dist = calcularDistribuicao(dezenas);
      distribuicoes.push(dist);
      for (const q of Object.keys(totais) as QuadranteNome[]) {
        totais[q] += dist[q];
      }
    }

    // Averages
    const medias: Record<QuadranteNome, number> = {} as any;
    for (const q of Object.keys(totais) as QuadranteNome[]) {
      medias[q] = totais[q] / amostra.length;
    }

    // Most common pattern (stringify dist)
    const patternCount = new Map<string, number>();
    for (const dist of distribuicoes) {
      const key = Object.values(dist).join('-');
      patternCount.set(key, (patternCount.get(key) || 0) + 1);
    }
    const topPatterns = Array.from(patternCount.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    // Per-number heat (frequency in sample)
    const frequencias = new Map<number, number>();
    for (let i = 1; i <= 25; i++) frequencias.set(i, 0);
    for (const r of amostra) {
      for (const d of r.dezenas) {
        const num = parseInt(d);
        frequencias.set(num, (frequencias.get(num) || 0) + 1);
      }
    }

    // Last draw distribution
    const ultimaDist = distribuicoes[0];

    return { medias, topPatterns, frequencias, ultimaDist, totalConcursos: amostra.length };
  }, [resultados, janela]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (!analise) return null;

  const maxFreq = Math.max(...Array.from(analise.frequencias.values()));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
          <Grid3X3 className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-foreground">Análise de Quadrantes</h2>
          <p className="text-sm text-muted-foreground">Distribuição espacial das dezenas no volante 5×5</p>
        </div>
      </div>

      {/* Slider */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-foreground">Concursos analisados</span>
            <Badge variant="outline">{janela}</Badge>
          </div>
          <Slider
            value={[janela]}
            onValueChange={([v]) => setJanela(v)}
            min={10}
            max={Math.min(500, resultados?.length || 500)}
            step={10}
          />
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Heatmap Board */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <TrendingUp className="w-4 h-4" /> Mapa de Calor do Volante
            </CardTitle>
            <CardDescription>Frequência de cada dezena nos últimos {analise.totalConcursos} concursos</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-5 gap-2">
              {Array.from({ length: 25 }, (_, i) => i + 1).map(num => {
                const freq = analise.frequencias.get(num) || 0;
                const intensity = maxFreq > 0 ? freq / maxFreq : 0;
                const quadrante = getQuadrante(num);
                return (
                  <div
                    key={num}
                    className={cn(
                      'relative aspect-square rounded-lg border flex flex-col items-center justify-center transition-all',
                      QUADRANTE_BG[quadrante],
                      'border-border/50'
                    )}
                    style={{
                      boxShadow: intensity > 0.7
                        ? `inset 0 0 20px hsl(var(--primary) / ${intensity * 0.4})`
                        : undefined,
                    }}
                  >
                    <span className="text-base font-bold text-foreground">
                      {String(num).padStart(2, '0')}
                    </span>
                    <span className="text-[10px] text-muted-foreground">{freq}×</span>
                    {/* Intensity bar */}
                    <div className="absolute bottom-1 left-1 right-1 h-1 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${intensity * 100}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Legend */}
            <div className="flex flex-wrap gap-2 mt-4">
              {(Object.keys(QUADRANTES) as QuadranteNome[]).map(q => (
                <Badge key={q} variant="outline" className={cn('text-[10px]', QUADRANTE_CORES[q])}>
                  {q} ({QUADRANTES[q].length})
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Average Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <BarChart3 className="w-4 h-4" /> Distribuição Média por Quadrante
            </CardTitle>
            <CardDescription>Média de dezenas sorteadas em cada região</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {(Object.keys(QUADRANTES) as QuadranteNome[]).map(q => {
              const media = analise.medias[q];
              const maxPossivel = QUADRANTES[q].length;
              const pct = (media / maxPossivel) * 100;
              const ultimaQtd = analise.ultimaDist?.[q] ?? 0;

              return (
                <div key={q} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-foreground">{q}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">
                        Média: <span className="font-bold text-foreground">{media.toFixed(1)}</span>/{maxPossivel}
                      </span>
                      <Badge variant="outline" className="text-[10px]">
                        Último: {ultimaQtd}
                      </Badge>
                    </div>
                  </div>
                  <div className="h-3 rounded-full bg-muted overflow-hidden">
                    <div
                      className={cn('h-full rounded-full transition-all', {
                        'bg-blue-500': q === 'Superior Esquerdo',
                        'bg-emerald-500': q === 'Superior Direito',
                        'bg-amber-500': q === 'Inferior Esquerdo',
                        'bg-rose-500': q === 'Inferior Direito',
                        'bg-purple-500': q === 'Centro',
                      })}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}

            {/* Last draw mini-board */}
            <div className="mt-6 pt-4 border-t border-border">
              <p className="text-sm font-medium text-foreground mb-3">Último Concurso — Quadrantes</p>
              <div className="grid grid-cols-5 gap-1">
                {Array.from({ length: 25 }, (_, i) => i + 1).map(num => {
                  const drawn = resultados && resultados.length > 0
                    ? resultados[0].dezenas.map(d => parseInt(d)).includes(num)
                    : false;
                  const quadrante = getQuadrante(num);
                  return (
                    <div
                      key={num}
                      className={cn(
                        'aspect-square rounded flex items-center justify-center text-xs font-bold border transition-all',
                        drawn
                          ? QUADRANTE_CORES[quadrante] + ' border-current'
                          : 'bg-muted/30 border-transparent text-muted-foreground/40'
                      )}
                    >
                      {String(num).padStart(2, '0')}
                    </div>
                  );
                })}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top Patterns */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Padrões de Distribuição Mais Frequentes</CardTitle>
          <CardDescription>
            Formato: SE-SD-IE-ID-Centro (quantidade de dezenas em cada quadrante)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {analise.topPatterns.map(([pattern, count], idx) => {
              const parts = pattern.split('-').map(Number);
              const labels = ['SE', 'SD', 'IE', 'ID', 'C'];
              const pct = ((count / analise.totalConcursos) * 100).toFixed(1);
              return (
                <div
                  key={pattern}
                  className={cn(
                    'rounded-lg border p-3 text-center space-y-2',
                    idx === 0 ? 'border-primary bg-primary/5' : 'border-border'
                  )}
                >
                  {idx === 0 && (
                    <Badge className="bg-primary text-primary-foreground text-[10px]">
                      Mais Comum
                    </Badge>
                  )}
                  <div className="flex justify-center gap-1">
                    {parts.map((p, i) => (
                      <span key={i} className="text-sm font-mono font-bold text-foreground">
                        {labels[i]}:{p}
                      </span>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {count}× ({pct}%)
                  </p>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
