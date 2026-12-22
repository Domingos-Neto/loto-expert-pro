import { motion } from 'framer-motion';
import { TemperaturaAnalise } from '@/types/lotofacil';
import { cn } from '@/lib/utils';

interface FrequencyChartProps {
  temperatura: TemperaturaAnalise | null;
  isLoading?: boolean;
  height?: number;
}

export function FrequencyChart({
  temperatura,
  isLoading = false,
  height = 200,
}: FrequencyChartProps) {
  if (isLoading || !temperatura) {
    return (
      <div 
        className="bg-card rounded-xl border border-border p-4 animate-pulse"
        style={{ height }}
      >
        <div className="h-4 w-48 bg-muted rounded mb-4" />
        <div className="flex items-end gap-1 h-32">
          {Array.from({ length: 25 }).map((_, i) => (
            <div 
              key={i} 
              className="flex-1 bg-muted rounded-t"
              style={{ height: `${Math.random() * 100}%` }}
            />
          ))}
        </div>
      </div>
    );
  }

  const maxFreq = Math.max(...Array.from(temperatura.frequencias.values()));

  return (
    <div className="bg-card rounded-xl border border-border p-3 md:p-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3 md:mb-4">
        <h3 className="text-xs md:text-sm font-semibold text-muted-foreground">
          Termômetro de Frequência (Últimos 15)
        </h3>
        <div className="flex items-center gap-3 text-[10px] md:text-xs">
          <div className="flex items-center gap-1">
            <div className="w-2.5 h-2.5 md:w-3 md:h-3 rounded-full bg-accent" />
            <span className="text-muted-foreground">Quentes</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-2.5 h-2.5 md:w-3 md:h-3 rounded-full bg-warning" />
            <span className="text-muted-foreground">Mornas</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-2.5 h-2.5 md:w-3 md:h-3 rounded-full bg-primary" />
            <span className="text-muted-foreground">Frias</span>
          </div>
        </div>
      </div>

      {/* Grid layout for mobile, bar chart for desktop */}
      <div className="hidden md:flex items-end gap-1" style={{ height: height - 80 }}>
        {Array.from({ length: 25 }, (_, i) => i + 1).map((num) => {
          const freq = temperatura.frequencias.get(num) || 0;
          const heightPercent = maxFreq > 0 ? (freq / maxFreq) * 100 : 0;
          
          let colorClass = 'bg-primary';
          if (temperatura.quentes.includes(num)) {
            colorClass = 'bg-accent';
          } else if (temperatura.mornas.includes(num)) {
            colorClass = 'bg-warning';
          }

          return (
            <div
              key={num}
              className="flex-1 flex flex-col items-center gap-1"
            >
              <span className="text-[10px] text-muted-foreground font-mono">
                {freq}
              </span>
              <motion.div
                initial={{ height: 0 }}
                animate={{ height: `${heightPercent}%` }}
                transition={{ duration: 0.5, delay: num * 0.02 }}
                className={cn(
                  'w-full rounded-t min-h-[4px]',
                  colorClass
                )}
              />
              <span className="text-[10px] text-muted-foreground font-mono">
                {String(num).padStart(2, '0')}
              </span>
            </div>
          );
        })}
      </div>

      {/* Mobile: compact grid view */}
      <div className="grid grid-cols-5 gap-1.5 md:hidden">
        {Array.from({ length: 25 }, (_, i) => i + 1).map((num) => {
          const freq = temperatura.frequencias.get(num) || 0;
          
          let borderClass = 'border-border';
          let textClass = 'text-primary';
          if (temperatura.quentes.includes(num)) {
            borderClass = 'border-accent/50';
            textClass = 'text-accent';
          } else if (temperatura.mornas.includes(num)) {
            borderClass = 'border-warning/50';
            textClass = 'text-warning';
          }

          return (
            <motion.div
              key={num}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: num * 0.015 }}
              className={cn(
                'rounded-lg p-1.5 text-center border bg-muted/20',
                borderClass
              )}
            >
              <div className="text-[10px] font-bold font-mono text-foreground">
                {String(num).padStart(2, '0')}
              </div>
              <div className={cn('text-sm font-bold font-mono', textClass)}>
                {freq}
              </div>
              <div className="text-[8px] text-muted-foreground">vezes</div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

interface HeatMapProps {
  atrasos: Map<number, number>;
  isLoading?: boolean;
}

export function HeatMap({ atrasos, isLoading = false }: HeatMapProps) {
  if (isLoading) {
    return (
      <div className="bg-card rounded-xl border border-border p-4 animate-pulse">
        <div className="h-4 w-32 bg-muted rounded mb-4" />
        <div className="grid grid-cols-5 gap-2">
          {Array.from({ length: 25 }).map((_, i) => (
            <div key={i} className="aspect-square bg-muted rounded" />
          ))}
        </div>
      </div>
    );
  }

  const maxAtraso = Math.max(...Array.from(atrasos.values()));

  const getHeatColor = (atraso: number): string => {
    if (maxAtraso === 0) return 'bg-muted';
    const intensity = atraso / maxAtraso;
    
    if (intensity < 0.15) return 'heat-level-1';
    if (intensity < 0.3) return 'heat-level-2';
    if (intensity < 0.45) return 'heat-level-3';
    if (intensity < 0.6) return 'heat-level-4';
    if (intensity < 0.75) return 'heat-level-5';
    if (intensity < 0.9) return 'heat-level-6';
    return 'heat-level-7';
  };

  return (
    <div className="bg-card rounded-xl border border-border p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-muted-foreground">
          Mapa de Calor (Atrasos)
        </h3>
        <div className="flex items-center gap-1 text-xs">
          <span className="text-muted-foreground">Recente</span>
          <div className="flex gap-0.5">
            <div className="w-3 h-3 rounded heat-level-1" />
            <div className="w-3 h-3 rounded heat-level-3" />
            <div className="w-3 h-3 rounded heat-level-5" />
            <div className="w-3 h-3 rounded heat-level-7" />
          </div>
          <span className="text-muted-foreground">Atrasado</span>
        </div>
      </div>

      <div className="grid grid-cols-5 gap-2">
        {Array.from({ length: 25 }, (_, i) => i + 1).map((num) => {
          const atraso = atrasos.get(num) || 0;
          return (
            <motion.div
              key={num}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: num * 0.02 }}
              className={cn(
                'aspect-square rounded-lg flex flex-col items-center justify-center',
                getHeatColor(atraso)
              )}
            >
              <span className="text-sm font-bold font-mono">
                {String(num).padStart(2, '0')}
              </span>
              <span className="text-[10px] opacity-70">{atraso}c</span>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
