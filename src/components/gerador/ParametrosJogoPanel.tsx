import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MiniStat } from '@/components/StatCard';
import type { FiltrosGeracao, JogoParametros } from '@/types/lotofacil';

interface Props {
  parametrosAtuais: JogoParametros | null;
  filtros: FiltrosGeracao;
}

export function ParametrosJogoPanel({ parametrosAtuais, filtros }: Props) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm">Parâmetros do Jogo</CardTitle>
      </CardHeader>
      <CardContent>
        {parametrosAtuais ? (
          <div className="space-y-1">
            <MiniStat
              label="Pares/Ímpares"
              value={`${parametrosAtuais.pares}P / ${parametrosAtuais.impares}Í`}
              status={
                parametrosAtuais.pares >= filtros.paresMin &&
                parametrosAtuais.pares <= filtros.paresMax
                  ? 'normal' : 'warning'
              }
            />
            <MiniStat
              label="Soma"
              value={parametrosAtuais.soma}
              status={
                parametrosAtuais.soma >= filtros.somaMin &&
                parametrosAtuais.soma <= filtros.somaMax
                  ? 'normal' : 'warning'
              }
            />
            <MiniStat
              label="Moldura"
              value={parametrosAtuais.moldura}
              status={
                parametrosAtuais.moldura >= filtros.molduraMin &&
                parametrosAtuais.moldura <= filtros.molduraMax
                  ? 'normal' : 'warning'
              }
            />
            <MiniStat
              label="Primos"
              value={parametrosAtuais.primos}
              status={
                parametrosAtuais.primos >= filtros.primosMin &&
                parametrosAtuais.primos <= filtros.primosMax
                  ? 'normal' : 'warning'
              }
            />
            <MiniStat label="Fibonacci" value={parametrosAtuais.fibonaccis} />
            <MiniStat label="Múltiplos de 3" value={parametrosAtuais.multiplos3} />
          </div>
        ) : (
          <p className="text-sm text-muted-foreground text-center py-4">
            Selecione ou gere um jogo para ver os parâmetros
          </p>
        )}
      </CardContent>
    </Card>
  );
}
