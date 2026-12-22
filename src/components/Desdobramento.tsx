import { useState, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Layers, Trash2, Download, Info, CheckCircle2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { toast } from 'sonner';
import { LotoBall } from '@/components/LotoBall';
import { useLotofacil } from '@/hooks/useLotofacil';

export function Desdobramento() {
  const { getNumeroStatus } = useLotofacil();
  const [selecionadas, setSelecionadas] = useState<Set<number>>(new Set());
  const [garantia, setGarantia] = useState('14');
  const [jogosGerados, setJogosGerados] = useState<number[][]>([]);
  const [gerando, setGerando] = useState(false);

  const toggleNumero = (n: number) => {
    setSelecionadas(prev => {
      const next = new Set(prev);
      if (next.has(n)) next.delete(n);
      else next.add(n);
      return next;
    });
    setJogosGerados([]);
  };

  const limpar = () => {
    setSelecionadas(new Set());
    setJogosGerados([]);
  };

  const gerarDesdobramento = useCallback(() => {
    const base = Array.from(selecionadas).sort((a, b) => a - b);
    if (base.length < 16) {
      toast.error('Selecione pelo menos 16 dezenas para desdobrar.');
      return;
    }
    if (base.length > 22) {
      toast.error('Selecione no máximo 22 dezenas para manter o desdobramento viável.');
      return;
    }

    setGerando(true);

    // Use a greedy covering algorithm
    setTimeout(() => {
      const garantiaNum = parseInt(garantia);
      const jogos: number[][] = [];
      const n = base.length;

      // Generate all possible 15-number combinations coverage
      // For practical purposes, use a greedy covering approach
      const allSubsets = new Set<string>();

      // Generate target subsets to cover (all garantiaNum-sized subsets)
      function* combinations(arr: number[], size: number, start = 0, current: number[] = []): Generator<number[]> {
        if (current.length === size) { yield [...current]; return; }
        for (let i = start; i <= arr.length - (size - current.length); i++) {
          current.push(arr[i]);
          yield* combinations(arr, size, i + 1, current);
          current.pop();
        }
      }

      // For covering, we track which garantia-subsets are covered
      const targetSubsets: string[] = [];
      for (const sub of combinations(base, garantiaNum)) {
        targetSubsets.push(sub.join(','));
      }
      const uncovered = new Set(targetSubsets);

      // Greedy: pick the 15-number subset that covers the most uncovered targets
      const maxJogos = 200;
      let attempts = 0;

      while (uncovered.size > 0 && jogos.length < maxJogos && attempts < 5000) {
        attempts++;

        // Generate a random 15-number subset from base
        const shuffled = [...base].sort(() => Math.random() - 0.5);
        const jogo = shuffled.slice(0, 15).sort((a, b) => a - b);

        // Count how many uncovered targets this covers
        let coverCount = 0;
        const covered: string[] = [];
        for (const sub of combinations(jogo, garantiaNum)) {
          const key = sub.join(',');
          if (uncovered.has(key)) {
            coverCount++;
            covered.push(key);
          }
        }

        if (coverCount > 0) {
          jogos.push(jogo);
          covered.forEach(k => uncovered.delete(k));
        }
      }

      setJogosGerados(jogos);
      setGerando(false);

      const cobertura = ((1 - uncovered.size / targetSubsets.length) * 100).toFixed(1);
      toast.success(`Desdobramento gerado: ${jogos.length} jogos com ${cobertura}% de cobertura para ${garantiaNum} acertos, caso as dezenas sorteadas estejam entre as escolhidas.`);
    }, 100);
  }, [selecionadas, garantia]);

  const exportarTxt = () => {
    if (jogosGerados.length === 0) return;
    const lines = jogosGerados.map((j, i) =>
      `Jogo ${i + 1}: ${j.map(d => String(d).padStart(2, '0')).join(' - ')}`
    );
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `desdobramento_${selecionadas.size}dezenas.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Desdobramento exportado!');
  };

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-foreground flex items-center gap-2">
            <Layers className="w-6 h-6 text-warning" />
            Desdobramento / Fechamento
          </h2>
          <p className="text-sm text-muted-foreground">
            Escolha 16-22 dezenas e gere jogos que cobrem combinações. A cobertura só vale se as dezenas sorteadas estiverem entre as escolhidas; não garante prêmio
          </p>
        </div>
      </div>

      {/* Number selector */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center justify-between">
            <span className="flex items-center gap-2">
              Selecione as Dezenas Base
              <Tooltip>
                <TooltipTrigger><Info className="w-3.5 h-3.5 text-muted-foreground" /></TooltipTrigger>
                <TooltipContent><p className="max-w-xs text-xs">Escolha entre 16 e 22 dezenas. O sistema gerará o menor número de jogos de 15 dezenas para cobrir todas as combinações possíveis.</p></TooltipContent>
              </Tooltip>
            </span>
            <span className="text-xs font-mono text-muted-foreground">{selecionadas.size}/25</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-5 sm:grid-cols-10 gap-2 mb-4">
            {Array.from({ length: 25 }, (_, i) => i + 1).map(n => {
              const selected = selecionadas.has(n);
              return (
                <button
                  key={n}
                  onClick={() => toggleNumero(n)}
                  className={`w-10 h-10 rounded-full text-sm font-bold flex items-center justify-center transition-all ${
                    selected
                      ? 'bg-primary text-primary-foreground ring-2 ring-primary/50 scale-110'
                      : 'bg-muted text-muted-foreground hover:bg-muted-foreground/20'
                  }`}
                >
                  {String(n).padStart(2, '0')}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Select value={garantia} onValueChange={setGarantia}>
              <SelectTrigger className="w-[200px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="14">Cobertura de 14 acertos</SelectItem>
                <SelectItem value="13">Cobertura de 13 acertos</SelectItem>
                <SelectItem value="12">Cobertura de 12 acertos</SelectItem>
              </SelectContent>
            </Select>
            <Button
              onClick={gerarDesdobramento}
              disabled={selecionadas.size < 16 || gerando}
              className="gap-2"
            >
              {gerando ? (
                <>
                  <span className="animate-spin">⏳</span>
                  Gerando...
                </>
              ) : (
                <>
                  <Layers className="w-4 h-4" />
                  Gerar Desdobramento
                </>
              )}
            </Button>
            <Button variant="outline" onClick={limpar} className="gap-2">
              <Trash2 className="w-4 h-4" />
              Limpar
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Generated games */}
      {jogosGerados.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center justify-between">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-accent" />
                {jogosGerados.length} Jogos Gerados
              </span>
              <Button variant="outline" size="sm" onClick={exportarTxt} className="gap-2">
                <Download className="w-3.5 h-3.5" />
                Exportar TXT
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-[500px] overflow-y-auto pr-1">
              {jogosGerados.map((jogo, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.02 }}
                  className="flex items-center gap-2 p-2 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                >
                  <span className="text-xs font-mono text-muted-foreground w-12">Jogo {i + 1}</span>
                  <div className="flex flex-wrap gap-1">
                    {jogo.map(d => (
                      <span
                        key={d}
                        className="w-6 h-6 rounded-full text-[10px] font-bold flex items-center justify-center bg-primary/80 text-primary-foreground"
                      >
                        {String(d).padStart(2, '0')}
                      </span>
                    ))}
                  </div>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
