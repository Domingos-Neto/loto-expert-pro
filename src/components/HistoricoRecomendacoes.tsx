import { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { History, Trash2, Trophy, Clock, CheckCircle2, AlertCircle, RotateCw, FileDown } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { LotoBall } from '@/components/LotoBall';
import { useToast } from '@/hooks/use-toast';
import { useLotofacil } from '@/hooks/useLotofacil';
import {
  carregarRecomendacoes,
  conferirRecomendacoesPendentes,
  removerRecomendacao,
  limparHistorico,
  type RecomendacaoHistorico,
} from '@/lib/recomendacoes-storage';
import { GraficoEvolucaoAcertos } from '@/components/GraficoEvolucaoAcertos';
import { exportarHistoricoPDF } from '@/lib/recomendacoes-pdf';

function formatDateTime(iso: string) {
  try {
    const d = new Date(iso);
    return d.toLocaleString('pt-BR', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

function corAcertos(n: number) {
  if (n >= 15) return 'text-accent';
  if (n >= 13) return 'text-primary';
  if (n >= 11) return 'text-warning';
  return 'text-muted-foreground';
}

function labelAcertos(n: number) {
  if (n >= 15) return '🏆 PRÊMIO MÁXIMO!';
  if (n === 14) return '💎 14 acertos';
  if (n === 13) return '✨ 13 acertos';
  if (n === 12) return '👍 12 acertos';
  if (n === 11) return '🎯 11 acertos';
  return `${n} acertos`;
}

export function HistoricoRecomendacoes() {
  const { resultados } = useLotofacil();
  const { toast } = useToast();
  const [lista, setLista] = useState<RecomendacaoHistorico[]>([]);
  const graficoRef = useRef<HTMLDivElement>(null);
  const [exportando, setExportando] = useState(false);
  const [filtro, setFiltro] = useState<'todas' | 'pendentes' | 'conferidas'>('todas');

  // Carrega + confere automaticamente quando há novos resultados
  useEffect(() => {
    if (!resultados || resultados.length === 0) {
      setLista(carregarRecomendacoes());
      return;
    }
    const { lista: atualizada, novasConferencias } = conferirRecomendacoesPendentes(resultados);
    setLista(atualizada);
    if (novasConferencias > 0) {
      toast({
        title: `🎲 ${novasConferencias} recomendação(ões) conferida(s)`,
        description: 'Veja os resultados no histórico.',
      });
    }
  }, [resultados, toast]);

  const filtrada = useMemo(() => {
    if (filtro === 'pendentes') return lista.filter(r => !r.conferida);
    if (filtro === 'conferidas') return lista.filter(r => r.conferida);
    return lista;
  }, [lista, filtro]);

  const stats = useMemo(() => {
    const conferidas = lista.filter(r => r.conferida);
    const total = conferidas.length;
    const soma = conferidas.reduce((s, r) => s + (r.conferida?.acertos || 0), 0);
    const media = total > 0 ? soma / total : 0;
    const max = conferidas.reduce((m, r) => Math.max(m, r.conferida?.acertos || 0), 0);
    const premiados = conferidas.filter(r => (r.conferida?.acertos || 0) >= 11).length;
    return { total, media, max, premiados, pendentes: lista.length - total };
  }, [lista]);

  const handleConferirAgora = () => {
    if (!resultados) return;
    const { lista: atualizada, novasConferencias } = conferirRecomendacoesPendentes(resultados);
    setLista(atualizada);
    toast({
      title: novasConferencias > 0 ? `✅ ${novasConferencias} conferida(s)` : 'Nada a conferir',
      description: novasConferencias > 0 ? 'Histórico atualizado.' : 'Aguardando novos sorteios.',
    });
  };

  const handleRemover = (id: string) => {
    removerRecomendacao(id);
    setLista(carregarRecomendacoes());
  };

  const handleLimpar = () => {
    if (!confirm('Apagar todo o histórico de recomendações?')) return;
    limparHistorico();
    setLista([]);
    toast({ title: 'Histórico limpo' });
  };

  const handleExportarPDF = async () => {
    if (lista.length === 0) {
      toast({ title: 'Nada para exportar', description: 'Gere recomendações primeiro.', variant: 'destructive' });
      return;
    }
    setExportando(true);
    try {
      await exportarHistoricoPDF(
        lista,
        {
          total: lista.length,
          conferidas: stats.total,
          pendentes: stats.pendentes,
          media: stats.media,
          max: stats.max,
          premiados: stats.premiados,
        },
        graficoRef.current,
      );
      toast({ title: '📄 PDF exportado!', description: 'Arquivo salvo com sucesso.' });
    } catch (e) {
      console.error(e);
      toast({ title: 'Erro ao exportar', description: 'Tente novamente.', variant: 'destructive' });
    } finally {
      setExportando(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <Card className="border-2 border-accent/30 bg-gradient-to-br from-accent/5 via-card to-primary/5">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-accent/20 flex items-center justify-center">
                <History className="w-5 h-5 text-accent" />
              </div>
              <div>
                <CardTitle className="text-lg md:text-xl">Histórico de Recomendações</CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Recomendações geradas e seus resultados após o sorteio
                </p>
              </div>
            </div>
            <div className="flex gap-2 flex-wrap">
              <Button size="sm" variant="outline" onClick={handleConferirAgora}>
                <RotateCw className="w-3.5 h-3.5 mr-1.5" /> Conferir
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={handleExportarPDF}
                disabled={exportando || lista.length === 0}
              >
                <FileDown className="w-3.5 h-3.5 mr-1.5" />
                {exportando ? 'Exportando…' : 'Exportar PDF'}
              </Button>
              {lista.length > 0 && (
                <Button size="sm" variant="ghost" onClick={handleLimpar} className="text-destructive">
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
            {[
              { label: 'Total', val: lista.length, color: 'text-foreground' },
              { label: 'Conferidas', val: stats.total, color: 'text-primary' },
              { label: 'Pendentes', val: stats.pendentes, color: 'text-warning' },
              { label: 'Média acertos', val: stats.media.toFixed(1), color: 'text-accent' },
              { label: 'Melhor', val: stats.max || '-', color: 'text-accent' },
            ].map(s => (
              <div key={s.label} className="bg-background/60 rounded-lg p-2.5 border border-border/30 text-center">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{s.label}</p>
                <p className={`text-lg font-black font-mono ${s.color}`}>{s.val}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Gráfico de evolução */}
      <div ref={graficoRef}>
        <GraficoEvolucaoAcertos recomendacoes={lista} />
      </div>

      {/* Filtros */}
      <div className="flex gap-2 flex-wrap">
        {([
          { id: 'todas', label: `Todas (${lista.length})` },
          { id: 'pendentes', label: `Pendentes (${stats.pendentes})` },
          { id: 'conferidas', label: `Conferidas (${stats.total})` },
        ] as const).map(f => (
          <Button
            key={f.id}
            size="sm"
            variant={filtro === f.id ? 'default' : 'outline'}
            onClick={() => setFiltro(f.id)}
            className="text-xs"
          >
            {f.label}
          </Button>
        ))}
      </div>

      {/* Lista */}
      {filtrada.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center">
            <History className="w-10 h-10 mx-auto mb-3 text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">
              {lista.length === 0
                ? 'Nenhuma recomendação salva ainda. Gere sua primeira no Dashboard!'
                : 'Nenhuma recomendação neste filtro.'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <AnimatePresence>
          <div className="space-y-3">
            {filtrada.map((rec, idx) => {
              const conferida = rec.conferida;
              const acertos = conferida?.acertos ?? null;
              return (
                <motion.div
                  key={rec.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ delay: idx * 0.03 }}
                >
                  <Card className={conferida && acertos! >= 11 ? 'border-accent/40 bg-accent/5' : ''}>
                    <CardContent className="p-4 space-y-3">
                      {/* Header da recomendação */}
                      <div className="flex items-start justify-between gap-3 flex-wrap">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge variant="outline" className="font-mono text-xs">
                            Concurso #{rec.concursoAlvo}
                          </Badge>
                          <Badge variant="outline" className="text-xs gap-1">
                            <Clock className="w-3 h-3" />
                            {formatDateTime(rec.timestamp)}
                          </Badge>
                          <Badge variant="outline" className="text-xs">
                            Índice {rec.score.total}%
                          </Badge>
                          {conferida ? (
                            <Badge className={`text-xs gap-1 ${acertos! >= 11 ? 'bg-accent/20 text-accent border-accent/40' : 'bg-muted/40'}`} variant="outline">
                              <CheckCircle2 className="w-3 h-3" />
                              {labelAcertos(acertos!)}
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-xs gap-1 text-warning border-warning/40">
                              <AlertCircle className="w-3 h-3" /> Aguardando sorteio
                            </Badge>
                          )}
                        </div>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 text-muted-foreground hover:text-destructive"
                          onClick={() => handleRemover(rec.id)}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>

                      {/* Dezenas */}
                      <div className="flex flex-wrap gap-1.5">
                        {rec.dezenas.sort((a, b) => a - b).map(num => {
                          const acertou = conferida?.dezenasResultado.includes(num);
                          return (
                            <LotoBall
                              key={num}
                              numero={num}
                              size="sm"
                              status={conferida ? (acertou ? 'drawn' : 'cold') : 'default'}
                              showAnimation={false}
                            />
                          );
                        })}
                      </div>

                      {/* Resultado da conferência */}
                      {conferida && (
                        <div className="bg-background/60 rounded-lg p-2.5 border border-border/30 text-xs space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">Sorteado em</span>
                            <span className="font-mono">{formatDateTime(conferida.dataConferencia)}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-muted-foreground flex items-center gap-1">
                              <Trophy className="w-3 h-3" /> Acertos
                            </span>
                            <span className={`font-bold font-mono ${corAcertos(acertos!)}`}>
                              {acertos}/15
                            </span>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </AnimatePresence>
      )}
    </div>
  );
}
