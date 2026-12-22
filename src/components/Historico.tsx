import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { History, Calendar, Trophy, ChevronLeft, ChevronRight } from 'lucide-react';
import { useLotofacil } from '@/hooks/useLotofacil';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LotoBall } from '@/components/LotoBall';
import { formatCurrency } from '@/lib/lotofacil-utils';
import { useState } from 'react';

export function Historico() {
  const { resultados, isLoading } = useLotofacil();
  const [page, setPage] = useState(0);
  const itemsPerPage = 10;

  const paginatedResults = useMemo(() => {
    const start = page * itemsPerPage;
    return resultados.slice(start, start + itemsPerPage);
  }, [resultados, page]);

  const totalPages = Math.ceil(resultados.length / itemsPerPage);

  if (isLoading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="bg-card rounded-xl p-4 animate-pulse">
            <div className="h-6 w-32 bg-muted rounded mb-3" />
            <div className="flex gap-2">
              {Array.from({ length: 15 }).map((_, j) => (
                <div key={j} className="w-8 h-8 bg-muted rounded-full" />
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <History className="w-6 h-6 text-accent" />
            Histórico de Resultados
          </h2>
          <p className="text-muted-foreground">
            {resultados.length} concursos disponíveis
          </p>
        </div>

        {/* Pagination */}
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={() => setPage(p => Math.max(0, p - 1))}
            disabled={page === 0}
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <span className="text-sm text-muted-foreground px-2">
            {page + 1} / {totalPages}
          </span>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
            disabled={page >= totalPages - 1}
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Results List */}
      <div className="space-y-4">
        {paginatedResults.map((concurso, index) => {
          const dezenas = concurso.dezenas.map(d => parseInt(d)).sort((a, b) => a - b);
          const premio15 = concurso.premiacoes?.find(p => p.faixa === 15);
          
          return (
            <motion.div
              key={concurso.concurso}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <Card className="hover:border-primary/30 transition-colors">
                <CardContent className="p-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    {/* Left: Contest Info */}
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-xl bg-primary/10 flex flex-col items-center justify-center">
                        <Trophy className="w-5 h-5 text-primary mb-1" />
                        <span className="text-xs font-bold text-primary">
                          {concurso.concurso}
                        </span>
                      </div>
                      <div>
                        <h3 className="font-semibold text-foreground">
                          Concurso {concurso.concurso}
                        </h3>
                        <div className="flex items-center gap-1 text-sm text-muted-foreground">
                          <Calendar className="w-3 h-3" />
                          {concurso.data}
                        </div>
                        {premio15 && (
                          <div className="text-xs text-accent mt-1">
                            15 pontos: {premio15.ganhadores} ganhadores • {formatCurrency(premio15.valorPremio)}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Right: Numbers */}
                    <div className="flex flex-wrap gap-1.5 justify-end">
                      {dezenas.map((num) => (
                        <LotoBall
                          key={num}
                          numero={num}
                          status="drawn"
                          size="sm"
                          showAnimation={false}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Stats Bar */}
                  <div className="mt-4 pt-3 border-t border-border flex flex-wrap gap-4 text-xs text-muted-foreground">
                    <span>
                      Pares: <strong className="text-foreground">{dezenas.filter(n => n % 2 === 0).length}</strong>
                    </span>
                    <span>
                      Ímpares: <strong className="text-foreground">{dezenas.filter(n => n % 2 !== 0).length}</strong>
                    </span>
                    <span>
                      Soma: <strong className="text-foreground">{dezenas.reduce((a, b) => a + b, 0)}</strong>
                    </span>
                    <span>
                      Primos: <strong className="text-foreground">
                        {dezenas.filter(n => [2,3,5,7,11,13,17,19,23].includes(n)).length}
                      </strong>
                    </span>
                    {concurso.acumulou && (
                      <span className="text-warning font-medium">ACUMULOU</span>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Bottom Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <Button
            variant="outline"
            onClick={() => setPage(0)}
            disabled={page === 0}
          >
            Primeira
          </Button>
          <Button
            variant="outline"
            onClick={() => setPage(p => Math.max(0, p - 1))}
            disabled={page === 0}
          >
            Anterior
          </Button>
          <Button
            variant="outline"
            onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
            disabled={page >= totalPages - 1}
          >
            Próxima
          </Button>
          <Button
            variant="outline"
            onClick={() => setPage(totalPages - 1)}
            disabled={page >= totalPages - 1}
          >
            Última
          </Button>
        </div>
      )}
    </div>
  );
}
