import { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RefreshCw, Wifi, WifiOff, TrendingUp, Activity, Target, Calendar, Trophy, Clock, Bell, Repeat, Radar, ThumbsUp, ThumbsDown, AlertTriangle, Eye, BarChart3 } from 'lucide-react';
import { toast } from 'sonner';
import { formatCurrency } from '@/lib/lotofacil-utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useLotofacil } from '@/hooks/useLotofacil';
import { ConcursoCard } from '@/components/ConcursoCard';
import { CicloCard } from '@/components/CicloCard';
import { StatCard } from '@/components/StatCard';
import { FrequencyChart, HeatMap } from '@/components/FrequencyChart';
import { LotoBall } from '@/components/LotoBall';
import { RecomendacaoInteligente } from '@/components/RecomendacaoInteligente';
import { InsightsInteligentes } from '@/components/InsightsInteligentes';
import { calcularParametros } from '@/lib/lotofacil-utils';
import { NUMEROS_MOLDURA, SOMA_MEDIA } from '@/types/lotofacil';

export function Dashboard() {
  const {
    ultimoConcurso,
    resultados,
    ciclo,
    temperatura,
    atrasos,
    isLoading,
    isError,
    refetch,
  } = useLotofacil();

  const dezenas = ultimoConcurso?.dezenas.map(d => parseInt(d)) || [];
  const parametros = dezenas.length > 0 ? calcularParametros(dezenas) : null;

  // Modo Simples / Avançado
  const [modoSimples, setModoSimples] = useState(true);

  // Detectar atraso na atualização da API
  const apiAtrasada = useMemo(() => {
    if (!ultimoConcurso?.dataProximoConcurso) return false;
    const parts = ultimoConcurso.dataProximoConcurso.split('/');
    if (parts.length !== 3) return false;
    const [day, month, year] = parts;
    const dataSorteio = new Date(parseInt(year), parseInt(month) - 1, parseInt(day), 21, 0, 0);
    const agora = new Date();
    const diffHoras = (agora.getTime() - dataSorteio.getTime()) / (1000 * 60 * 60);
    return diffHoras > 3;
  }, [ultimoConcurso?.dataProximoConcurso]);

  // Repetidos do último concurso
  const repetidos = useMemo(() => {
    if (!resultados || resultados.length < 2) return null;
    const ultimo = resultados[0].dezenas.map(d => parseInt(d));
    const penultimo = resultados[1].dezenas.map(d => parseInt(d));
    const rep = ultimo.filter(d => penultimo.includes(d));
    const novos = ultimo.filter(d => !penultimo.includes(d));
    return { repetidas: rep.sort((a, b) => a - b), novas: novos.sort((a, b) => a - b), total: rep.length };
  }, [resultados]);

  // Radar do próximo concurso
  const radar = useMemo(() => {
    if (!temperatura || !atrasos || atrasos.size === 0) return null;
    const scores: { numero: number; score: number; freq: number; atraso: number; temp: string }[] = [];
    for (let n = 1; n <= 25; n++) {
      let score = 0;
      const freq = temperatura.frequencias.get(n) || 0;
      const atraso = atrasos.get(n) || 0;
      let temp = 'fria';
      if (temperatura.quentes.includes(n)) { score += 30; temp = 'quente'; }
      else if (temperatura.mornas.includes(n)) { score += 15; temp = 'morna'; }
      else score += 5;
      score += Math.min(freq * 2, 20);
      if (atraso >= 5) score += 15;
      else if (atraso >= 3) score += 10;
      else if (atraso >= 1) score += 5;
      if (ciclo && ciclo.dezenasFaltantes.includes(n)) score += 10;
      if (dezenas.includes(n)) score += 5;
      scores.push({ numero: n, score, freq, atraso, temp });
    }
    scores.sort((a, b) => b.score - a.score);
    return {
      maisProvaveis: scores.slice(0, 8),
      menosProvaveis: scores.slice(-8).reverse(),
    };
  }, [temperatura, atrasos, ciclo, dezenas]);

  // Interpretações automáticas para stat cards
  const statInterpretacoes = useMemo(() => {
    if (!parametros) return { parImpar: '', soma: '', moldura: '', primos: '' };
    const diff = Math.abs(parametros.pares - parametros.impares);
    const parImpar = diff <= 1 ? '✅ Equilibrado (ideal)' : diff <= 3 ? '⚠️ Aceitável' : '❌ Desequilibrado';
    const soma = Math.abs(parametros.soma - SOMA_MEDIA) <= 10 ? '✅ Dentro da média' : parametros.soma > SOMA_MEDIA ? '⬆️ Acima da média' : '⬇️ Abaixo da média';
    const moldura = parametros.moldura >= 7 && parametros.moldura <= 10 ? '✅ Distribuição ideal' : '⚠️ Fora do padrão';
    const primos = parametros.primos >= 4 && parametros.primos <= 7 ? '✅ Equilibrado' : '⚠️ Concentração atípica';
    return { parImpar, soma, moldura, primos };
  }, [parametros]);

  // Countdown timer
  const [countdown, setCountdown] = useState({ dias: 0, horas: 0, minutos: 0, segundos: 0, expirado: true });
  const [showExpiredFlash, setShowExpiredFlash] = useState(false);
  const hasNotified = useRef(false);

  useEffect(() => {
    if (!ultimoConcurso?.dataProximoConcurso) return;
    function parseDate(dateStr: string): Date | null {
      const parts = dateStr.split('/');
      if (parts.length === 3) {
        const [day, month, year] = parts;
        return new Date(parseInt(year), parseInt(month) - 1, parseInt(day), 21, 0, 0);
      }
      return null;
    }
    const targetDate = parseDate(ultimoConcurso.dataProximoConcurso!);
    if (!targetDate) return;
    function calcCountdown() {
      const now = new Date();
      const diff = targetDate!.getTime() - now.getTime();
      if (diff <= 0) {
        setCountdown({ dias: 0, horas: 0, minutos: 0, segundos: 0, expirado: true });
        if (!hasNotified.current) {
          hasNotified.current = true;
          setShowExpiredFlash(true);
          toast('🎰 Sorteio em andamento!', {
            description: `O concurso ${ultimoConcurso?.proximoConcurso} pode estar sendo sorteado agora!`,
            duration: 10000,
            icon: '🍀',
          });
          setTimeout(() => setShowExpiredFlash(false), 5000);
        }
        return;
      }
      setCountdown({
        dias: Math.floor(diff / (1000 * 60 * 60 * 24)),
        horas: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutos: Math.floor((diff / (1000 * 60)) % 60),
        segundos: Math.floor((diff / 1000) % 60),
        expirado: false,
      });
    }
    calcCountdown();
    const interval = setInterval(calcCountdown, 1000);
    hasNotified.current = false;
    return () => clearInterval(interval);
  }, [ultimoConcurso?.dataProximoConcurso]);

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Header with mode toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-foreground">Dashboard</h2>
          <p className="text-sm text-muted-foreground">
            {modoSimples ? 'Assistente inteligente de decisão' : 'Painel analítico completo'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* Mode toggle */}
          <div className="flex items-center bg-muted/50 rounded-lg p-0.5 border border-border/50">
            <button
              onClick={() => setModoSimples(true)}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium transition-all ${modoSimples ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Simples</span>
            </button>
            <button
              onClick={() => setModoSimples(false)}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium transition-all ${!modoSimples ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Avançado</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 text-xs md:text-sm">
            {isLoading ? (
              <Activity className="w-3.5 h-3.5 text-warning animate-pulse" />
            ) : isError ? (
              <WifiOff className="w-3.5 h-3.5 text-destructive" />
            ) : (
              <Wifi className="w-3.5 h-3.5 text-accent" />
            )}
            <span className="text-muted-foreground hidden sm:inline">
              {isLoading ? 'Atualizando...' : isError ? 'Offline' : 'Online'}
            </span>
          </div>
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isLoading} className="h-8 text-xs">
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Atualizar</span>
          </Button>
        </div>
      </div>

      {/* Próximo Concurso */}
      {ultimoConcurso?.dataProximoConcurso && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-card rounded-xl border border-border p-3 md:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-accent/20 flex items-center justify-center">
              <Calendar className="w-4 h-4 text-accent" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Próximo Concurso</p>
              <p className="text-sm font-bold text-foreground">
                Concurso {ultimoConcurso.proximoConcurso} — {ultimoConcurso.dataProximoConcurso}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {!countdown.expirado && (
              <div className="flex items-center gap-1.5 bg-primary/10 border border-primary/20 rounded-lg px-2.5 py-1.5">
                <Clock className="w-3.5 h-3.5 text-primary" />
                <div className="flex items-center gap-1 text-xs font-mono font-bold text-primary">
                  {countdown.dias > 0 && <span>{countdown.dias}d</span>}
                  <span>{String(countdown.horas).padStart(2, '0')}h</span>
                  <span>{String(countdown.minutos).padStart(2, '0')}m</span>
                  <span>{String(countdown.segundos).padStart(2, '0')}s</span>
                </div>
              </div>
            )}
            <AnimatePresence>
              {showExpiredFlash && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  className="flex items-center gap-1.5 bg-accent/20 border border-accent/40 rounded-lg px-2.5 py-1.5"
                >
                  <Bell className="w-3.5 h-3.5 text-accent animate-bounce" />
                  <span className="text-xs font-bold text-accent">SORTEIO AGORA!</span>
                </motion.div>
              )}
            </AnimatePresence>
            {ultimoConcurso.acumulou && (
              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-destructive/20 text-destructive border border-destructive/30 animate-pulse">
                ACUMULOU!
              </span>
            )}

            {(ultimoConcurso.valorEstimadoProximoConcurso ?? 0) > 0 && (
              <div className="flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-warning" />
                <span className={`text-sm md:text-base font-bold ${ultimoConcurso.acumulou ? 'text-destructive' : 'text-warning'}`}>
                  {formatCurrency(ultimoConcurso.valorEstimadoProximoConcurso!)}
                </span>
              </div>
            )}
          </div>
        </motion.div>
      )}

      {/* Aviso de API atrasada */}
      {apiAtrasada && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-warning/10 border border-warning/30 rounded-xl p-3 md:p-4 flex items-start gap-3"
        >
          <AlertTriangle className="w-5 h-5 text-warning shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-warning">Resultado pendente</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              O concurso {ultimoConcurso?.proximoConcurso} já deveria ter sido sorteado, mas a API externa ainda não atualizou o resultado.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isLoading} className="h-7 text-xs border-warning/30 text-warning hover:bg-warning/10 shrink-0">
            <RefreshCw className={`w-3 h-3 mr-1 ${isLoading ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>
        </motion.div>
      )}


      {/* ===== RECOMENDAÇÃO INTELIGENTE (DESTAQUE PRINCIPAL) ===== */}
      <RecomendacaoInteligente
        temperatura={temperatura}
        resultados={resultados || []}
        atrasos={atrasos}
        ciclo={ciclo}
        proximoConcurso={ultimoConcurso?.proximoConcurso ?? (ultimoConcurso?.concurso ? ultimoConcurso.concurso + 1 : undefined)}
      />

      {/* ===== INSIGHTS INTELIGENTES ===== */}
      <InsightsInteligentes
        temperatura={temperatura}
        resultados={resultados || []}
        atrasos={atrasos}
        ciclo={ciclo}
      />

      {/* ===== MODO AVANÇADO: tudo abaixo ===== */}
      <AnimatePresence>
        {!modoSimples && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-4 md:space-y-6 overflow-hidden"
          >
            {/* Stats Row with interpretations */}
            {parametros && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="grid grid-cols-2 lg:grid-cols-4 gap-2 md:gap-4"
              >
                <StatCard title="Pares / Ímpares" value={`${parametros.pares}P / ${parametros.impares}Í`} icon={Target} variant="default" subtitle={statInterpretacoes.parImpar} />
                <StatCard title="Soma" value={parametros.soma} subtitle={statInterpretacoes.soma} icon={TrendingUp} variant="primary" />
                <StatCard title="Moldura" value={parametros.moldura} subtitle={statInterpretacoes.moldura} variant="accent" />
                <StatCard title="Primos" value={parametros.primos} subtitle={statInterpretacoes.primos} variant="warning" />
              </motion.div>
            )}

            {/* Repetidos + Radar */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {repetidos && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                  <Card className="h-full">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <Repeat className="w-4 h-4 text-primary" />
                        Repetidos do Último Concurso
                        <Badge variant="secondary" className="ml-auto text-[10px]">{repetidos.total} repetidas</Badge>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div>
                          <p className="text-[10px] text-muted-foreground mb-1.5 uppercase tracking-wider">Dezenas que repetiram ({repetidos.repetidas.length})</p>
                          <div className="flex flex-wrap gap-1.5">
                            {repetidos.repetidas.map(num => (
                              <LotoBall key={num} numero={num} size="sm" status="hot" showAnimation={false} />
                            ))}
                          </div>
                        </div>
                        <div>
                          <p className="text-[10px] text-muted-foreground mb-1.5 uppercase tracking-wider">Dezenas novas ({repetidos.novas.length})</p>
                          <div className="flex flex-wrap gap-1.5">
                            {repetidos.novas.map(num => (
                              <LotoBall key={num} numero={num} size="sm" status="cold" showAnimation={false} />
                            ))}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              )}

              {/* Radar Enhanced with tooltips */}
              {radar && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                  <Card className="h-full">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <Radar className="w-4 h-4 text-accent" />
                        Radar do Próximo Concurso
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <TooltipProvider>
                        <div className="space-y-4">
                          <div className="space-y-2">
                            <div className="flex items-center gap-1.5">
                              <ThumbsUp className="w-3.5 h-3.5 text-accent" />
                              <p className="text-xs font-semibold text-accent">Mais bem pontuadas</p>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {radar.maisProvaveis.map(({ numero, score, freq, atraso, temp }) => (
                                <Tooltip key={numero}>
                                  <TooltipTrigger>
                                    <div className="relative">
                                      <LotoBall numero={numero} size="sm" status="hot" showAnimation={false} />
                                      <span className="absolute -bottom-1 -right-1 text-[8px] font-mono font-bold bg-accent text-accent-foreground rounded-full w-3.5 h-3.5 flex items-center justify-center">{score}</span>
                                    </div>
                                  </TooltipTrigger>
                                  <TooltipContent className="text-xs">
                                    <p><strong>Dezena {numero}</strong> — Score: {score}</p>
                                    <p>Frequência: {freq}x | Atraso: {atraso}</p>
                                    <p>Temperatura: {temp === 'quente' ? '🔥 Quente' : temp === 'morna' ? '🌤 Morna' : '❄️ Fria'}</p>
                                  </TooltipContent>
                                </Tooltip>
                              ))}
                            </div>
                          </div>
                          <div className="space-y-2">
                            <div className="flex items-center gap-1.5">
                              <ThumbsDown className="w-3.5 h-3.5 text-destructive" />
                              <p className="text-xs font-semibold text-destructive">Menos pontuadas</p>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {radar.menosProvaveis.map(({ numero, score, freq, atraso, temp }) => (
                                <Tooltip key={numero}>
                                  <TooltipTrigger>
                                    <div className="relative">
                                      <LotoBall numero={numero} size="sm" status="cold" showAnimation={false} />
                                      <span className="absolute -bottom-1 -right-1 text-[8px] font-mono font-bold bg-muted text-muted-foreground rounded-full w-3.5 h-3.5 flex items-center justify-center">{score}</span>
                                    </div>
                                  </TooltipTrigger>
                                  <TooltipContent className="text-xs">
                                    <p><strong>Dezena {numero}</strong> — Score: {score}</p>
                                    <p>Frequência: {freq}x | Atraso: {atraso}</p>
                                    <p>Temperatura: {temp === 'quente' ? '🔥 Quente' : temp === 'morna' ? '🌤 Morna' : '❄️ Fria'}</p>
                                  </TooltipContent>
                                </Tooltip>
                              ))}
                            </div>
                          </div>
                          <p className="text-[10px] text-muted-foreground">
                            Pontuação individual baseada em frequência, temperatura, atraso e ciclo. Passe o mouse para detalhes.
                          </p>
                        </div>
                      </TooltipProvider>
                    </CardContent>
                  </Card>
                </motion.div>
              )}
            </div>

            {/* Main Content */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6 items-start">
              <div className="lg:col-span-2 space-y-4 md:space-y-6">
                <ConcursoCard concurso={ultimoConcurso} isLoading={isLoading} onRefresh={() => refetch()} />
                <div className="hidden md:block">
                  <FrequencyChart temperatura={temperatura} isLoading={isLoading} height={250} />
                </div>
              </div>
              <div className="space-y-4 md:space-y-6">
                <CicloCard ciclo={ciclo} isLoading={isLoading} />
                <div className="hidden sm:block">
                  <HeatMap atrasos={atrasos} isLoading={isLoading} />
                </div>
              </div>
            </div>

            <div className="md:hidden">
              <FrequencyChart temperatura={temperatura} isLoading={isLoading} height={180} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modo simples: mostrar resumo compacto dos dados */}
      {modoSimples && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center">
          <button
            onClick={() => setModoSimples(false)}
            className="text-xs text-muted-foreground hover:text-primary transition-colors underline underline-offset-2"
          >
            Ver painel analítico completo →
          </button>
        </motion.div>
      )}
    </div>
  );
}
