import { motion } from 'framer-motion';
import { Calendar, CheckCircle2, FileDown, RefreshCw, Trash2, Trophy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { LotoBall } from '@/components/LotoBall';
import { cn } from '@/lib/utils';
import { rotuloAderencia } from '@/lib/lotofacil-utils';
import type { JogoGerado } from '@/types/lotofacil';

export interface ConferenciaEntry {
  concurso: number;
  data: string;
  acertos: number;
  premio?: string;
  dezenasResultado: number[];
}

interface ListaJogosSalvosProps {
  jogosGerados: JogoGerado[];
  jogosPorData: [string, JogoGerado[]][];
  conferencias: Map<string, ConferenciaEntry[]>;
  isConferindo: boolean;
  temResultados: boolean;
  expandedConfJogo: string | null;
  expandedConfConcurso: number | null;
  setExpandedConfJogo: (id: string | null) => void;
  setExpandedConfConcurso: (n: number | null) => void;
  onExportarPDF: () => void;
  onConferirTodos: () => void;
  onConferirJogo: (jogo: JogoGerado) => void;
  onExportarJogoPDF: (jogo: JogoGerado) => void;
  onRemoverJogo: (id: string) => void;
  onLimparTodos: () => void;
}

export function ListaJogosSalvos({
  jogosGerados,
  jogosPorData,
  conferencias,
  isConferindo,
  temResultados,
  expandedConfJogo,
  expandedConfConcurso,
  setExpandedConfJogo,
  setExpandedConfConcurso,
  onExportarPDF,
  onConferirTodos,
  onConferirJogo,
  onExportarJogoPDF,
  onRemoverJogo,
  onLimparTodos,
}: ListaJogosSalvosProps) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center justify-between">
          <span>Jogos Salvos</span>
          <span className="text-muted-foreground font-mono">{jogosGerados.length}</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {jogosGerados.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">
            Nenhum jogo salvo ainda
          </p>
        ) : (
          <>
            <div className="flex gap-2 mb-3 flex-wrap">
              <Button size="sm" variant="outline" className="flex-1 text-xs" onClick={onExportarPDF}>
                <FileDown className="w-3 h-3 mr-1" />
                Exportar PDF
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="flex-1 text-xs"
                onClick={onConferirTodos}
                disabled={isConferindo || !temResultados}
              >
                {isConferindo ? (
                  <RefreshCw className="w-3 h-3 mr-1 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-3 h-3 mr-1" />
                )}
                Conferir Todos
              </Button>
              <Button size="sm" variant="ghost" className="text-xs text-destructive" onClick={onLimparTodos}>
                <Trash2 className="w-3 h-3 mr-1" />
                Limpar
              </Button>
            </div>
            <div className="space-y-4 max-h-[500px] overflow-y-auto">
              {jogosPorData.map(([data, jogos]) => (
                <div key={data}>
                  <div className="flex items-center gap-2 mb-2 sticky top-0 bg-card z-10 py-1">
                    <Calendar className="w-3 h-3 text-primary" />
                    <span className="text-xs font-semibold text-primary">{data}</span>
                    <Badge variant="secondary" className="text-[10px] px-1.5 py-0">{jogos.length}</Badge>
                  </div>
                  <div className="space-y-2 pl-1">
                    {jogos.map((jogo) => {
                      const conf = conferencias.get(jogo.id);
                      const melhorAcerto = conf && conf.length > 0 ? conf[0].acertos : null;

                      return (
                        <motion.div
                          key={jogo.id}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          className="p-3 bg-muted/30 rounded-lg group"
                        >
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[10px] text-muted-foreground">
                                {new Date(jogo.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                              </span>
                              {jogo.score && (
                                <Badge
                                  variant={jogo.score.cor === 'accent' ? 'default' : jogo.score.cor === 'destructive' ? 'destructive' : 'secondary'}
                                  className="text-[10px] px-1.5 py-0"
                                >
                                  {jogo.score.total}pts — {rotuloAderencia(jogo.score.label)}
                                </Badge>
                              )}
                              {melhorAcerto !== null && (
                                <Badge
                                  variant={melhorAcerto >= 14 ? 'default' : melhorAcerto >= 12 ? 'secondary' : 'outline'}
                                  className={cn(
                                    "text-[10px] px-1.5 py-0",
                                    melhorAcerto >= 15 && "bg-accent text-accent-foreground",
                                    melhorAcerto === 14 && "bg-primary text-primary-foreground",
                                  )}
                                >
                                  <Trophy className="w-2.5 h-2.5 mr-0.5" />
                                  {melhorAcerto} acertos
                                </Badge>
                              )}
                            </div>
                            <div className="flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="w-6 h-6 opacity-0 group-hover:opacity-100 transition-opacity"
                                onClick={() => onConferirJogo(jogo)}
                                title="Conferir jogo"
                              >
                                <CheckCircle2 className="w-3 h-3 text-accent" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="w-6 h-6 opacity-0 group-hover:opacity-100 transition-opacity"
                                onClick={() => onExportarJogoPDF(jogo)}
                                title="Exportar PDF"
                              >
                                <FileDown className="w-3 h-3 text-primary" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="w-6 h-6 opacity-0 group-hover:opacity-100 transition-opacity"
                                onClick={() => onRemoverJogo(jogo.id)}
                              >
                                <Trash2 className="w-3 h-3 text-destructive" />
                              </Button>
                            </div>
                          </div>
                          {/* Dezenas with highlighting */}
                          {(() => {
                            const isExpanded = expandedConfJogo === jogo.id && expandedConfConcurso !== null;
                            const expandedResult = isExpanded
                              ? conf?.find(c => c.concurso === expandedConfConcurso)
                              : null;
                            const dezenasAcertadas = expandedResult
                              ? jogo.dezenas.filter(d => expandedResult.dezenasResultado.includes(d))
                              : [];

                            return (
                              <div className="flex flex-wrap gap-1">
                                {jogo.dezenas.map((num) => (
                                  <LotoBall
                                    key={num}
                                    numero={num}
                                    size="sm"
                                    showAnimation={false}
                                    status={
                                      isExpanded
                                        ? dezenasAcertadas.includes(num) ? 'hot' : 'cold'
                                        : 'default'
                                    }
                                  />
                                ))}
                              </div>
                            );
                          })()}

                          {/* Conferência Results */}
                          {conf && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              className="mt-2 pt-2 border-t border-border/50"
                            >
                              {conf.length === 0 ? (
                                <p className="text-[10px] text-muted-foreground">Nenhum resultado com 11+ acertos</p>
                              ) : (
                                <div className="space-y-1">
                                  <div className="flex items-center gap-1 mb-1">
                                    <Trophy className="w-3 h-3 text-accent" />
                                    <span className="text-[10px] font-semibold text-foreground">
                                      {conf.length} resultado{conf.length > 1 ? 's' : ''} com 11+ acertos
                                    </span>
                                    {expandedConfJogo === jogo.id && (
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-4 text-[9px] px-1 ml-auto text-muted-foreground"
                                        onClick={() => { setExpandedConfJogo(null); setExpandedConfConcurso(null); }}
                                      >
                                        limpar destaque
                                      </Button>
                                    )}
                                  </div>
                                  {/* Distribution summary */}
                                  <div className="flex gap-2 flex-wrap">
                                    {[15, 14, 13, 12, 11].map(n => {
                                      const count = conf.filter(c => c.acertos === n).length;
                                      if (count === 0) return null;
                                      return (
                                        <span key={n} className={cn(
                                          "text-[10px] font-mono px-1.5 py-0.5 rounded",
                                          n >= 14 ? "bg-accent/20 text-accent" :
                                          n >= 12 ? "bg-primary/20 text-primary" :
                                          "bg-muted text-muted-foreground"
                                        )}>
                                          {n}pts: {count}x
                                        </span>
                                      );
                                    })}
                                  </div>
                                  {/* Top 5 results - clickable to highlight */}
                                  {conf.slice(0, 5).map((r, i) => (
                                    <div
                                      key={i}
                                      className={cn(
                                        "flex items-center justify-between text-[10px] cursor-pointer rounded px-1 py-0.5 transition-colors",
                                        expandedConfJogo === jogo.id && expandedConfConcurso === r.concurso
                                          ? "bg-accent/10 border border-accent/30"
                                          : "hover:bg-muted/50"
                                      )}
                                      onClick={() => {
                                        if (expandedConfJogo === jogo.id && expandedConfConcurso === r.concurso) {
                                          setExpandedConfJogo(null);
                                          setExpandedConfConcurso(null);
                                        } else {
                                          setExpandedConfJogo(jogo.id);
                                          setExpandedConfConcurso(r.concurso);
                                        }
                                      }}
                                    >
                                      <span className="text-muted-foreground">
                                        Conc. {r.concurso} ({r.data})
                                      </span>
                                      <div className="flex items-center gap-2">
                                        <span className={cn(
                                          "font-bold font-mono",
                                          r.acertos >= 14 ? "text-accent" :
                                          r.acertos >= 12 ? "text-primary" :
                                          "text-foreground"
                                        )}>
                                          {r.acertos} acertos
                                        </span>
                                        {r.premio && (
                                          <span className="text-accent">{r.premio}</span>
                                        )}
                                      </div>
                                    </div>
                                  ))}
                                  {conf.length > 5 && (
                                    <span className="text-[10px] text-muted-foreground">
                                      +{conf.length - 5} resultado(s)...
                                    </span>
                                  )}
                                </div>
                              )}
                            </motion.div>
                          )}
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
