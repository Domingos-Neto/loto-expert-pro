import { motion } from 'framer-motion';
import { RefreshCw, Save, Trash2, Zap, Layers, ArrowDownWideNarrow, Trophy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LotoGrid } from '@/components/LotoBall';
import { cn } from '@/lib/utils';

interface ProBacktest {
  media: number;
  max: number;
  premios11Plus: number;
  premios12Plus: number;
  premios13Plus: number;
}

interface Props {
  jogoAtual: number[];
  qtdDezenas: number;
  getNumeroStatus: (n: number) => any;
  onToggleNumero: (n: number) => void;
  onClearJogoAtual: () => void;
  modoPro: boolean;
  setModoPro: (b: boolean) => void;
  proBacktest: ProBacktest | null;
  proEstrategia: string;
  isGenerating: boolean;
  onGerarJogo: () => void;
  onSalvarJogo: () => void;
  qtdLote: number;
  setQtdLote: (n: number) => void;
  isGeneratingLote: boolean;
  loteProgress: number;
  onGerarLote: () => void;
}

export function PainelGeracao({
  jogoAtual, qtdDezenas, getNumeroStatus, onToggleNumero, onClearJogoAtual,
  modoPro, setModoPro, proBacktest, proEstrategia,
  isGenerating, onGerarJogo, onSalvarJogo,
  qtdLote, setQtdLote, isGeneratingLote, loteProgress, onGerarLote,
}: Props) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center justify-between">
          <span>Selecione ou gere as dezenas</span>
          <span className="text-accent font-mono">
            {jogoAtual.length}/{qtdDezenas}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <LotoGrid
          selectedNumbers={jogoAtual}
          onNumberClick={onToggleNumero}
          getStatus={getNumeroStatus}
          maxSelections={qtdDezenas}
          size="lg"
        />

        {jogoAtual.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-4 p-3 bg-muted/30 rounded-lg"
          >
            <div className="text-xs text-muted-foreground mb-2">Jogo atual:</div>
            <div className="flex flex-wrap gap-1">
              {jogoAtual.map((num) => (
                <span key={num} className="font-mono text-sm font-bold text-accent">
                  {String(num).padStart(2, '0')}
                </span>
              ))}
            </div>
          </motion.div>
        )}

        {/* Modo PRO toggle */}
        <div className={cn(
          "mt-4 p-3 rounded-lg border-2 transition-all",
          modoPro ? "bg-accent/10 border-accent/40" : "bg-muted/20 border-border"
        )}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Trophy className={cn("w-4 h-4", modoPro ? "text-accent" : "text-muted-foreground")} />
              <div>
                <Label className="text-xs font-bold cursor-pointer" htmlFor="modo-pro">
                  Modo PRO — Backtest Histórico
                </Label>
                <p className="text-[10px] text-muted-foreground">
                  8 estratégias · calibração cronológica · avaliação independente. Sem garantia de acertos.
                </p>
              </div>
            </div>
            <Switch id="modo-pro" checked={modoPro} onCheckedChange={setModoPro} />
          </div>
          {proBacktest && modoPro && (
            <div className="mt-2 pt-2 border-t border-border/30 flex flex-wrap items-center gap-1.5 text-[10px]">
              <Badge variant="outline" className="text-accent border-accent">{proEstrategia}</Badge>
              <Badge variant="outline">⌀ {proBacktest.media.toFixed(1)}</Badge>
              <Badge variant="outline">máx {proBacktest.max}</Badge>
              {proBacktest.premios11Plus > 0 && <Badge variant="outline" className="text-warning border-warning">{proBacktest.premios11Plus}x 11+</Badge>}
              {proBacktest.premios12Plus > 0 && <Badge variant="outline" className="text-warning border-warning font-bold">{proBacktest.premios12Plus}x 12+</Badge>}
              {proBacktest.premios13Plus > 0 && <Badge className="bg-accent text-accent-foreground">{proBacktest.premios13Plus}x 13+ 🏆</Badge>}
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 mt-4">
          <Button
            className="flex-1 bg-primary hover:bg-primary/90"
            onClick={onGerarJogo}
            disabled={isGenerating}
          >
            {isGenerating ? (
              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Zap className="w-4 h-4 mr-2" />
            )}
            {modoPro ? 'Gerar Jogo PRO' : 'Gerar Jogo'}
          </Button>
          <Button
            variant="outline"
            onClick={onSalvarJogo}
            disabled={jogoAtual.length < 15}
          >
            <Save className="w-4 h-4 mr-2" />
            Salvar
          </Button>
          <Button
            variant="ghost"
            onClick={onClearJogoAtual}
            disabled={jogoAtual.length === 0}
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>

        {/* Batch Generation */}
        <Card className="mt-4 border-dashed">
          <CardContent className="p-3 md:p-4">
            <div className="flex items-center gap-2 mb-3">
              <Layers className="w-4 h-4 text-primary" />
              <span className="text-sm font-semibold text-foreground">Geração em Lote</span>
              <Badge variant="secondary" className="text-[10px]">NOVO</Badge>
            </div>
            <div className="flex items-center gap-3">
              <Select value={String(qtdLote)} onValueChange={(v) => setQtdLote(Number(v))}>
                <SelectTrigger className="w-24 h-9 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[5, 10, 20, 30, 50].map(n => (
                    <SelectItem key={n} value={String(n)}>{n} jogos</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                className="flex-1"
                variant="secondary"
                onClick={onGerarLote}
                disabled={isGeneratingLote}
              >
                {isGeneratingLote ? (
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <ArrowDownWideNarrow className="w-4 h-4 mr-2" />
                )}
                {isGeneratingLote ? `Gerando... ${loteProgress}%` : 'Gerar e Ordenar por Índice'}
              </Button>
            </div>
            {isGeneratingLote && (
              <Progress value={loteProgress} className="h-1.5 mt-2" />
            )}
            <p className="text-[11px] text-muted-foreground mt-2">
              Gera N jogos automaticamente e ordena do maior para o menor índice de aderência aos filtros
            </p>
          </CardContent>
        </Card>
      </CardContent>
    </Card>
  );
}
