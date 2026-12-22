import { motion } from 'framer-motion';
import { CircleDot, AlertTriangle, Check } from 'lucide-react';
import { CicloInfo } from '@/types/lotofacil';
import { LotoBall } from './LotoBall';
import { cn } from '@/lib/utils';

interface CicloCardProps {
  ciclo: CicloInfo | null;
  isLoading?: boolean;
}

export function CicloCard({ ciclo, isLoading = false }: CicloCardProps) {
  if (isLoading) {
    return (
      <div className="bg-card rounded-xl border border-border p-6 animate-pulse">
        <div className="h-6 w-48 bg-muted rounded mb-4" />
        <div className="h-20 bg-muted rounded" />
      </div>
    );
  }

  if (!ciclo) {
    return (
      <div className="bg-card rounded-xl border border-border p-6 text-center">
        <p className="text-muted-foreground">Carregando informações do ciclo...</p>
      </div>
    );
  }

  const porcentagemCompleto = ((25 - ciclo.dezenasFaltantes.length) / 25) * 100;
  const statusAberto = ciclo.status === 'ABERTO';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        'bg-card rounded-xl border overflow-hidden',
        statusAberto ? 'border-warning/50' : 'border-accent/50'
      )}
    >
      {/* Header */}
      <div className={cn(
        'p-4 border-b',
        statusAberto 
          ? 'bg-warning/10 border-warning/30' 
          : 'bg-accent/10 border-accent/30'
      )}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={cn(
              'w-10 h-10 rounded-full flex items-center justify-center',
              statusAberto ? 'bg-warning/20' : 'bg-accent/20'
            )}>
              {statusAberto ? (
                <CircleDot className="w-5 h-5 text-warning" />
              ) : (
                <Check className="w-5 h-5 text-accent" />
              )}
            </div>
            <div>
              <h3 className="font-bold text-foreground">
                Ciclo #{ciclo.numeroCiclo}
              </h3>
              <div className={cn(
                'text-sm font-medium',
                statusAberto ? 'text-warning' : 'text-accent'
              )}>
                {ciclo.status}
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold font-mono text-foreground">
              {25 - ciclo.dezenasFaltantes.length}/25
            </div>
            <div className="text-xs text-muted-foreground">
              dezenas sorteadas
            </div>
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="px-4 py-3 bg-muted/20">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs text-muted-foreground">
            Progresso do ciclo
          </span>
          <span className={cn(
            'text-xs font-mono font-bold',
            statusAberto ? 'text-warning' : 'text-accent'
          )}>
            {porcentagemCompleto.toFixed(0)}%
          </span>
        </div>
        <div className="h-2 bg-muted rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${porcentagemCompleto}%` }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className={cn(
              'h-full rounded-full',
              statusAberto ? 'bg-warning' : 'bg-accent'
            )}
          />
        </div>
      </div>

      {/* Missing Numbers */}
      {ciclo.dezenasFaltantes.length > 0 && (
        <div className="p-4 border-t border-border">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle className="w-4 h-4 text-warning" />
            <h4 className="text-sm font-semibold text-warning">
              Faltam para fechar ({ciclo.dezenasFaltantes.length}):
            </h4>
          </div>
          <div className="flex flex-wrap gap-2">
            {ciclo.dezenasFaltantes.map((num, index) => (
              <motion.div
                key={num}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: index * 0.05 }}
              >
                <LotoBall
                  numero={num}
                  status="missing"
                  size="sm"
                  showAnimation={false}
                />
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Stats Footer */}
      <div className="grid grid-cols-2 border-t border-border">
        <div className="p-3 text-center border-r border-border">
          <div className="text-xs text-muted-foreground">Concursos no ciclo</div>
          <div className="text-lg font-bold font-mono text-foreground">
            {ciclo.concursosNoCiclo}
          </div>
        </div>
        <div className="p-3 text-center">
          <div className="text-xs text-muted-foreground">Já saíram</div>
          <div className="text-lg font-bold font-mono text-accent">
            {ciclo.dezenasQueJaSairam.length}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
