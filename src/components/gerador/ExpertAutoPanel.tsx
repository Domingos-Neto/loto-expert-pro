import { motion } from 'framer-motion';
import { RefreshCw, Trophy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface Props {
  qtdExpertAuto: number;
  setQtdExpertAuto: (n: number) => void;
  expertMinVisao: number;
  setExpertMinVisao: (n: number) => void;
  expertMinScore: number;
  setExpertMinScore: (n: number) => void;
  isExpertAuto: boolean;
  isGeneratingLote: boolean;
  expertAutoProgress: number;
  expertAutoStats: { tentativas: number; aceitos: number; rejeitados: number } | null;
  onExpertAuto: () => void;
}

export function ExpertAutoPanel({
  qtdExpertAuto, setQtdExpertAuto,
  expertMinVisao, setExpertMinVisao,
  expertMinScore, setExpertMinScore,
  isExpertAuto, isGeneratingLote,
  expertAutoProgress, expertAutoStats,
  onExpertAuto,
}: Props) {
  return (
    <Card className="mt-4 border-accent/50 bg-accent/5">
      <CardContent className="p-3 md:p-4">
        <div className="flex items-center gap-2 mb-3">
          <Trophy className="w-4 h-4 text-accent" />
          <span className="text-sm font-semibold text-foreground">Expert Auto</span>
          <Badge className="text-[10px] bg-accent text-accent-foreground">PRO</Badge>
        </div>
        <p className="text-[11px] text-muted-foreground mb-3">
          Gera jogos em lote e só aceita os que atingirem os critérios mínimos de qualidade
        </p>

        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <Select value={String(qtdExpertAuto)} onValueChange={(v) => setQtdExpertAuto(Number(v))}>
              <SelectTrigger className="w-24 h-9 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[5, 10, 15, 20, 30].map(n => (
                  <SelectItem key={n} value={String(n)}>{n} jogos</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              className="flex-1 bg-accent hover:bg-accent/90 text-accent-foreground"
              onClick={onExpertAuto}
              disabled={isExpertAuto || isGeneratingLote}
            >
              {isExpertAuto ? (
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Trophy className="w-4 h-4 mr-2" />
              )}
              {isExpertAuto ? `Filtrando... ${expertAutoProgress}%` : 'Expert Auto'}
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-[11px] text-muted-foreground">Visão Humana mín.</Label>
              <div className="flex items-center gap-2 mt-1">
                <Slider
                  value={[expertMinVisao]}
                  onValueChange={([v]) => setExpertMinVisao(v)}
                  min={40}
                  max={95}
                  step={5}
                  className="flex-1"
                />
                <span className="text-xs font-mono font-bold text-accent w-8 text-right">{expertMinVisao}</span>
              </div>
            </div>
            <div>
              <Label className="text-[11px] text-muted-foreground">Índice de aderência mín.</Label>
              <div className="flex items-center gap-2 mt-1">
                <Slider
                  value={[expertMinScore]}
                  onValueChange={([v]) => setExpertMinScore(v)}
                  min={30}
                  max={90}
                  step={5}
                  className="flex-1"
                />
                <span className="text-xs font-mono font-bold text-primary w-8 text-right">{expertMinScore}</span>
              </div>
            </div>
          </div>

          {isExpertAuto && (
            <Progress value={expertAutoProgress} className="h-1.5" />
          )}

          {expertAutoStats && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="grid grid-cols-3 gap-2 mt-2"
            >
              <div className="text-center p-2 bg-muted/30 rounded">
                <div className="text-xs text-muted-foreground">Tentativas</div>
                <div className="text-sm font-bold font-mono text-foreground">{expertAutoStats.tentativas}</div>
              </div>
              <div className="text-center p-2 bg-accent/10 rounded">
                <div className="text-xs text-muted-foreground">Aceitos</div>
                <div className="text-sm font-bold font-mono text-accent">{expertAutoStats.aceitos}</div>
              </div>
              <div className="text-center p-2 bg-destructive/10 rounded">
                <div className="text-xs text-muted-foreground">Rejeitados</div>
                <div className="text-sm font-bold font-mono text-destructive">{expertAutoStats.rejeitados}</div>
              </div>
            </motion.div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
