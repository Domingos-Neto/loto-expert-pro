import { useMemo } from 'react';
import { TrendingUp } from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  ReferenceLine, Area, ComposedChart, Legend,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { RecomendacaoHistorico } from '@/lib/recomendacoes-storage';

interface Props {
  recomendacoes: RecomendacaoHistorico[];
}

export function GraficoEvolucaoAcertos({ recomendacoes }: Props) {
  const data = useMemo(() => {
    const conferidas = recomendacoes
      .filter(r => r.conferida)
      .sort((a, b) => a.concursoAlvo - b.concursoAlvo);

    let soma = 0;
    return conferidas.map((r, i) => {
      const acertos = r.conferida!.acertos;
      soma += acertos;
      return {
        concurso: `#${r.concursoAlvo}`,
        acertos,
        media: +(soma / (i + 1)).toFixed(2),
        score: r.score.total,
      };
    });
  }, [recomendacoes]);

  if (data.length === 0) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-accent" />
            Evolução dos Acertos
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-8">
            Sem recomendações conferidas ainda. O gráfico aparecerá após o primeiro sorteio.
          </p>
        </CardContent>
      </Card>
    );
  }

  const mediaGeral = data[data.length - 1].media;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <CardTitle className="text-base flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-accent" />
            Evolução dos Acertos ({data.length} {data.length === 1 ? 'sorteio' : 'sorteios'})
          </CardTitle>
          <div className="flex gap-3 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-primary" />
              <span className="text-muted-foreground">Acertos</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-accent" />
              <span className="text-muted-foreground">Média acumulada</span>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-64 md:h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="acertosFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} />
              <XAxis
                dataKey="concurso"
                stroke="hsl(var(--muted-foreground))"
                fontSize={10}
                tickLine={false}
              />
              <YAxis
                domain={[0, 15]}
                ticks={[0, 5, 10, 11, 13, 15]}
                stroke="hsl(var(--muted-foreground))"
                fontSize={10}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '0.5rem',
                  fontSize: '12px',
                }}
                labelStyle={{ color: 'hsl(var(--foreground))', fontWeight: 600 }}
              />
              <ReferenceLine y={11} stroke="hsl(var(--warning))" strokeDasharray="4 4" strokeOpacity={0.6}
                label={{ value: 'Prêmio (11+)', fill: 'hsl(var(--warning))', fontSize: 10, position: 'insideTopRight' }}
              />
              <Area
                type="monotone"
                dataKey="acertos"
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                fill="url(#acertosFill)"
                name="Acertos"
                dot={{ r: 3, fill: 'hsl(var(--primary))' }}
                activeDot={{ r: 5 }}
              />
              <Line
                type="monotone"
                dataKey="media"
                stroke="hsl(var(--accent))"
                strokeWidth={2}
                strokeDasharray="5 5"
                name="Média acumulada"
                dot={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-3 text-[11px] text-muted-foreground text-center">
          Média acumulada atual: <span className="font-bold text-accent">{mediaGeral} acertos</span>
        </div>
      </CardContent>
    </Card>
  );
}
