import { useLotofacil } from '@/hooks/useLotofacil';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FrequencyChart, HeatMap } from '@/components/FrequencyChart';
import { StatCard } from '@/components/StatCard';
import { LotoBall } from '@/components/LotoBall';
import { Flame, Snowflake, TrendingUp, Clock } from 'lucide-react';
import { motion } from 'framer-motion';

export function Estatisticas() {
  const { temperatura, atrasos, isLoading, resultados } = useLotofacil();

  // Calculate max delay stats
  const maxAtraso = Math.max(...Array.from(atrasos.values()));
  const numeroMaisAtrasado = Array.from(atrasos.entries())
    .sort((a, b) => b[1] - a[1])[0];

  // Calculate frequency stats
  const maxFreq = temperatura ? Math.max(...Array.from(temperatura.frequencias.values())) : 0;
  const numeroMaisFrequente = temperatura 
    ? Array.from(temperatura.frequencias.entries()).sort((a, b) => b[1] - a[1])[0]
    : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <TrendingUp className="w-6 h-6 text-accent" />
          Estatísticas Avançadas
        </h2>
        <p className="text-muted-foreground">
          Análise detalhada de frequência, atrasos e padrões
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          title="Concursos Analisados"
          value={resultados.length}
          icon={TrendingUp}
          variant="primary"
        />
        <StatCard
          title="Dezena Mais Quente"
          value={numeroMaisFrequente ? String(numeroMaisFrequente[0]).padStart(2, '0') : '--'}
          subtitle={`${numeroMaisFrequente?.[1] || 0}x nos últimos 15`}
          icon={Flame}
          variant="accent"
        />
        <StatCard
          title="Maior Atraso Atual"
          value={maxAtraso}
          subtitle="concursos"
          icon={Clock}
          variant="warning"
        />
        <StatCard
          title="Dezena Mais Atrasada"
          value={numeroMaisAtrasado ? String(numeroMaisAtrasado[0]).padStart(2, '0') : '--'}
          subtitle={`${numeroMaisAtrasado?.[1] || 0} concursos`}
          icon={Snowflake}
          variant="destructive"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Frequency Chart */}
        <FrequencyChart
          temperatura={temperatura}
          isLoading={isLoading}
          height={300}
        />

        {/* Heat Map */}
        <HeatMap atrasos={atrasos} isLoading={isLoading} />
      </div>

      {/* Temperature Analysis */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Hot Numbers */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Flame className="w-4 h-4 text-accent" />
              Dezenas Quentes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground mb-3">
              Mais sorteadas nos últimos 15 concursos
            </p>
            <div className="flex flex-wrap gap-2">
              {temperatura?.quentes.map((num, i) => (
                <motion.div
                  key={num}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <LotoBall numero={num} status="hot" size="md" showAnimation={false} />
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Warm Numbers */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-warning" />
              Dezenas Mornas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground mb-3">
              Frequência intermediária
            </p>
            <div className="flex flex-wrap gap-2">
              {temperatura?.mornas.map((num, i) => (
                <motion.div
                  key={num}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <LotoBall numero={num} status="warm" size="md" showAnimation={false} />
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Cold Numbers */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Snowflake className="w-4 h-4 text-primary" />
              Dezenas Frias
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground mb-3">
              Menos sorteadas recentemente
            </p>
            <div className="flex flex-wrap gap-2">
              {temperatura?.frias.map((num, i) => (
                <motion.div
                  key={num}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <LotoBall numero={num} status="cold" size="md" showAnimation={false} />
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Delay Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Tabela de Atrasos</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-5 md:grid-cols-10 lg:grid-cols-25 gap-2">
            {Array.from({ length: 25 }, (_, i) => i + 1).map((num) => {
              const atraso = atrasos.get(num) || 0;
              const isDelayed = atraso >= 4;
              
              return (
                <motion.div
                  key={num}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: num * 0.02 }}
                  className={`
                    p-2 rounded-lg text-center
                    ${isDelayed ? 'bg-destructive/20 border border-destructive/30' : 'bg-muted/30'}
                  `}
                >
                  <div className="text-xs font-bold font-mono">
                    {String(num).padStart(2, '0')}
                  </div>
                  <div className={`text-lg font-bold font-mono ${isDelayed ? 'text-destructive' : 'text-foreground'}`}>
                    {atraso}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
