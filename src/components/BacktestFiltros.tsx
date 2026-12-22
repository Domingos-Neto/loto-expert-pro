import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { FlaskConical, Play, TrendingUp, Trophy, AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useLotofacil } from '@/hooks/useLotofacil';
import {
  calcularParametros,
  calcularAcertos,
  gerarJogoInteligente,
  analisarTemperatura,
} from '@/lib/lotofacil-utils';
import { FILTROS_PADRAO, FiltrosGeracao } from '@/types/lotofacil';

interface BacktestResult {
  totalJogosTested: number;
  totalConcursos: number;
  distribuicao: { [key: number]: number };
  melhorConcurso: { concurso: number; acertos: number } | null;
  mediaAcertos: number;
  lucratividade: number;
  jogosVencedores: number;
}

export function BacktestFiltros() {
  const { resultados, isLoading } = useLotofacil();
  const [janela, setJanela] = useState('100');
  const [qtdJogos, setQtdJogos] = useState('10');
  const [rodando, setRodando] = useState(false);
  const [resultado, setResultado] = useState<BacktestResult | null>(null);

  // Filter state
  const [filtros, setFiltros] = useState<FiltrosGeracao>({ ...FILTROS_PADRAO });
  const [usarQuentes, setUsarQuentes] = useState(true);
  const [usarFrias, setUsarFrias] = useState(true);

  const updateFiltro = (key: keyof FiltrosGeracao, value: number | boolean) => {
    setFiltros(prev => ({ ...prev, [key]: value }));
  };

  const rodarBacktest = () => {
    if (!resultados || resultados.length < 20) return;
    setRodando(true);
    setResultado(null);

    setTimeout(() => {
      const qtdConcursos = Math.min(parseInt(janela), resultados.length - 15);
      const jogosPerConcurso = parseInt(qtdJogos);

      const distribuicao: { [key: number]: number } = {};
      for (let i = 0; i <= 15; i++) distribuicao[i] = 0;

      let totalAcertos = 0;
      let totalJogos = 0;
      let melhor: { concurso: number; acertos: number } | null = null;
      let jogosVencedores = 0;

      // For each historical contest, generate games using data BEFORE it and test
      for (let i = 0; i < qtdConcursos; i++) {
        const concursoAtual = resultados[i];
        const resultadoAtual = concursoAtual.dezenas.map(d => parseInt(d));

        // Use data from contests AFTER this one (older) to generate
        const dadosHistoricos = resultados.slice(i + 1);
        if (dadosHistoricos.length < 15) continue;

        const temp = analisarTemperatura(dadosHistoricos, 15);

        const filtrosAjustados: FiltrosGeracao = {
          ...filtros,
          usarQuentes,
          usarFrias,
          evitarRepeticao: true,
        };

        const jogosGerados: number[][] = [];
        for (let j = 0; j < jogosPerConcurso; j++) {
          const jogo = gerarJogoInteligente(temp, filtrosAjustados, 15, jogosGerados);
          jogosGerados.push(jogo);

          const acertos = calcularAcertos(jogo, resultadoAtual);
          distribuicao[acertos] = (distribuicao[acertos] || 0) + 1;
          totalAcertos += acertos;
          totalJogos++;

          if (acertos >= 11) jogosVencedores++;

          if (!melhor || acertos > melhor.acertos) {
            melhor = { concurso: concursoAtual.concurso, acertos };
          }
        }
      }

      const mediaAcertos = totalJogos > 0 ? totalAcertos / totalJogos : 0;

      // Simple profitability estimate
      const custoPorJogo = 3.0;
      const premios: { [key: number]: number } = { 15: 1500000, 14: 1200, 13: 30, 12: 12, 11: 6 };
      let ganhoTotal = 0;
      for (let acertos = 11; acertos <= 15; acertos++) {
        ganhoTotal += (distribuicao[acertos] || 0) * (premios[acertos] || 0);
      }
      const custoTotal = totalJogos * custoPorJogo;
      const lucratividade = custoTotal > 0 ? ((ganhoTotal - custoTotal) / custoTotal) * 100 : 0;

      setResultado({
        totalJogosTested: totalJogos,
        totalConcursos: qtdConcursos,
        distribuicao,
        melhorConcurso: melhor,
        mediaAcertos,
        lucratividade,
        jogosVencedores,
      });

      setRodando(false);
    }, 200);
  };

  const maxDist = resultado ? Math.max(...Object.values(resultado.distribuicao)) : 1;

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl md:text-2xl font-bold text-foreground flex items-center gap-2">
          <FlaskConical className="w-6 h-6 text-primary" />
          Backtest de Filtros
        </h2>
        <p className="text-sm text-muted-foreground">
          Teste combinações de filtros contra o histórico real da Lotofácil
        </p>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Configuração de Filtros</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-xs">Pares: {filtros.paresMin} - {filtros.paresMax}</Label>
              <Slider
                min={0} max={15} step={1}
                value={[filtros.paresMin, filtros.paresMax]}
                onValueChange={([min, max]) => { updateFiltro('paresMin', min); updateFiltro('paresMax', max); }}
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">Soma: {filtros.somaMin} - {filtros.somaMax}</Label>
              <Slider
                min={120} max={280} step={5}
                value={[filtros.somaMin, filtros.somaMax]}
                onValueChange={([min, max]) => { updateFiltro('somaMin', min); updateFiltro('somaMax', max); }}
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">Moldura: {filtros.molduraMin} - {filtros.molduraMax}</Label>
              <Slider
                min={0} max={16} step={1}
                value={[filtros.molduraMin, filtros.molduraMax]}
                onValueChange={([min, max]) => { updateFiltro('molduraMin', min); updateFiltro('molduraMax', max); }}
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">Primos: {filtros.primosMin} - {filtros.primosMax}</Label>
              <Slider
                min={0} max={9} step={1}
                value={[filtros.primosMin, filtros.primosMax]}
                onValueChange={([min, max]) => { updateFiltro('primosMin', min); updateFiltro('primosMax', max); }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <Switch checked={usarQuentes} onCheckedChange={setUsarQuentes} />
              <Label className="text-xs">Priorizar quentes</Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={usarFrias} onCheckedChange={setUsarFrias} />
              <Label className="text-xs">Incluir frias</Label>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Select value={janela} onValueChange={setJanela}>
              <SelectTrigger className="w-[160px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="50">50 concursos</SelectItem>
                <SelectItem value="100">100 concursos</SelectItem>
                <SelectItem value="200">200 concursos</SelectItem>
                <SelectItem value="500">500 concursos</SelectItem>
              </SelectContent>
            </Select>
            <Select value={qtdJogos} onValueChange={setQtdJogos}>
              <SelectTrigger className="w-[160px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="5">5 jogos/concurso</SelectItem>
                <SelectItem value="10">10 jogos/concurso</SelectItem>
                <SelectItem value="20">20 jogos/concurso</SelectItem>
              </SelectContent>
            </Select>
            <Button onClick={rodarBacktest} disabled={rodando || isLoading} className="gap-2">
              {rodando ? (
                <><span className="animate-spin">⏳</span>Rodando...</>
              ) : (
                <><Play className="w-4 h-4" />Rodar Backtest</>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      {resultado && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
          {/* Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: 'Jogos Testados', value: resultado.totalJogosTested.toLocaleString(), icon: FlaskConical, color: 'text-primary' },
              { label: 'Média de Acertos', value: resultado.mediaAcertos.toFixed(2), icon: TrendingUp, color: 'text-accent' },
              { label: 'Jogos Premiados (11+)', value: resultado.jogosVencedores.toLocaleString(), icon: Trophy, color: 'text-warning' },
              { label: 'Lucratividade Est.', value: `${resultado.lucratividade.toFixed(1)}%`, icon: resultado.lucratividade >= 0 ? TrendingUp : AlertTriangle, color: resultado.lucratividade >= 0 ? 'text-accent' : 'text-destructive' },
            ].map((stat, i) => (
              <Card key={i}>
                <CardContent className="p-3 md:p-4 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center">
                    <stat.icon className={`w-4 h-4 ${stat.color}`} />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">{stat.label}</p>
                    <p className="text-lg font-bold text-foreground">{stat.value}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {resultado.melhorConcurso && (
            <Card className="border-warning/30 bg-warning/5">
              <CardContent className="p-3 flex items-center gap-3">
                <Trophy className="w-5 h-5 text-warning" />
                <p className="text-sm text-foreground">
                  Melhor resultado: <span className="font-bold">{resultado.melhorConcurso.acertos} acertos</span> no concurso #{resultado.melhorConcurso.concurso}
                </p>
              </CardContent>
            </Card>
          )}

          {/* Distribution */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Distribuição de Acertos</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-1.5">
                {Object.entries(resultado.distribuicao)
                  .filter(([_, count]) => count > 0)
                  .sort((a, b) => parseInt(b[0]) - parseInt(a[0]))
                  .map(([acertos, count]) => {
                    const pct = (count / resultado.totalJogosTested) * 100;
                    const isPremio = parseInt(acertos) >= 11;
                    return (
                      <div key={acertos} className="flex items-center gap-2">
                        <span className={`text-xs font-mono w-8 text-right ${isPremio ? 'text-warning font-bold' : 'text-muted-foreground'}`}>
                          {acertos}
                        </span>
                        <div className="flex-1 h-5 bg-muted rounded-full overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${(count / maxDist) * 100}%` }}
                            transition={{ duration: 0.5, delay: parseInt(acertos) * 0.03 }}
                            className={`h-full rounded-full flex items-center justify-end pr-2 ${
                              isPremio ? 'bg-warning/70' : 'bg-primary/50'
                            }`}
                          >
                            {count > 0 && (
                              <span className="text-[10px] font-bold text-foreground">{count}</span>
                            )}
                          </motion.div>
                        </div>
                        <span className="text-xs text-muted-foreground w-12">{pct.toFixed(1)}%</span>
                      </div>
                    );
                  })}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  );
}
