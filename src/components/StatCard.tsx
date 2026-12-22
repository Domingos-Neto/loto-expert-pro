import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: LucideIcon;
  variant?: 'default' | 'primary' | 'accent' | 'warning' | 'destructive';
  className?: string;
  trend?: {
    value: number;
    isPositive: boolean;
  };
}

const variantClasses = {
  default: 'border-border',
  primary: 'border-primary/50 bg-primary/5',
  accent: 'border-accent/50 bg-accent/5',
  warning: 'border-warning/50 bg-warning/5',
  destructive: 'border-destructive/50 bg-destructive/5',
};

const valueClasses = {
  default: 'text-foreground',
  primary: 'text-primary',
  accent: 'text-accent',
  warning: 'text-warning',
  destructive: 'text-destructive',
};

export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  variant = 'default',
  className,
  trend,
}: StatCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={cn(
        'stat-card flex flex-col p-3 md:p-4',
        variantClasses[variant],
        className
      )}
    >
      <div className="flex items-center justify-between mb-1 md:mb-2">
        <span className="text-[10px] md:text-xs font-medium uppercase tracking-wider text-muted-foreground truncate">
          {title}
        </span>
        {Icon && (
          <Icon className={cn('w-3.5 h-3.5 md:w-4 md:h-4 flex-shrink-0', valueClasses[variant])} />
        )}
      </div>
      
      <div className="flex items-baseline gap-1 md:gap-2">
        <span className={cn('text-lg md:text-2xl font-bold font-mono', valueClasses[variant])}>
          {value}
        </span>
        {trend && (
          <span
            className={cn(
              'text-[10px] md:text-xs font-medium',
              trend.isPositive ? 'text-accent' : 'text-destructive'
            )}
          >
            {trend.isPositive ? '+' : ''}{trend.value}%
          </span>
        )}
      </div>
      
      {subtitle && (
        <span className="text-[10px] md:text-xs text-muted-foreground mt-0.5 md:mt-1 truncate">{subtitle}</span>
      )}
    </motion.div>
  );
}

interface MiniStatProps {
  label: string;
  value: string | number;
  status?: 'normal' | 'warning' | 'error';
}

export function MiniStat({ label, value, status = 'normal' }: MiniStatProps) {
  const statusClasses = {
    normal: 'text-accent',
    warning: 'text-warning',
    error: 'text-destructive',
  };

  return (
    <div className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className={cn('text-sm font-semibold font-mono', statusClasses[status])}>
        {value}
      </span>
    </div>
  );
}
