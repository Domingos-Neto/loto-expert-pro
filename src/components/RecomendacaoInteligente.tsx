import { useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Rocket, TrendingUp, Repeat, Target, Shield, Zap, Brain, ChevronDown, ChevronUp, Save, Check } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { generateId, rotuloAderencia } from '@/lib/lotofacil-utils';
import { adicionarRecomendacao } from '@/lib/recomendacoes-storage';
import type { JogoGerado } from '@/types/lotofacil';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { LotoBall } from '@/components/LotoBall';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { gerarJogoInteligente, calcularScoreConfianca, calcularParametros, gerarMelhorJogoComBacktest } from '@/lib/lotofacil-utils';
import { calcularCorrelacaoPares, calcularRepeticaoStats } from '@/lib/correlation-utils';
import { analisarVisaoHumana } from '@/lib/human-vision-utils';
import { FILTROS_PADRAO, SOMA_MEDIA } from '@/types/lotofacil';
import type { TemperaturaAnalise, Concurso } from '@/types/lotofacil';

interface Props {
  temperatura: TemperaturaAnalise | null;
  resultados: Concurso[];
  atrasos: Map<number, number>;
  ciclo: { dezenasFaltantes: number[]; status: string; concursosNoCiclo: number } | null;
  proximoConcurso?: number;
}

const LOADING_MESSAGES = [
  "Analisando padrões recentes...",
  "Calculando correlações entre dezenas...",
  "Avaliando ciclo e temperatura...",
  "Aplicando filtros estatísticos...",
  "Validando visão humana expert...",
  "Gerando combinação otimizada...",
];

export function RecomendacaoInteligente({ temperatura, resultados, atrasos, ciclo, proximoConcurso }: Props) {
  const [jogo, setJogo] = useState<number[] | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState('');
  const [showDetails, setShowDetails] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [backtest, setBacktest] = useState<{ media: number; max: number; premios11Plus: number; premios12Plus: number; premios13Plus: number } | null>(null);
  const [estrategia, setEstrategia] = useState<string>('');
  const [estatEstrategias, setEstatEstrategias] = useState<{ nome: string; mediaScore: number; melhorAcerto: number }[]>([]);
  const { toast } = useToast();

  const correlacoes = useMemo(() => {
    if (!resultados || resultados.length < 10) return new Map<string, number>();
    return calcularCorrelacaoPares(resultados, 50);
  }, [resultados]);

  const repeticaoStats = useMemo(() => {
    if (!resultados || resultados.length < 5) return undefined;
    return calcularRepeticaoStats(resultados, 30);
  }, [resultados]);

  const ultimoDezenas = useMemo(() => {
    if (!resultados || resultados.length === 0) return undefined;
    return resultados[0].dezenas.map(d => parseInt(d));
  }, [resultados]);

  const score = useMemo(() => {
    if (!jogo) return null;
    return calcularScoreConfianca(jogo, FILTROS_PADRAO, temperatura, correlacoes, repeticaoStats, ultimoDezenas);
  }, [jogo, temperatura, correlacoes, repeticaoStats, ultimoDezenas]);

  const visaoHumana = useMemo(() => {
    if (!jogo) return null;
    return analisarVisaoHumana(jogo);
  }, [jogo]);

  const parametros = useMemo(() => {
    if (!jogo) return null;
    return calcularParametros(jogo);
  }, [jogo]);

  const interpretacoes = useMemo(() => {
    if (!parametros || !jogo) return [];
    const msgs: { icon: typeof Target; text: string; tipo: 'good' | 'neutral' | 'warn' }[] = [];

    // Par/Ímpar
    const diff = Math.abs(parametros.pares - parametros.impares);
    if (diff <= 1) msgs.push({ icon: Target, text: 'Distribuição par/ímpar equilibrada (ideal)', tipo: 'good' });
    else if (diff <= 3) msgs.push({ icon: Target, text: 'Distribuição par/ímpar aceitável', tipo: 'neutral' });
    else msgs.push({ icon: Target, text: 'Desequilíbrio par/ímpar detectado', tipo: 'warn' });

    // Soma
    if (parametros.soma >= 95 && parametros.soma <= 120) msgs.push({ icon: TrendingUp, text: `Soma ${parametros.soma} dentro da faixa ideal`, tipo: 'good' });
    else if (parametros.soma >= 85 && parametros.soma <= 135) msgs.push({ icon: TrendingUp, text: `Soma ${parametros.soma} na faixa aceitável`, tipo: 'neutral' });
    else msgs.push({ icon: TrendingUp, text: `Soma ${parametros.soma} fora da média histórica (${SOMA_MEDIA})`, tipo: 'warn' });

    // Repetição
    if (ultimoDezenas) {
      const rep = jogo.filter(d => ultimoDezenas.includes(d)).length;
      if (rep >= 7 && rep <= 10) msgs.push({ icon: Repeat, text: `${rep} dezenas repetidas (padrão histórico)`, tipo: 'good' });
      else msgs.push({ icon: Repeat, text: `${rep} dezenas repetidas do concurso anterior`, tipo: 'neutral' });
    }

    // Primos
    if (parametros.primos >= 4 && parametros.primos <= 7) msgs.push({ icon: Shield, text: `${parametros.primos} primos (distribuição equilibrada)`, tipo: 'good' });
    
    return msgs;
  }, [parametros, jogo, ultimoDezenas]);

  const gerarMelhorJogo = useCallback(async () => {
    if (!temperatura) return;
    setIsGenerating(true);
    setJogo(null);
    setShowDetails(false);
    setSavedId(null);
    setBacktest(null);

    let msgIdx = 0;
    setLoadingMsg(LOADING_MESSAGES[0]);
    const msgInterval = setInterval(() => {
      msgIdx = (msgIdx + 1) % LOADING_MESSAGES.length;
      setLoadingMsg(LOADING_MESSAGES[msgIdx]);
    }, 600);

    await new Promise(r => setTimeout(r, 100));

    // Calibrate strategies chronologically; keep holdout outcomes out of selection.
    try {
    const { jogo: bestGame, backtest: bt, estrategia: estrat, estatisticasEstrategias } = gerarMelhorJogoComBacktest(
      temperatura,
      resultados,
      atrasos,
      FILTROS_PADRAO,
      {
        correlacoes,
        repeticaoStats,
        ultimoConcursoDezenas: ultimoDezenas,
        iteracoes: 500,
        janelaBacktest: 20,
      }
    );

    clearInterval(msgInterval);
    setJogo(bestGame);
    setBacktest(bt);
    setEstrategia(estrat);
    setEstatEstrategias(estatisticasEstrategias);
    setIsGenerating(false);

    const premiosDesc = [
      bt.premios13Plus > 0 && `${bt.premios13Plus}x 13+`,
      bt.premios12Plus > 0 && `${bt.premios12Plus}x 12+`,
      bt.premios11Plus > 0 && `${bt.premios11Plus}x 11+`,
    ].filter(Boolean).join(' • ');

    toast({
      title: `🎯 Estratégia selecionada: ${estrat}`,
      description: `Avaliação independente (${bt.amostra} concursos): média ${bt.media.toFixed(1)}, máx ${bt.max} acertos${premiosDesc ? ` • ${premiosDesc}` : ''}`,
    });

    if (bestGame) {
      const finalScore = calcularScoreConfianca(bestGame, FILTROS_PADRAO, temperatura, correlacoes, repeticaoStats, ultimoDezenas);
      const vh = analisarVisaoHumana(bestGame);
      const alvo = proximoConcurso ?? (resultados[0]?.concurso ? resultados[0].concurso + 1 : 0);
      if (alvo > 0) {
        adicionarRecomendacao({
          dezenas: bestGame,
          score: finalScore,
          visaoHumanaScore: vh.scoreTotal,
          concursoAlvo: alvo,
        });
      }
    }
    } catch (error) {
      toast({ title: 'Não foi possível gerar', description: error instanceof Error ? error.message : 'Tente novamente.', variant: 'destructive' });
    } finally {
      clearInterval(msgInterval);
      setIsGenerating(false);
    }
  }, [temperatura, correlacoes, repeticaoStats, ultimoDezenas, atrasos, proximoConcurso, resultados, toast]);

  const handleSalvarJogo = useCallback(() => {
    if (!jogo || !score || !parametros) return;
    try {
      const saved = localStorage.getItem('lotofacil-jogos-salvos');
      const list: JogoGerado[] = saved
        ? JSON.parse(saved).map((j: any) => ({ ...j, timestamp: new Date(j.timestamp) }))
        : [];
      const novoJogo: JogoGerado = {
        id: generateId(),
        dezenas: jogo,
        parametros,
        score,
        timestamp: new Date(),
      };
      const updated = [novoJogo, ...list];
      localStorage.setItem('lotofacil-jogos-salvos', JSON.stringify(updated));
      setSavedId(novoJogo.id);
      toast({
        title: '✅ Jogo salvo!',
        description: `Índice ${score.total}/100 — disponível em "Gerador → Jogos Salvos".`,
      });
    } catch (e) {
      toast({ title: 'Erro ao salvar', description: 'Não foi possível salvar o jogo.', variant: 'destructive' });
    }
  }, [jogo, score, parametros, toast]);

  const scoreColor = score ? (score.total >= 75 ? 'text-accent' : score.total >= 55 ? 'text-primary' : score.total >= 35 ? 'text-warning' : 'text-destructive') : '';
  const scoreBg = score ? (score.total >= 75 ? 'bg-accent/20 border-accent/30' : score.total >= 55 ? 'bg-primary/20 border-primary/30' : score.total >= 35 ? 'bg-warning/20 border-warning/30' : 'bg-destructive/20 border-destructive/30') : '';

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
      <Card className="relative overflow-hidden border-2 border-accent/30 bg-gradient-to-br from-accent/5 via-card to-primary/5">
        {/* Glow effect */}
        <div className="absolute inset-0 bg-gradient-to-r from-accent/5 via-transparent to-primary/5 pointer-events-none" />
        
        <CardContent className="relative p-4 md:p-6 space-y-4">
          {/* Title */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-accent/20 flex items-center justify-center">
                <Brain className="w-5 h-5 text-accent" />
              </div>
              <div>
                <h2 className="text-base md:text-lg font-bold text-foreground flex items-center gap-1.5">
                  🎯 Recomendação Inteligente
                </h2>
                <p className="text-[11px] text-muted-foreground">Para o próximo concurso</p>
              </div>
            </div>
            {score && (
              <div className={`flex flex-col items-center px-3 py-1.5 rounded-xl border ${scoreBg}`}>
                <span className="text-[10px] text-muted-foreground">Índice</span>
                <span className={`text-xl font-black font-mono ${scoreColor}`}>{score.total}%</span>
                <Badge variant="outline" className={`text-[9px] ${scoreColor} border-current`}>{rotuloAderencia(score.label)}</Badge>
              </div>
            )}
          </div>

          {/* Generate Button */}
          <Button
            onClick={gerarMelhorJogo}
            disabled={isGenerating || !temperatura}
            size="lg"
            className="w-full h-12 md:h-14 text-sm md:text-base font-bold bg-gradient-to-r from-accent to-primary hover:from-accent/90 hover:to-primary/90 text-accent-foreground shadow-lg shadow-accent/20 transition-all duration-300"
          >
            {isGenerating ? (
              <motion.div className="flex items-center gap-2"
                animate={{ opacity: [0.5, 1, 0.5] }}
                transition={{ repeat: Infinity, duration: 1.5 }}
              >
                <Sparkles className="w-5 h-5 animate-spin" />
                <span>{loadingMsg}</span>
              </motion.div>
            ) : (
              <span className="flex items-center gap-2">
                <Rocket className="w-5 h-5" />
                🚀 GERAR JOGO AGORA
              </span>
            )}
          </Button>

          {/* Generated Game */}
          <AnimatePresence mode="wait">
            {jogo && (
              <motion.div
                key={jogo.join(',')}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="space-y-3"
              >
                {/* Backtest banner */}
                {backtest && (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-accent/10 to-primary/10 border border-accent/30 rounded-lg p-2.5">
                      <div className="flex items-center gap-2">
                        <Brain className="w-4 h-4 text-accent" />
                        <span className="text-[11px] font-semibold text-foreground">Selecionada: {estrategia}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                        <span className="text-muted-foreground">Avaliação independente:</span>
                        <Badge variant="outline" className="text-accent border-accent">⌀ {backtest.media.toFixed(1)}</Badge>
                        <Badge variant="outline" className="text-primary border-primary">Máx {backtest.max}</Badge>
                        {backtest.premios11Plus > 0 && (
                          <Badge variant="outline" className="text-warning border-warning">{backtest.premios11Plus}x 11+</Badge>
                        )}
                        {backtest.premios12Plus > 0 && (
                          <Badge variant="outline" className="text-warning border-warning font-bold">{backtest.premios12Plus}x 12+</Badge>
                        )}
                        {backtest.premios13Plus > 0 && (
                          <Badge className="bg-accent text-accent-foreground font-bold">{backtest.premios13Plus}x 13+ 🏆</Badge>
                        )}
                      </div>
                    </div>
                    <p className="text-[10px] text-muted-foreground">Desempenho histórico de previsões anteriores; não é previsão de acertos deste jogo. Sorteios são aleatórios.</p>
                    {estatEstrategias.length > 0 && (
                      <details className="bg-background/50 border border-border/30 rounded-lg p-2">
                        <summary className="text-[10px] font-semibold text-muted-foreground cursor-pointer hover:text-foreground">
                          🧠 Ranking das {estatEstrategias.length} estratégias — calibração
                        </summary>
                        <div className="mt-2 space-y-1">
                          {estatEstrategias.map((e, i) => (
                            <div key={e.nome} className="flex items-center justify-between text-[10px] py-0.5">
                              <span className="flex items-center gap-1.5">
                                <span className="text-muted-foreground">#{i + 1}</span>
                                <span className={i === 0 ? 'text-accent font-semibold' : 'text-foreground'}>{e.nome}</span>
                              </span>
                              <span className="flex items-center gap-2 text-muted-foreground">
                                <span>índice ⌀ {e.mediaScore.toFixed(1)}</span>
                                <Badge variant="outline" className="text-[9px] h-4">máx {e.melhorAcerto}</Badge>
                              </span>
                            </div>
                          ))}
                        </div>
                      </details>
                    )}
                  </div>
                )}

                {/* Numbers */}
                <div className="bg-background/50 rounded-xl p-3 md:p-4 border border-border/50">
                  <div className="flex flex-wrap justify-center gap-1.5 md:gap-2">
                    <TooltipProvider>
                      {jogo.map((num, i) => {
                        const atraso = atrasos?.get(num) || 0;
                        const isQuente = temperatura?.quentes.includes(num);
                        const isMorno = temperatura?.mornas.includes(num);
                        const status = isQuente ? 'hot' as const : isMorno ? 'warm' as const : 'cold' as const;
                        const freq = temperatura?.frequencias.get(num) || 0;
                        return (
                          <Tooltip key={num}>
                            <TooltipTrigger>
                              <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: i * 0.04 }}
                              >
                                <LotoBall numero={num} size="md" status={status} showAnimation={false} />
                              </motion.div>
                            </TooltipTrigger>
                            <TooltipContent className="text-xs">
                              <p><strong>Dezena {num}</strong></p>
                              <p>Frequência: {freq}x (últimos 15)</p>
                              <p>Atraso: {atraso} concursos</p>
                              <p>Temp: {isQuente ? '🔥 Quente' : isMorno ? '🌤 Morna' : '❄️ Fria'}</p>
                            </TooltipContent>
                          </Tooltip>
                        );
                      })}
                    </TooltipProvider>
                  </div>
                </div>

                {/* Save button */}
                <Button
                  onClick={handleSalvarJogo}
                  disabled={!!savedId}
                  variant={savedId ? 'outline' : 'default'}
                  className="w-full h-10 text-xs md:text-sm font-semibold"
                >
                  {savedId ? (
                    <span className="flex items-center gap-2"><Check className="w-4 h-4" /> Jogo salvo nos Jogos Salvos</span>
                  ) : (
                    <span className="flex items-center gap-2"><Save className="w-4 h-4" /> 💾 Salvar este jogo</span>
                  )}
                </Button>

                {/* Score breakdown mini */}
                {score && (
                  <div className="grid grid-cols-5 gap-1.5 text-center">
                    {[
                      { label: 'Filtros', val: score.filtros, max: 25 },
                      { label: 'Temp', val: score.temperatura, max: 25 },
                      { label: 'Correl', val: score.correlacao, max: 25 },
                      { label: 'Repet', val: score.repeticao, max: 15 },
                      { label: 'Equil', val: score.equilibrio, max: 10 },
                    ].map(item => (
                      <div key={item.label} className="bg-background/50 rounded-lg p-1.5 border border-border/30">
                        <p className="text-[9px] text-muted-foreground">{item.label}</p>
                        <p className="text-xs font-bold text-foreground">{item.val}/{item.max}</p>
                        <Progress value={(item.val / item.max) * 100} className="h-1 mt-0.5" />
                      </div>
                    ))}
                  </div>
                )}

                {/* Interpretações */}
                {interpretacoes.length > 0 && (
                  <div className="space-y-1">
                    {interpretacoes.map((msg, i) => (
                      <div key={i} className="flex items-center gap-2 text-xs">
                        <Zap className={`w-3 h-3 shrink-0 ${msg.tipo === 'good' ? 'text-accent' : msg.tipo === 'warn' ? 'text-warning' : 'text-muted-foreground'}`} />
                        <span className={msg.tipo === 'good' ? 'text-accent' : msg.tipo === 'warn' ? 'text-warning' : 'text-muted-foreground'}>{msg.text}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Toggle details */}
                <button
                  onClick={() => setShowDetails(!showDetails)}
                  className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground mx-auto transition-colors"
                >
                  {showDetails ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                  {showDetails ? 'Ocultar detalhes' : 'Ver análise completa'}
                </button>

                <AnimatePresence>
                  {showDetails && visaoHumana && parametros && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="space-y-2 overflow-hidden"
                    >
                      <div className="bg-background/50 rounded-lg p-3 border border-border/30 space-y-2">
                        <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Visão Humana Expert</p>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-foreground">{visaoHumana.scoreTotal}/100</span>
                          <Badge variant="outline" className="text-[9px]">{<Badge variant="outline" className="text-[9px]">{visaoHumana.veredicto}</Badge>}</Badge>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                          <div>Quadrantes: {visaoHumana.quadrantes.score}/20</div>
                          <div>Terminais: {visaoHumana.terminais.score}/20</div>
                          <div>Lacunas: {visaoHumana.lacunas.score}/25</div>
                          <div>Diagonais: {visaoHumana.diagonais.score}/15</div>
                          <div>Linhas/Col: {visaoHumana.linhasColunas.score}/20</div>
                        </div>
                        {visaoHumana.dicas.length > 0 && (
                          <div className="text-[10px] text-muted-foreground">
                            💡 {visaoHumana.dicas[0]}
                          </div>
                        )}
                      </div>
                      <div className="bg-background/50 rounded-lg p-3 border border-border/30 text-[10px] grid grid-cols-3 gap-2">
                        <div>Pares: {parametros.pares} | Ímp: {parametros.impares}</div>
                        <div>Soma: {parametros.soma}</div>
                        <div>Primos: {parametros.primos}</div>
                        <div>Moldura: {parametros.moldura}</div>
                        <div>Fibonacci: {parametros.fibonaccis}</div>
                        <div>Múlt. 3: {parametros.multiplos3}</div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Explanatory text */}
                <p className="text-[10px] text-muted-foreground text-center leading-relaxed">
                  Este jogo foi gerado com base na análise estatística dos últimos concursos, priorizando equilíbrio e padrões de maior recorrência.
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Empty state */}
          {!jogo && !isGenerating && (
            <div className="text-center py-4 text-xs text-muted-foreground">
              <Sparkles className="w-8 h-8 mx-auto mb-2 text-accent/30" />
              <p>Clique no botão acima para gerar sua recomendação inteligente</p>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
