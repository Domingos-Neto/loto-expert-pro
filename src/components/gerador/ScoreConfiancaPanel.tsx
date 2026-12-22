import { Shield } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import type { ScoreConfianca } from '@/types/lotofacil';
import { rotuloAderencia } from '@/lib/lotofacil-utils';

interface Props {
  scoreAtual: ScoreConfianca | null;
}

export function ScoreConfiancaPanel({ scoreAtual }: Props) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          <Shield className="w-4 h-4 text-primary" />
          Índice de Aderência
        </CardTitle>
      </CardHeader>
      <CardContent>
        {scoreAtual ? (
          <div className="space-y-3">
            <div className="text-center">
              <span className={cn(
                'text-3xl font-bold font-mono',
                scoreAtual.cor === 'accent' && 'text-accent',
                scoreAtual.cor === 'primary' && 'text-primary',
                scoreAtual.cor === 'warning' && 'text-warning',
                scoreAtual.cor === 'destructive' && 'text-destructive',
              )}>
                {scoreAtual.total}
              </span>
              <span className="text-muted-foreground text-sm">/100</span>
              <Badge variant={scoreAtual.cor === 'accent' ? 'default' : scoreAtual.cor === 'destructive' ? 'destructive' : 'secondary'} className="ml-2">
                {rotuloAderencia(scoreAtual.label)}
              </Badge>
            </div>
            <Progress value={scoreAtual.total} className="h-2" />
            <p className="text-[10px] text-muted-foreground text-center">
              Mede o quanto o jogo segue os filtros estatísticos escolhidos. Não indica chance de ganhar.
            </p>
            <div className="space-y-1.5 text-xs">
              {[
                { label: 'Filtros', value: scoreAtual.filtros, max: 25 },
                { label: 'Temperatura', value: scoreAtual.temperatura, max: 25 },
                { label: 'Correlação', value: scoreAtual.correlacao, max: 25 },
                { label: 'Repetição', value: scoreAtual.repeticao, max: 15 },
                { label: 'Equilíbrio', value: scoreAtual.equilibrio, max: 10 },
              ].map(item => (
                <div key={item.label} className="flex items-center gap-2">
                  <span className="text-muted-foreground w-20">{item.label}</span>
                  <div className="flex-1 bg-muted rounded-full h-1.5">
                    <div
                      className="bg-primary rounded-full h-1.5 transition-all"
                      style={{ width: `${(item.value / item.max) * 100}%` }}
                    />
                  </div>
                  <span className="font-mono text-foreground w-10 text-right">{item.value}/{item.max}</span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground text-center py-4">
            Gere ou selecione 15+ dezenas para ver o índice
          </p>
        )}
      </CardContent>
    </Card>
  );
}
