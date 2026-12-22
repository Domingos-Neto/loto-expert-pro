import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { NumeroStatus } from '@/types/lotofacil';

interface LotoBallProps {
  numero: number;
  status?: NumeroStatus;
  selected?: boolean;
  onClick?: () => void;
  responsive?: boolean;
  size?: 'sm' | 'md' | 'lg';
  showAnimation?: boolean;
  disabled?: boolean;
  atraso?: number;
}

const sizeClasses = {
  sm: 'w-7 h-7 text-[10px] md:w-8 md:h-8 md:text-xs',
  md: 'w-8 h-8 text-xs md:w-10 md:h-10 md:text-sm',
  lg: 'w-10 h-10 text-sm md:w-12 md:h-12 md:text-base',
};

const statusClasses: Record<NumeroStatus, string> = {
  default: 'bg-card border-border hover:border-muted-foreground',
  selected: 'bg-accent text-accent-foreground border-accent shadow-lg',
  hot: 'bg-loto-green/20 text-loto-green border-loto-green/50',
  warm: 'bg-loto-yellow/20 text-loto-yellow border-loto-yellow/50',
  cold: 'bg-loto-purple/20 text-loto-purple border-loto-purple/50',
  drawn: 'bg-primary text-primary-foreground border-primary',
  missing: 'bg-destructive/20 text-destructive border-destructive/50 animate-pulse',
};

export function LotoBall({
  numero,
  status = 'default',
  selected = false,
  onClick,
  size = 'md',
  showAnimation = true,
  disabled = false,
  atraso,
}: LotoBallProps) {
  const effectiveStatus = selected ? 'selected' : status;

  const ballContent = (
    <div
      className={cn(
        'rounded-full flex items-center justify-center font-mono font-bold border-2 transition-all duration-200 relative',
        'cursor-pointer select-none',
        sizeClasses[size],
        statusClasses[effectiveStatus],
        disabled && 'opacity-50 cursor-not-allowed',
        !disabled && 'hover:scale-110',
        selected && 'shadow-[0_0_20px_hsl(var(--accent)/0.4)]',
        effectiveStatus === 'drawn' && 'shadow-[0_0_15px_hsl(var(--primary)/0.5)]'
      )}
      onClick={!disabled ? onClick : undefined}
    >
      {String(numero).padStart(2, '0')}
      {atraso !== undefined && atraso > 3 && (
        <span className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground text-[8px] w-4 h-4 rounded-full flex items-center justify-center font-bold">
          {atraso}
        </span>
      )}
    </div>
  );

  if (showAnimation) {
    return (
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        whileTap={{ scale: 0.95 }}
        transition={{ duration: 0.2 }}
      >
        {ballContent}
      </motion.div>
    );
  }

  return ballContent;
}

interface LotoGridProps {
  selectedNumbers?: number[];
  drawnNumbers?: number[];
  onNumberClick?: (numero: number) => void;
  showTemperature?: boolean;
  getStatus?: (numero: number) => NumeroStatus;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
  maxSelections?: number;
  atrasos?: Map<number, number>;
}

export function LotoGrid({
  selectedNumbers = [],
  drawnNumbers = [],
  onNumberClick,
  showTemperature = false,
  getStatus,
  disabled = false,
  size = 'md',
  maxSelections = 20,
  atrasos,
}: LotoGridProps) {
  const handleClick = (numero: number) => {
    if (disabled) return;
    if (selectedNumbers.includes(numero)) {
      onNumberClick?.(numero);
    } else if (selectedNumbers.length < maxSelections) {
      onNumberClick?.(numero);
    }
  };

  const getNumeroStatus = (numero: number): NumeroStatus => {
    if (selectedNumbers.includes(numero)) return 'selected';
    if (drawnNumbers.includes(numero)) return 'drawn';
    if (getStatus) return getStatus(numero);
    return 'default';
  };

  return (
    <div className="grid grid-cols-5 gap-2 p-4 bg-card/50 rounded-xl border border-border">
      {Array.from({ length: 25 }, (_, i) => i + 1).map((numero) => (
        <LotoBall
          key={numero}
          numero={numero}
          status={getNumeroStatus(numero)}
          selected={selectedNumbers.includes(numero)}
          onClick={() => handleClick(numero)}
          size={size}
          disabled={disabled}
          atraso={atrasos?.get(numero)}
        />
      ))}
    </div>
  );
}
