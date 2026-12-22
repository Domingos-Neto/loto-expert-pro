import { Eye, Grid3X3, Hash, BarChart3, Crosshair, Layers, Brain } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { VisaoHumanaCompleta } from '@/lib/human-vision-utils';

interface Props {
  visaoHumana: VisaoHumanaCompleta | null;
}

export function VisaoHumanaPanel({ visaoHumana }: Props) {
  return (
    <Card className="border-primary/30">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          <Eye className="w-4 h-4 text-accent" />
          Visão Humana Expert
        </CardTitle>
      </CardHeader>
      <CardContent>
        {visaoHumana ? (
          <div className="space-y-3">
            <div className="text-center">
              <span className={cn(
                'text-2xl font-bold font-mono',
                visaoHumana.veredicto === 'Expert' && 'text-accent',
                visaoHumana.veredicto === 'Bom' && 'text-primary',
                visaoHumana.veredicto === 'Mediano' && 'text-warning',
                visaoHumana.veredicto === 'Fraco' && 'text-destructive',
              )}>
                {visaoHumana.scoreTotal}
              </span>
              <span className="text-muted-foreground text-xs">/100</span>
              <Badge
                variant={visaoHumana.veredicto === 'Expert' ? 'default' : visaoHumana.veredicto === 'Fraco' ? 'destructive' : 'secondary'}
                className="ml-2 text-[10px]"
              >
                {visaoHumana.veredicto}
              </Badge>
            </div>

            <div className="space-y-1.5 text-xs">
              {[
                { label: 'Quadrantes', value: visaoHumana.quadrantes.score, icon: <Grid3X3 className="w-3 h-3" /> },
                { label: 'Terminais', value: visaoHumana.terminais.score, icon: <Hash className="w-3 h-3" /> },
                { label: 'Lacunas', value: visaoHumana.lacunas.score, icon: <BarChart3 className="w-3 h-3" /> },
                { label: 'Diagonais', value: visaoHumana.diagonais.score, icon: <Crosshair className="w-3 h-3" /> },
                { label: 'Linhas/Col.', value: visaoHumana.linhasColunas.score, icon: <Layers className="w-3 h-3" /> },
              ].map(item => (
                <div key={item.label} className="flex items-center gap-1.5">
                  <span className="text-muted-foreground">{item.icon}</span>
                  <span className="text-muted-foreground w-16 truncate">{item.label}</span>
                  <div className="flex-1 bg-muted rounded-full h-1.5">
                    <div
                      className={cn(
                        "rounded-full h-1.5 transition-all",
                        item.value >= 70 ? "bg-accent" : item.value >= 40 ? "bg-primary" : "bg-destructive"
                      )}
                      style={{ width: `${item.value}%` }}
                    />
                  </div>
                  <span className="font-mono text-foreground w-7 text-right">{item.value}</span>
                </div>
              ))}
            </div>

            <div className="p-2 bg-muted/30 rounded-lg">
              <div className="text-[10px] text-muted-foreground mb-1.5 font-semibold">Mapa de Quadrantes</div>
              <div className="grid grid-cols-3 gap-1 text-center text-[10px]">
                {Object.entries(visaoHumana.quadrantes.distribuicao).map(([q, count]) => (
                  <div
                    key={q}
                    className={cn(
                      "rounded py-1 font-mono font-bold",
                      count === 0 ? "bg-destructive/20 text-destructive" :
                      count >= 4 ? "bg-accent/20 text-accent" :
                      "bg-primary/15 text-primary"
                    )}
                  >
                    {q}: {count}
                  </div>
                ))}
              </div>
            </div>

            <div className="p-2 bg-muted/30 rounded-lg">
              <div className="text-[10px] text-muted-foreground mb-1.5 font-semibold">
                Terminais ({visaoHumana.terminais.terminaisUsados}/10 usados)
              </div>
              <div className="flex gap-0.5 flex-wrap">
                {Object.entries(visaoHumana.terminais.distribuicao).map(([t, count]) => (
                  <div
                    key={t}
                    className={cn(
                      "w-6 h-6 rounded flex items-center justify-center text-[9px] font-mono font-bold",
                      count === 0 ? "bg-muted text-muted-foreground/40" :
                      count >= 3 ? "bg-destructive/20 text-destructive" :
                      "bg-accent/20 text-accent"
                    )}
                    title={`Terminal ${t}: ${count}x`}
                  >
                    {count > 0 ? count : '·'}
                  </div>
                ))}
              </div>
            </div>

            {visaoHumana.dicas.length > 0 && (
              <div className="space-y-1">
                <div className="text-[10px] font-semibold text-muted-foreground flex items-center gap-1">
                  <Brain className="w-3 h-3" /> Análise Expert
                </div>
                {visaoHumana.dicas.map((dica, i) => (
                  <div key={i} className="text-[10px] text-muted-foreground flex items-start gap-1">
                    <span className={cn(
                      "mt-0.5 w-1.5 h-1.5 rounded-full flex-shrink-0",
                      dica.includes('excelente') ? "bg-accent" : "bg-warning"
                    )} />
                    {dica}
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground text-center py-4">
            Gere ou selecione 15+ dezenas para a análise expert
          </p>
        )}
      </CardContent>
    </Card>
  );
}
