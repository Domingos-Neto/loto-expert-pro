import { motion } from 'framer-motion';
import { RefreshCw, Calendar, Trophy, TrendingUp } from 'lucide-react';
import { Concurso } from '@/types/lotofacil';
import { LotoBall } from './LotoBall';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/lib/lotofacil-utils';
import { cn } from '@/lib/utils';

interface ConcursoCardProps {
  concurso: Concurso | null;
  isLoading?: boolean;
  onRefresh?: () => void;
  showPremiacoes?: boolean;
}

export function ConcursoCard({
  concurso,
  isLoading = false,
  onRefresh,
  showPremiacoes = true,
}: ConcursoCardProps) {
  if (isLoading) {
    return (
      <div className="bg-card rounded-xl border border-border p-6 animate-pulse">
        <div className="flex items-center justify-between mb-4">
          <div className="h-6 w-40 bg-muted rounded" />
          <div className="h-8 w-8 bg-muted rounded" />
        </div>
        <div className="grid grid-cols-5 gap-2">
          {Array.from({ length: 15 }).map((_, i) => (
            <div key={i} className="w-10 h-10 bg-muted rounded-full" />
          ))}
        </div>
      </div>
    );
  }

  if (!concurso) {
    return (
      <div className="bg-card rounded-xl border border-border p-6 text-center">
        <p className="text-muted-foreground">Nenhum resultado disponível</p>
        {onRefresh && (
          <Button variant="outline" size="sm" onClick={onRefresh} className="mt-4">
            <RefreshCw className="w-4 h-4 mr-2" />
            Atualizar
          </Button>
        )}
      </div>
    );
  }

  const dezenas = concurso.dezenas.map(d => parseInt(d)).sort((a, b) => a - b);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-card rounded-xl border border-border overflow-hidden"
    >
      {/* Header */}
      <div className="bg-gradient-to-r from-primary/20 to-primary/5 p-4 border-b border-border">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
              <Trophy className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-foreground">
                Concurso {concurso.concurso}
              </h2>
              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                <Calendar className="w-3 h-3" />
                {concurso.data}
              </div>
            </div>
          </div>
          {onRefresh && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onRefresh}
              className="text-muted-foreground hover:text-foreground"
            >
              <RefreshCw className={cn('w-4 h-4', isLoading && 'animate-spin')} />
            </Button>
          )}
        </div>
      </div>

      {/* Numbers */}
      <div className="p-4 md:p-6">
        <div className="flex flex-wrap gap-1.5 md:gap-2 justify-center mb-4 md:mb-6">
          {dezenas.map((num, index) => (
            <motion.div
              key={num}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: index * 0.05, duration: 0.2 }}
            >
              <LotoBall numero={num} status="drawn" size="md" showAnimation={false} />
            </motion.div>
          ))}
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-4 gap-1.5 md:gap-3 text-center">
          {[
            { label: 'Pares', value: dezenas.filter(n => n % 2 === 0).length },
            { label: 'Ímpares', value: dezenas.filter(n => n % 2 !== 0).length },
            { label: 'Soma', value: dezenas.reduce((a, b) => a + b, 0) },
            { label: 'Primos', value: dezenas.filter(n => [2,3,5,7,11,13,17,19,23].includes(n)).length },
          ].map((stat) => (
            <div key={stat.label} className="bg-muted/30 rounded-lg p-1.5 md:p-2">
              <div className="text-[10px] md:text-xs text-muted-foreground">{stat.label}</div>
              <div className="text-sm md:text-lg font-bold font-mono text-foreground">{stat.value}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Premiacoes */}
      {showPremiacoes && concurso.premiacoes && (
        <div className="border-t border-border p-4">
          <h3 className="text-sm font-semibold text-muted-foreground mb-3 flex items-center gap-2">
            <TrendingUp className="w-4 h-4" />
            Premiações
          </h3>
          <div className="space-y-2">
            {concurso.premiacoes.slice(0, 5).map((premio) => (
              <div
                key={premio.faixa}
                className="flex flex-col sm:flex-row sm:items-center justify-between text-sm py-1.5 border-b border-border/30 last:border-0 gap-1"
              >
                <span className="text-muted-foreground font-medium">
                  {premio.descricao || `${premio.faixa} acertos`}
                </span>
                <div className="flex items-center gap-3 text-xs sm:text-sm">
                  <span className="text-foreground font-mono">
                    {premio.ganhadores} {premio.ganhadores === 1 ? 'ganhador' : 'ganhadores'}
                  </span>
                  <span className={cn(
                    'font-semibold font-mono',
                    premio.faixa >= 14 ? 'text-accent' : 'text-foreground'
                  )}>
                    {formatCurrency(premio.valorPremio)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Próximo Concurso */}
      {concurso.dataProxConcurso && (
        <div className="bg-muted/20 p-4 border-t border-border">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Próximo concurso</span>
            <div className="text-right">
              <div className="text-sm font-medium">{concurso.dataProxConcurso}</div>
              <div className="text-xs text-accent font-mono">
                Estimado: {formatCurrency(concurso.acumuladaProxConcurso || 0)}
              </div>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}
