import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Play, 
  RotateCcw, 
  TrendingUp, 
  Trophy, 
  Target,
  Zap,
  BarChart3,
  History,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { LotoGrid, LotoBall } from '@/components/LotoBall';
import { StatCard, MiniStat } from '@/components/StatCard';
import { useLotofacil } from '@/hooks/useLotofacil';
import { 
  calcularAcertos, 
  gerarJogoInteligente, 
  analisarTemperatura,
  calcularParametros,
} from '@/lib/lotofacil-utils';
import { FiltrosGeracao, FILTROS_PADRAO, Concurso } from '@/types/lotofacil';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

interface ResultadoSimulacao {
  concurso: number;
  data: string;
  acertos: number;
  dezenasSorteadas: number[];
  dezenasAcertadas: number[];
}

interface EstatisticasSimulacao {
  total: number;
  media: number;
  maximo: number;
  minimo: number;
  distribuicao: Record<number, number>;
  premios: {
    faixa: number;
    quantidade: number;
  }[];
}

type EstrategiaTipo = 'manual' | 'ia' | 'quentes' | 'frias' | 'equilibrada';

export function SimuladorEstrategias() {
  const { resultados, temperatura, isLoading, getNumeroStatus } = useLotofacil();
  const { toast } = useToast();

  const [estrategia, setEstrategia] = useState<EstrategiaTipo>('manual');
  const [jogoSimulado, setJogoSimulado] = useState<number[]>([]);
  const [qtdConcursos, setQtdConcursos] = useState(50);
  const [resultadosSimulacao, setResultadosSimulacao] = useState<ResultadoSimulacao[]>([]);
  const [isSimulating, setIsSimulating] = useState(false);
  const [filtros, setFiltros] = useState<FiltrosGeracao>(FILTROS_PADRAO);

  // Calculate simulation statistics
  const estatisticas = useMemo<EstatisticasSimulacao | null>(() => {
    if (resultadosSimulacao.length === 0) return null;

    const acertos = resultadosSimulacao.map(r => r.acertos);
    const distribuicao: Record<number, number> = {};
    
    for (let i = 0; i <= 15; i++) {
      distribuicao[i] = acertos.filter(a => a === i).length;
    }

    const premios = [
      { faixa: 15, quantidade: distribuicao[15] || 0 },
      { faixa: 14, quantidade: distribuicao[14] || 0 },
      { faixa: 13, quantidade: distribuicao[13] || 0 },
      { faixa: 12, quantidade: distribuicao[12] || 0 },
      { faixa: 11, quantidade: distribuicao[11] || 0 },
    ];

    return {
      total: resultadosSimulacao.length,
      media: acertos.reduce((a, b) => a + b, 0) / acertos.length,
      maximo: Math.max(...acertos),
      minimo: Math.min(...acertos),
      distribuicao,
      premios,
    };
  }, [resultadosSimulacao]);

  const handleToggleNumero = (numero: number) => {
    if (jogoSimulado.includes(numero)) {
      setJogoSimulado(prev => prev.filter(n => n !== numero));
    } else if (jogoSimulado.length < 15) {
      setJogoSimulado(prev => [...prev, numero].sort((a, b) => a - b));
    }
  };

  const gerarJogoEstrategia = (tipo: EstrategiaTipo): number[] => {
    if (!temperatura) return [];

    switch (tipo) {
      case 'quentes':
        // Use only hot numbers
        const quentes = [...temperatura.quentes].slice(0, 15);
        while (quentes.length < 15) {
          const num = temperatura.mornas[quentes.length - 10];
          if (num && !quentes.includes(num)) quentes.push(num);
        }
        return quentes.sort((a, b) => a - b);

      case 'frias':
        // Use cold and warm numbers
        const frias = [...temperatura.frias, ...temperatura.mornas].slice(0, 15);
        return frias.sort((a, b) => a - b);

      case 'equilibrada':
        // Balance hot, warm, cold
        const equilibrada: number[] = [];
        const qtdQuentes = 6;
        const qtdMornas = 5;
        const qtdFrias = 4;
        
        temperatura.quentes.slice(0, qtdQuentes).forEach(n => equilibrada.push(n));
        temperatura.mornas.slice(0, qtdMornas).forEach(n => {
          if (!equilibrada.includes(n)) equilibrada.push(n);
        });
        temperatura.frias.slice(0, qtdFrias).forEach(n => {
          if (!equilibrada.includes(n)) equilibrada.push(n);
        });
        
        // Fill remaining
        for (let i = 1; i <= 25 && equilibrada.length < 15; i++) {
          if (!equilibrada.includes(i)) equilibrada.push(i);
        }
        
        return equilibrada.slice(0, 15).sort((a, b) => a - b);

      case 'ia':
        return gerarJogoInteligente(temperatura, filtros, 15, []);

      default:
        return jogoSimulado;
    }
  };

  const aplicarEstrategia = (tipo: EstrategiaTipo) => {
    setEstrategia(tipo);
    if (tipo !== 'manual') {
      const jogo = gerarJogoEstrategia(tipo);
      setJogoSimulado(jogo);
    }
  };

  const executarSimulacao = () => {
    if (jogoSimulado.length !== 15) {
      toast({
        title: 'Erro',
        description: 'Selecione exatamente 15 dezenas para simular',
        variant: 'destructive',
      });
      return;
    }

    setIsSimulating(true);

    // Simulate against the last X contests
    const concursosParaSimular = resultados.slice(0, qtdConcursos);
    
    setTimeout(() => {
      const resultados: ResultadoSimulacao[] = concursosParaSimular.map(concurso => {
        const dezenasSorteadas = concurso.dezenas.map(d => parseInt(d));
        const acertos = calcularAcertos(jogoSimulado, dezenasSorteadas);
        const dezenasAcertadas = jogoSimulado.filter(n => dezenasSorteadas.includes(n));

        return {
          concurso: concurso.concurso,
          data: concurso.data,
          acertos,
          dezenasSorteadas,
          dezenasAcertadas,
        };
      });

      setResultadosSimulacao(resultados);
      setIsSimulating(false);

      toast({
        title: 'Simulação concluída!',
        description: `Testado contra ${resultados.length} concursos`,
      });
    }, 500);
  };

  const limparSimulacao = () => {
    setJogoSimulado([]);
    setResultadosSimulacao([]);
    setEstrategia('manual');
  };

  const estrategias: { id: EstrategiaTipo; label: string; desc: string; icon: typeof Sparkles }[] = [
    { id: 'manual', label: 'Manual', desc: 'Escolha suas dezenas', icon: Target },
    { id: 'ia', label: 'Motor', desc: 'Motor estatístico', icon: Sparkles },
    { id: 'quentes', label: 'Quentes', desc: 'Dezenas mais frequentes', icon: TrendingUp },
    { id: 'frias', label: 'Frias', desc: 'Dezenas menos frequentes', icon: History },
    { id: 'equilibrada', label: 'Equilibrada', desc: 'Mix de todas', icon: BarChart3 },
  ];

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl md:text-2xl font-bold text-foreground flex items-center gap-2">
          <Play className="w-5 h-5 md:w-6 md:h-6 text-accent" />
          Simulador de Estratégias
        </h2>
        <p className="text-sm text-muted-foreground">
          Teste como uma estratégia performaria
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
        {/* Left: Strategy Selection & Game */}
        <div className="lg:col-span-2 space-y-3 md:space-y-4">
          {/* Strategy Selection */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Escolha a Estratégia</CardTitle>
            </CardHeader>
            <CardContent className="p-3 md:p-6">
              <div className="grid grid-cols-3 md:grid-cols-5 gap-1.5 md:gap-2">
                {estrategias.map((est) => {
                  const Icon = est.icon;
                  const isActive = estrategia === est.id;
                  
                  return (
                    <Button
                      key={est.id}
                      variant={isActive ? 'default' : 'outline'}
                      className={cn(
                        'h-auto py-2 md:py-3 flex flex-col items-center gap-0.5 md:gap-1',
                        isActive && 'bg-primary'
                      )}
                      onClick={() => aplicarEstrategia(est.id)}
                    >
                      <Icon className="w-4 h-4 md:w-5 md:h-5" />
                      <span className="text-[10px] md:text-xs font-semibold">{est.label}</span>
                      <span className="text-[8px] md:text-[10px] opacity-70 hidden sm:block">{est.desc}</span>
                    </Button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Game Grid */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center justify-between">
                <span>Jogo para Simulação</span>
                <span className={cn(
                  "font-mono",
                  jogoSimulado.length === 15 ? "text-accent" : "text-muted-foreground"
                )}>
                  {jogoSimulado.length}/15
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <LotoGrid
                selectedNumbers={jogoSimulado}
                onNumberClick={handleToggleNumero}
                getStatus={getNumeroStatus}
                maxSelections={15}
                size="lg"
                disabled={estrategia !== 'manual'}
              />

              {/* Current Selection */}
              {jogoSimulado.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-4 p-3 bg-muted/30 rounded-lg"
                >
                  <div className="text-xs text-muted-foreground mb-2">Jogo selecionado:</div>
                  <div className="flex flex-wrap gap-1">
                    {jogoSimulado.map((num) => (
                      <span key={num} className="font-mono text-sm font-bold text-accent">
                        {String(num).padStart(2, '0')}
                      </span>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* Simulation Settings */}
              <div className="mt-4 p-4 border border-border rounded-lg">
                <div className="flex items-center justify-between mb-4">
                  <Label>Quantidade de concursos para simular:</Label>
                  <span className="font-mono font-bold text-primary">{qtdConcursos}</span>
                </div>
                <Slider
                  value={[qtdConcursos]}
                  min={10}
                  max={Math.min(500, resultados.length)}
                  step={10}
                  onValueChange={([value]) => setQtdConcursos(value)}
                />
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 mt-4">
                <Button
                  className="flex-1 bg-accent text-accent-foreground hover:bg-accent/90"
                  onClick={executarSimulacao}
                  disabled={isSimulating || jogoSimulado.length !== 15}
                >
                  {isSimulating ? (
                    <RotateCcw className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Play className="w-4 h-4 mr-2" />
                  )}
                  Simular
                </Button>
                <Button
                  variant="outline"
                  onClick={limparSimulacao}
                >
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Limpar
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right: Results */}
        <div className="space-y-4">
          {/* Stats Summary */}
          {estatisticas && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              <Card className="border-accent/50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-accent" />
                    Resultado da Simulação
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-muted/30 rounded-lg p-3 text-center">
                      <div className="text-xs text-muted-foreground">Média de Acertos</div>
                      <div className="text-2xl font-bold font-mono text-accent">
                        {estatisticas.media.toFixed(1)}
                      </div>
                    </div>
                    <div className="bg-muted/30 rounded-lg p-3 text-center">
                      <div className="text-xs text-muted-foreground">Máximo</div>
                      <div className="text-2xl font-bold font-mono text-primary">
                        {estatisticas.maximo}
                      </div>
                    </div>
                    <div className="bg-muted/30 rounded-lg p-3 text-center">
                      <div className="text-xs text-muted-foreground">Mínimo</div>
                      <div className="text-2xl font-bold font-mono">
                        {estatisticas.minimo}
                      </div>
                    </div>
                    <div className="bg-muted/30 rounded-lg p-3 text-center">
                      <div className="text-xs text-muted-foreground">Concursos</div>
                      <div className="text-2xl font-bold font-mono">
                        {estatisticas.total}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Prize Breakdown */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Premiações</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {estatisticas.premios.map((premio) => {
                      const percent = (premio.quantidade / estatisticas.total) * 100;
                      return (
                        <div key={premio.faixa} className="space-y-1">
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">
                              {premio.faixa} acertos
                            </span>
                            <span className={cn(
                              "font-mono font-bold",
                              premio.quantidade > 0 && premio.faixa >= 11 ? "text-accent" : ""
                            )}>
                              {premio.quantidade}x
                            </span>
                          </div>
                          <div className="h-2 bg-muted rounded-full overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${percent}%` }}
                              transition={{ duration: 0.5 }}
                              className={cn(
                                "h-full rounded-full",
                                premio.faixa >= 14 ? "bg-accent" :
                                premio.faixa >= 12 ? "bg-warning" :
                                premio.faixa >= 11 ? "bg-primary" : "bg-muted-foreground"
                              )}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>

              {/* Distribution Chart */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Distribuição de Acertos</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-end gap-1 h-32">
                    {Array.from({ length: 16 }, (_, i) => {
                      const count = estatisticas.distribuicao[i] || 0;
                      const maxCount = Math.max(...Object.values(estatisticas.distribuicao));
                      const height = maxCount > 0 ? (count / maxCount) * 100 : 0;
                      
                      return (
                        <div key={i} className="flex-1 flex flex-col items-center gap-1">
                          <span className="text-[8px] text-muted-foreground font-mono">
                            {count > 0 && count}
                          </span>
                          <motion.div
                            initial={{ height: 0 }}
                            animate={{ height: `${height}%` }}
                            transition={{ duration: 0.5, delay: i * 0.02 }}
                            className={cn(
                              "w-full rounded-t min-h-[2px]",
                              i >= 14 ? "bg-accent" :
                              i >= 12 ? "bg-warning" :
                              i >= 11 ? "bg-primary" : "bg-muted-foreground/50"
                            )}
                          />
                          <span className="text-[8px] text-muted-foreground font-mono">
                            {i}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {!estatisticas && (
            <Card>
              <CardContent className="py-12 text-center">
                <Play className="w-12 h-12 mx-auto mb-4 text-muted-foreground/30" />
                <p className="text-muted-foreground">
                  Selecione uma estratégia e clique em "Simular" para ver os resultados
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Detailed Results */}
      {resultadosSimulacao.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Detalhamento por Concurso</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="max-h-96 overflow-y-auto space-y-2">
              <AnimatePresence>
                {resultadosSimulacao.slice(0, 20).map((resultado, index) => (
                  <motion.div
                    key={resultado.concurso}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.03 }}
                    className={cn(
                      "p-3 rounded-lg border flex items-center justify-between",
                      resultado.acertos >= 14 ? "bg-accent/10 border-accent/30" :
                      resultado.acertos >= 12 ? "bg-warning/10 border-warning/30" :
                      resultado.acertos >= 11 ? "bg-primary/10 border-primary/30" :
                      "bg-muted/30 border-border"
                    )}
                  >
                    <div className="flex items-center gap-4">
                      <div className="text-center">
                        <div className="text-xs text-muted-foreground">Concurso</div>
                        <div className="font-mono font-bold">{resultado.concurso}</div>
                      </div>
                      <div className="text-xs text-muted-foreground">{resultado.data}</div>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <div className="flex gap-1">
                        {resultado.dezenasAcertadas.slice(0, 8).map((num) => (
                          <LotoBall
                            key={num}
                            numero={num}
                            status="selected"
                            size="sm"
                            showAnimation={false}
                          />
                        ))}
                        {resultado.dezenasAcertadas.length > 8 && (
                          <span className="text-xs text-muted-foreground self-center">
                            +{resultado.dezenasAcertadas.length - 8}
                          </span>
                        )}
                      </div>
                      <div className={cn(
                        "w-12 h-12 rounded-full flex flex-col items-center justify-center font-mono font-bold",
                        resultado.acertos >= 14 ? "bg-accent text-accent-foreground" :
                        resultado.acertos >= 12 ? "bg-warning text-warning-foreground" :
                        resultado.acertos >= 11 ? "bg-primary text-primary-foreground" :
                        "bg-muted text-muted-foreground"
                      )}>
                        <span className="text-lg">{resultado.acertos}</span>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
              {resultadosSimulacao.length > 20 && (
                <p className="text-center text-sm text-muted-foreground py-2">
                  Mostrando 20 de {resultadosSimulacao.length} resultados
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
