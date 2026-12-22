import { useState, useMemo, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Filter, Brain } from 'lucide-react';
import { exportarJogosSalvosPDF, exportarJogoIndividualPDF } from '@/lib/gerador-pdf';
import { PainelFiltros } from '@/components/gerador/PainelFiltros';
import { ListaJogosSalvos } from '@/components/gerador/ListaJogosSalvos';
import { ScoreConfiancaPanel } from '@/components/gerador/ScoreConfiancaPanel';
import { ExpertAutoPanel } from '@/components/gerador/ExpertAutoPanel';
import { VisaoHumanaPanel } from '@/components/gerador/VisaoHumanaPanel';
import { ParametrosJogoPanel } from '@/components/gerador/ParametrosJogoPanel';
import { SeletorDezenas } from '@/components/gerador/SeletorDezenas';
import { PainelGeracao } from '@/components/gerador/PainelGeracao';
import { Button } from '@/components/ui/button';
import { useLotofacil } from '@/hooks/useLotofacil';
import { 
  gerarJogoInteligente, 
  gerarMelhorJogoComBacktest,
  calcularParametros, 
  calcularScoreConfianca,
  calcularAcertos,
  generateId,
  formatCurrency,
  rotuloAderencia,
} from '@/lib/lotofacil-utils';
import { calcularCorrelacaoPares, calcularRepeticaoStats } from '@/lib/correlation-utils';
import { analisarVisaoHumana, VisaoHumanaCompleta } from '@/lib/human-vision-utils';
import { FiltrosGeracao, FILTROS_PADRAO, JogoGerado, JogoParametros, ScoreConfianca, PRECOS_LOTOFACIL } from '@/types/lotofacil';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { useJogosSalvos } from '@/hooks/useJogosSalvos';

export function GeradorIA() {
  const { temperatura, ultimoConcurso, resultados, getNumeroStatus, atrasos } = useLotofacil();
  const { toast } = useToast();

  // Persistência: jogos salvos apenas no aparelho (localStorage)
  const [jogosGerados, setJogosGerados] = useJogosSalvos();
  const [jogoAtual, setJogoAtual] = useState<number[]>([]);
  const [qtdDezenas, setQtdDezenas] = useState(15);
  const [isGenerating, setIsGenerating] = useState(false);
  const [filtros, setFiltros] = useState<FiltrosGeracao>(FILTROS_PADRAO);
  const [showFilters, setShowFilters] = useState(false);
  const [qtdLote, setQtdLote] = useState(10);
  const [isGeneratingLote, setIsGeneratingLote] = useState(false);
  const [loteProgress, setLoteProgress] = useState(0);
  const [isExpertAuto, setIsExpertAuto] = useState(false);
  const [expertAutoProgress, setExpertAutoProgress] = useState(0);
  const [expertAutoStats, setExpertAutoStats] = useState<{ tentativas: number; aceitos: number; rejeitados: number } | null>(null);
  const [qtdExpertAuto, setQtdExpertAuto] = useState(10);
  const [expertMinVisao, setExpertMinVisao] = useState(70);
  const [expertMinScore, setExpertMinScore] = useState(60);
  const [modoPro, setModoPro] = useState(true);
  const [proBacktest, setProBacktest] = useState<{ media: number; max: number; premios11Plus: number; premios12Plus: number; premios13Plus: number } | null>(null);
  const [proEstrategia, setProEstrategia] = useState<string>('');

  // Conferência state: jogoId -> { concurso, acertos, data, dezenasResultado }[]
  const [conferencias, setConferencias] = useState<Map<string, { concurso: number; data: string; acertos: number; premio?: string; dezenasResultado: number[] }[]>>(new Map());
  const [isConferindo, setIsConferindo] = useState(false);
  const [expandedConfJogo, setExpandedConfJogo] = useState<string | null>(null);
  const [expandedConfConcurso, setExpandedConfConcurso] = useState<number | null>(null);

  // Persistência gerenciada por useJogosSalvos (localStorage)


  // Pre-compute correlation and repetition data
  const correlacoes = useMemo(() => {
    if (!resultados || resultados.length < 2) return undefined;
    return calcularCorrelacaoPares(resultados, 50);
  }, [resultados]);

  const repeticaoStats = useMemo(() => {
    if (!resultados || resultados.length < 2) return undefined;
    return calcularRepeticaoStats(resultados, 30);
  }, [resultados]);

  const parametrosAtuais = useMemo(() => {
    if (jogoAtual.length === 0) return null;
    return calcularParametros(jogoAtual);
  }, [jogoAtual]);

  const scoreAtual = useMemo(() => {
    if (jogoAtual.length < 15) return null;
    const ultimoDezenas = ultimoConcurso?.dezenas.map(d => parseInt(d));
    return calcularScoreConfianca(
      jogoAtual, filtros, temperatura, correlacoes, repeticaoStats || undefined, ultimoDezenas
    );
  }, [jogoAtual, filtros, temperatura, correlacoes, repeticaoStats, ultimoConcurso]);

  const visaoHumana = useMemo<VisaoHumanaCompleta | null>(() => {
    if (jogoAtual.length < 15) return null;
    return analisarVisaoHumana(jogoAtual);
  }, [jogoAtual]);

  const handleGerarJogo = () => {
    if (!temperatura) {
      toast({
        title: 'Aguarde',
        description: 'Carregando dados dos concursos...',
        variant: 'destructive',
      });
      return;
    }

    setIsGenerating(true);
    setProBacktest(null);
    setProEstrategia('');

    setTimeout(() => {
      try {
      const jogosExistentes = jogosGerados.map(j => j.dezenas);
      const ultimoDezenas = ultimoConcurso?.dezenas.map(d => parseInt(d));

      if (modoPro) {
        // Select on calibration, evaluate independently, refit for the next draw.
        const { jogo: bestGame, backtest: bt, estrategia: estrat } = gerarMelhorJogoComBacktest(
          temperatura,
          resultados,
          atrasos,
          filtros,
          {
            correlacoes,
            repeticaoStats,
            ultimoConcursoDezenas: ultimoDezenas,
            qtd: qtdDezenas,
            jogosExistentes,
            iteracoes: 500,
            janelaBacktest: 20,
          }
        );
        setJogoAtual(bestGame);
        setProBacktest(bt);
        setProEstrategia(estrat);
        const premiosDesc = [
          bt.premios13Plus > 0 && `${bt.premios13Plus}x 13+`,
          bt.premios12Plus > 0 && `${bt.premios12Plus}x 12+`,
          bt.premios11Plus > 0 && `${bt.premios11Plus}x 11+`,
        ].filter(Boolean).join(' • ');
        toast({
          title: `🏆 Modo PRO — ${estrat}`,
          description: `Avaliação independente (${bt.amostra}): ⌀${bt.media.toFixed(1)} • máx ${bt.max}${premiosDesc ? ` • ${premiosDesc}` : ''}`,
        });
      } else {
        const novoJogo = gerarJogoInteligente(
          temperatura,
          filtros,
          qtdDezenas,
          jogosExistentes,
          {
            correlacoes,
            repeticaoStats,
            ultimoConcursoDezenas: ultimoDezenas,
            atrasos,
          }
        );
        setJogoAtual(novoJogo);
      }

      } catch (error) {
        toast({ title: 'Não foi possível gerar', description: error instanceof Error ? error.message : 'Tente novamente.', variant: 'destructive' });
      } finally {
        setIsGenerating(false);
      }
    }, 300);
  };

  const handleSalvarJogo = () => {
    if (jogoAtual.length === 0) return;

    const ultimoDezenas = ultimoConcurso?.dezenas.map(d => parseInt(d));
    const score = calcularScoreConfianca(
      jogoAtual, filtros, temperatura, correlacoes, repeticaoStats || undefined, ultimoDezenas
    );

    const novoJogo: JogoGerado = {
      id: generateId(),
      dezenas: jogoAtual,
      parametros: calcularParametros(jogoAtual),
      score,
      timestamp: new Date(),
    };

    setJogosGerados(prev => [novoJogo, ...prev]);
    setJogoAtual([]);

    toast({
      title: `Jogo salvo! Índice: ${score.total}/100 (${rotuloAderencia(score.label)})`,
      description: `${jogoAtual.length} dezenas salvas na lista.`,
    });
  };

  const handleRemoverJogo = (id: string) => {
    setJogosGerados(prev => prev.filter(j => j.id !== id));
  };

  const handleLimparTodos = () => {
    setJogosGerados([]);
    toast({ title: 'Todos os jogos foram removidos' });
  };

  // Group games by date
  const jogosPorData = useMemo(() => {
    const grupos = new Map<string, JogoGerado[]>();
    for (const jogo of jogosGerados) {
      const data = new Date(jogo.timestamp).toLocaleDateString('pt-BR');
      if (!grupos.has(data)) grupos.set(data, []);
      grupos.get(data)!.push(jogo);
    }
    return Array.from(grupos.entries());
  }, [jogosGerados]);

  const handleExportarPDF = () => {
    if (jogosGerados.length === 0) return;
    exportarJogosSalvosPDF(jogosGerados, jogosPorData);
    toast({ title: 'PDF exportado com sucesso!' });
  };


  // Export single game as PDF
  const handleExportarJogoPDF = (jogo: JogoGerado) => {
    exportarJogoIndividualPDF(jogo);
    toast({ title: 'PDF do jogo exportado!' });
  };


  const handleToggleNumero = (numero: number) => {
    if (jogoAtual.includes(numero)) {
      setJogoAtual(prev => prev.filter(n => n !== numero));
    } else if (jogoAtual.length < 20) {
      setJogoAtual(prev => [...prev, numero].sort((a, b) => a - b));
    }
  };

  // Conferir um jogo contra todos os resultados
  const conferirJogo = useCallback((jogo: JogoGerado) => {
    if (!resultados || resultados.length === 0) return;

    const resultadosConferidos: { concurso: number; data: string; acertos: number; premio?: string; dezenasResultado: number[] }[] = [];

    for (const resultado of resultados) {
      const dezenasSorteadas = resultado.dezenas.map(d => parseInt(d));
      const acertos = calcularAcertos(jogo.dezenas, dezenasSorteadas);

      if (acertos >= 11) {
        const premioFaixa = resultado.premiacoes?.find(p => p.faixa === (16 - acertos));
        resultadosConferidos.push({
          concurso: resultado.concurso,
          data: resultado.data,
          acertos,
          dezenasResultado: dezenasSorteadas,
          premio: premioFaixa && premioFaixa.ganhadores > 0
            ? formatCurrency(premioFaixa.valorPremio)
            : undefined,
        });
      }
    }

    resultadosConferidos.sort((a, b) => b.acertos - a.acertos || b.concurso - a.concurso);

    setConferencias(prev => {
      const next = new Map(prev);
      next.set(jogo.id, resultadosConferidos);
      return next;
    });
  }, [resultados]);

  // Conferir todos os jogos salvos
  const conferirTodos = useCallback(() => {
    if (!resultados || resultados.length === 0 || jogosGerados.length === 0) return;
    setIsConferindo(true);

    setTimeout(() => {
      const novasConferencias = new Map<string, { concurso: number; data: string; acertos: number; premio?: string; dezenasResultado: number[] }[]>();

      for (const jogo of jogosGerados) {
        const resultadosConferidos: { concurso: number; data: string; acertos: number; premio?: string; dezenasResultado: number[] }[] = [];

        for (const resultado of resultados) {
          const dezenasSorteadas = resultado.dezenas.map(d => parseInt(d));
          const acertos = calcularAcertos(jogo.dezenas, dezenasSorteadas);

          if (acertos >= 11) {
            const premioFaixa = resultado.premiacoes?.find(p => p.faixa === (16 - acertos));
            resultadosConferidos.push({
              concurso: resultado.concurso,
              data: resultado.data,
              acertos,
              dezenasResultado: dezenasSorteadas,
              premio: premioFaixa && premioFaixa.ganhadores > 0
                ? formatCurrency(premioFaixa.valorPremio)
                : undefined,
            });
          }
        }

        resultadosConferidos.sort((a, b) => b.acertos - a.acertos || b.concurso - a.concurso);
        novasConferencias.set(jogo.id, resultadosConferidos);
      }

      setConferencias(novasConferencias);
      setIsConferindo(false);

      // Summary
      let melhorAcerto = 0;
      let melhorConcurso = 0;
      for (const results of novasConferencias.values()) {
        for (const r of results) {
          if (r.acertos > melhorAcerto) {
            melhorAcerto = r.acertos;
            melhorConcurso = r.concurso;
          }
        }
      }

      toast({
        title: `Conferência concluída!`,
        description: melhorAcerto >= 11
          ? `Melhor resultado: ${melhorAcerto} acertos no concurso ${melhorConcurso}`
          : 'Nenhum jogo com 11+ acertos encontrado',
      });
    }, 100);
  }, [resultados, jogosGerados, toast]);

  const handleGerarLote = () => {
    if (!temperatura) {
      toast({ title: 'Aguarde', description: 'Carregando dados dos concursos...', variant: 'destructive' });
      return;
    }

    setIsGeneratingLote(true);
    setLoteProgress(0);

    const ultimoDezenas = ultimoConcurso?.dezenas.map(d => parseInt(d));
    const jogos: JogoGerado[] = [];
    let i = 0;

    const gerarProximo = () => {
      if (i >= qtdLote) {
        jogos.sort((a, b) => (b.score?.total || 0) - (a.score?.total || 0));
        setJogosGerados(prev => [...jogos, ...prev]);
        setIsGeneratingLote(false);
        setLoteProgress(100);
        toast({
          title: `${qtdLote} jogos gerados em lote!`,
          description: `Maior índice: ${jogos[0]?.score?.total || 0}/100 (${rotuloAderencia(jogos[0]?.score?.label)})`,
        });
        return;
      }

      const jogosExistentes = [...jogosGerados.map(j => j.dezenas), ...jogos.map(j => j.dezenas)];
      const novoJogo = gerarJogoInteligente(temperatura, filtros, qtdDezenas, jogosExistentes, {
        correlacoes,
        repeticaoStats,
        ultimoConcursoDezenas: ultimoDezenas,
        atrasos,
      });

      const score = calcularScoreConfianca(novoJogo, filtros, temperatura, correlacoes, repeticaoStats || undefined, ultimoDezenas);

      jogos.push({
        id: generateId(),
        dezenas: novoJogo,
        parametros: calcularParametros(novoJogo),
        score,
        timestamp: new Date(),
      });

      i++;
      setLoteProgress(Math.round((i / qtdLote) * 100));
      setTimeout(gerarProximo, 10);
    };

    setTimeout(gerarProximo, 50);
  };

  const handleExpertAuto = () => {
    if (!temperatura) {
      toast({ title: 'Aguarde', description: 'Carregando dados dos concursos...', variant: 'destructive' });
      return;
    }

    setIsExpertAuto(true);
    setExpertAutoProgress(0);
    setExpertAutoStats({ tentativas: 0, aceitos: 0, rejeitados: 0 });

    const ultimoDezenas = ultimoConcurso?.dezenas.map(d => parseInt(d));
    const jogosAceitos: JogoGerado[] = [];
    let tentativas = 0;
    let rejeitados = 0;
    const maxTentativasTotal = qtdExpertAuto * 50; // up to 50 attempts per desired game

    const gerarProximo = () => {
      if (jogosAceitos.length >= qtdExpertAuto || tentativas >= maxTentativasTotal) {
        jogosAceitos.sort((a, b) => (b.score?.total || 0) - (a.score?.total || 0));
        setJogosGerados(prev => [...jogosAceitos, ...prev]);
        setIsExpertAuto(false);
        setExpertAutoProgress(100);
        setExpertAutoStats({ tentativas, aceitos: jogosAceitos.length, rejeitados });
        toast({
          title: `Expert Auto: ${jogosAceitos.length} jogos aprovados!`,
          description: `${tentativas} tentativas, ${rejeitados} rejeitados. Melhor: ${jogosAceitos[0]?.score?.total || 0}/100`,
        });
        return;
      }

      const jogosExistentes = [...jogosGerados.map(j => j.dezenas), ...jogosAceitos.map(j => j.dezenas)];
      const novoJogo = gerarJogoInteligente(temperatura, filtros, qtdDezenas, jogosExistentes, {
        correlacoes,
        repeticaoStats,
        ultimoConcursoDezenas: ultimoDezenas,
        atrasos,
      });

      const score = calcularScoreConfianca(novoJogo, filtros, temperatura, correlacoes, repeticaoStats || undefined, ultimoDezenas);
      const visao = analisarVisaoHumana(novoJogo);
      tentativas++;

      if (score.total >= expertMinScore && visao.scoreTotal >= expertMinVisao) {
        jogosAceitos.push({
          id: generateId(),
          dezenas: novoJogo,
          parametros: calcularParametros(novoJogo),
          score,
          timestamp: new Date(),
        });
      } else {
        rejeitados++;
      }

      setExpertAutoProgress(Math.round((jogosAceitos.length / qtdExpertAuto) * 100));
      setExpertAutoStats({ tentativas, aceitos: jogosAceitos.length, rejeitados });
      setTimeout(gerarProximo, 5);
    };

    setTimeout(gerarProximo, 50);
  };

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-foreground flex items-center gap-2">
            <Sparkles className="w-5 h-5 md:w-6 md:h-6 text-accent" />
            Gerador Inteligente
          </h2>
          <p className="text-sm text-muted-foreground flex items-center gap-1">
            <Brain className="w-3 h-3 text-primary" />
            Correlação + Repetição + Temperatura + Visão Humana
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowFilters(!showFilters)}
          className="w-fit"
        >
          <Filter className="w-4 h-4 mr-2" />
          Filtros
        </Button>
      </div>

      {/* Filters Panel */}
      {showFilters && <PainelFiltros filtros={filtros} setFiltros={setFiltros} />}


      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
        {/* Left: Grid and Controls */}
        <div className="lg:col-span-2 space-y-3 md:space-y-4">
          <SeletorDezenas qtdDezenas={qtdDezenas} setQtdDezenas={setQtdDezenas} />

          <PainelGeracao
            jogoAtual={jogoAtual}
            qtdDezenas={qtdDezenas}
            getNumeroStatus={getNumeroStatus}
            onToggleNumero={handleToggleNumero}
            onClearJogoAtual={() => setJogoAtual([])}
            modoPro={modoPro}
            setModoPro={setModoPro}
            proBacktest={proBacktest}
            proEstrategia={proEstrategia}
            isGenerating={isGenerating}
            onGerarJogo={handleGerarJogo}
            onSalvarJogo={handleSalvarJogo}
            qtdLote={qtdLote}
            setQtdLote={setQtdLote}
            isGeneratingLote={isGeneratingLote}
            loteProgress={loteProgress}
            onGerarLote={handleGerarLote}
          />

        </div>

        {/* Right: Parameters and Saved Games */}
        <div className="space-y-4">
          <ScoreConfiancaPanel scoreAtual={scoreAtual} />

          <ExpertAutoPanel
            qtdExpertAuto={qtdExpertAuto}
            setQtdExpertAuto={setQtdExpertAuto}
            expertMinVisao={expertMinVisao}
            setExpertMinVisao={setExpertMinVisao}
            expertMinScore={expertMinScore}
            setExpertMinScore={setExpertMinScore}
            isExpertAuto={isExpertAuto}
            isGeneratingLote={isGeneratingLote}
            expertAutoProgress={expertAutoProgress}
            expertAutoStats={expertAutoStats}
            onExpertAuto={handleExpertAuto}
          />

          <VisaoHumanaPanel visaoHumana={visaoHumana} />

          <ParametrosJogoPanel parametrosAtuais={parametrosAtuais} filtros={filtros} />


          {/* Saved Games */}
          <ListaJogosSalvos
            jogosGerados={jogosGerados}
            jogosPorData={jogosPorData}
            conferencias={conferencias}
            isConferindo={isConferindo}
            temResultados={!!resultados && resultados.length > 0}
            expandedConfJogo={expandedConfJogo}
            expandedConfConcurso={expandedConfConcurso}
            setExpandedConfJogo={setExpandedConfJogo}
            setExpandedConfConcurso={setExpandedConfConcurso}
            onExportarPDF={handleExportarPDF}
            onConferirTodos={conferirTodos}
            onConferirJogo={conferirJogo}
            onExportarJogoPDF={handleExportarJogoPDF}
            onRemoverJogo={handleRemoverJogo}
            onLimparTodos={handleLimparTodos}
          />

        </div>
      </div>
    </div>
  );
}
