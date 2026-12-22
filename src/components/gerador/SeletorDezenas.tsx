import { DollarSign } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { formatCurrency } from '@/lib/lotofacil-utils';
import { PRECOS_LOTOFACIL } from '@/types/lotofacil';

interface Props {
  qtdDezenas: number;
  setQtdDezenas: (n: number) => void;
}

export function SeletorDezenas({ qtdDezenas, setQtdDezenas }: Props) {
  return (
    <Card>
      <CardContent className="p-3 md:p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <Label className="text-sm">Dezenas:</Label>
          <div className="flex gap-1.5 flex-wrap">
            {[15, 16, 17, 18, 19, 20].map((num) => (
              <Button
                key={num}
                variant={qtdDezenas === num ? 'default' : 'outline'}
                size="sm"
                onClick={() => setQtdDezenas(num)}
                className={cn(
                  'h-8 text-xs md:h-9 px-2 md:px-3',
                  qtdDezenas === num && 'bg-primary'
                )}
              >
                {num}
              </Button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2 mt-3 p-2 bg-muted/30 rounded-lg">
          <DollarSign className="w-4 h-4 text-accent" />
          <span className="text-sm text-muted-foreground">Valor da aposta:</span>
          <span className="text-sm font-bold text-accent font-mono">
            {formatCurrency(PRECOS_LOTOFACIL[qtdDezenas] || 3.50)}
          </span>
          {qtdDezenas > 15 && (
            <span className="text-[10px] text-muted-foreground ml-auto">
              ({Math.round((PRECOS_LOTOFACIL[qtdDezenas] || 0) / 3.50)} apostas)
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
