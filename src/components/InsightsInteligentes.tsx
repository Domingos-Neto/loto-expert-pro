import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Brain, TrendingUp, Repeat, Target, AlertTriangle, Zap, Flame, Snowflake } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { TemperaturaAnalise, Concurso } from '@/types/lotofacil';
import { SOMA_MEDIA } from '@/types/lotofacil';

interface Props {
  temperatura: TemperaturaAnalise | null;
  resultados: Concurso[];
  atrasos: Map<number, number>;
  ciclo: { dezenasFaltantes: number[]; status: string; concursosNoCiclo: number } | null;
}

interface Insight {
  icon: typeof Brain;
  text: string;
  tipo: 'info' | 'alert' | 'positive';
}

export function InsightsInteligentes({ temperatura, resultados, atrasos, ciclo }: Props) {
  const insights = useMemo(() => {
    const msgs: Insight[] = [];
    if (!resultados || resultados.length < 2 || !temperatura) return msgs;

    const ultimo = resultados[0].dezenas.map(d => parseInt(d));
    const penultimo = resultados[1].dezenas.map(d => parseInt(d));
    const repetidas = ultimo.filter(d => penultimo.includes(d)).length;

    // Repetition insight
    if (repetidas >= 10) {
      msgs.push({ icon: Repeat, text: `Alta repetição detectada: ${repetidas} dezenas se mantiveram no último concurso`, tipo: 'alert' });
    } else if (repetidas <= 5) {
      msgs.push({ icon: Repeat, text: `Baixa repetição no último concurso: apenas ${repetidas} dezenas se mantiveram`, tipo: 'info' });
    } else {
      msgs.push({ icon: Repeat, text: `${repetidas} dezenas repetiram entre os dois últimos concursos (padrão normal)`, tipo: 'positive' });
    }

    // Cycle insight
    if (ciclo) {
      if (ciclo.dezenasFaltantes.length <= 5 && ciclo.dezenasFaltantes.length > 0) {
        msgs.push({ icon: Target, text: `Ciclo próximo do fechamento! Faltam apenas ${ciclo.dezenasFaltantes.length} dezenas: ${ciclo.dezenasFaltantes.join(', ')}`, tipo: 'alert' });
      } else if (ciclo.dezenasFaltantes.length > 15) {
        msgs.push({ icon: Target, text: `Novo ciclo iniciado com ${ciclo.dezenasFaltantes.length} dezenas ainda faltando`, tipo: 'info' });
      }
    }

    // Temperature dominance
    const quentesNoUltimo = ultimo.filter(d => temperatura.quentes.includes(d)).length;
    if (quentesNoUltimo >= 8) {
      msgs.push({ icon: Flame, text: `Números quentes dominando: ${quentesNoUltimo} das 15 dezenas sorteadas eram quentes`, tipo: 'alert' });
    } else if (quentesNoUltimo <= 3) {
      msgs.push({ icon: Snowflake, text: `Resultado frio: apenas ${quentesNoUltimo} dezenas quentes saíram no último concurso`, tipo: 'info' });
    }

    // Soma insight
    const soma = ultimo.reduce((a, b) => a + b, 0);
    if (Math.abs(soma - SOMA_MEDIA) > 20) {
      msgs.push({ icon: TrendingUp, text: `Soma do último concurso (${soma}) ${soma > SOMA_MEDIA ? 'acima' : 'abaixo'} da média histórica (${SOMA_MEDIA})`, tipo: 'info' });
    }

    // Delay insight
    if (atrasos && atrasos.size > 0) {
      const maxAtraso = Math.max(...Array.from(atrasos.values()));
      if (maxAtraso >= 6) {
        const atrasadas = Array.from(atrasos.entries()).filter(([, v]) => v >= 6).map(([k]) => k);
        msgs.push({ icon: AlertTriangle, text: `${atrasadas.length} dezena(s) com atraso significativo (${maxAtraso}+ concursos): ${atrasadas.slice(0, 5).join(', ')}`, tipo: 'alert' });
      }
    }

    // Consecutive check
    const sorted = [...ultimo].sort((a, b) => a - b);
    let maxConsec = 1, cur = 1;
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i] === sorted[i - 1] + 1) { cur++; maxConsec = Math.max(maxConsec, cur); }
      else cur = 1;
    }
    if (maxConsec >= 4) {
      msgs.push({ icon: Zap, text: `Sequência de ${maxConsec} consecutivos no último resultado — padrão incomum`, tipo: 'alert' });
    } else {
      msgs.push({ icon: Zap, text: 'Recomendado evitar padrões consecutivos longos (máx 3-4)', tipo: 'positive' });
    }

    return msgs;
  }, [resultados, temperatura, atrasos, ciclo]);

  if (insights.length === 0) return null;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          <Brain className="w-4 h-4 text-primary" />
          Insights Inteligentes
          <span className="text-[10px] text-muted-foreground font-normal ml-auto">Baseado nos dados atuais</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-1.5">
        {insights.map((insight, i) => {
          const Icon = insight.icon;
          const colorClass = insight.tipo === 'alert' ? 'text-warning' : insight.tipo === 'positive' ? 'text-accent' : 'text-muted-foreground';
          const bgClass = insight.tipo === 'alert' ? 'bg-warning/5 border-warning/20' : insight.tipo === 'positive' ? 'bg-accent/5 border-accent/20' : 'bg-muted/30 border-border/30';
          return (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.08 }}
              className={`flex items-start gap-2 p-2 rounded-lg border ${bgClass}`}
            >
              <Icon className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${colorClass}`} />
              <p className={`text-xs leading-relaxed ${colorClass}`}>{insight.text}</p>
            </motion.div>
          );
        })}
      </CardContent>
    </Card>
  );
}
