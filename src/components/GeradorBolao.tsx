import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users,
  Plus,
  Trash2,
  Download,
  Dices,
  RefreshCw,
  Edit2,
  Check,
  X,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatCurrency, generateId, gerarJogoInteligente, shuffleArray } from '@/lib/lotofacil-utils';
import { PRECOS_LOTOFACIL, Participante } from '@/types/lotofacil';
import { useLotofacil } from '@/hooks/useLotofacil';
import { useToast } from '@/hooks/use-toast';
import { jsPDF } from 'jspdf';
import { LotoBall } from '@/components/LotoBall';

interface JogoBolao {
  id: string;
  dezenas: number[];
}

export function GeradorBolao() {
  const { toast } = useToast();
  const { temperatura } = useLotofacil();

  const [qtdDezenas, setQtdDezenas] = useState(15);
  const [qtdJogos, setQtdJogos] = useState(1);
  const [jogos, setJogos] = useState<JogoBolao[]>([]);
  const [participantes, setParticipantes] = useState<Participante[]>([]);
  const [novoNome, setNovoNome] = useState('');
  const [nomeBolao, setNomeBolao] = useState('Meu Bolão Lotofácil');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editNome, setEditNome] = useState('');
  const [gerando, setGerando] = useState(false);

  const precoPorJogo = PRECOS_LOTOFACIL[qtdDezenas] || 3.5;
  const custoTotal = precoPorJogo * qtdJogos;
  const custoPorParticipante = participantes.length > 0 ? custoTotal / participantes.length : 0;

  const handleGerarJogos = () => {
    if (!temperatura) {
      toast({ title: 'Aguarde', description: 'Carregando dados...', variant: 'destructive' });
      return;
    }
    setGerando(true);

    const novosJogos: JogoBolao[] = [];
    const filtros = {
      paresMin: 5, paresMax: 10,
      somaMin: 170, somaMax: 220,
      molduraMin: 6, molduraMax: 12,
      primosMin: 3, primosMax: 7,
      usarQuentes: true, usarFrias: true, evitarRepeticao: true,
    };

    for (let i = 0; i < qtdJogos; i++) {
      const existentes = novosJogos.map(j => j.dezenas);
      const dezenas = gerarJogoInteligente(temperatura, filtros, qtdDezenas, existentes);
      novosJogos.push({ id: generateId(), dezenas });
    }

    setJogos(novosJogos);
    setGerando(false);
    toast({ title: 'Jogos gerados!', description: `${qtdJogos} jogo(s) com ${qtdDezenas} dezenas` });
  };

  const handleAdicionarParticipante = () => {
    if (!novoNome.trim()) {
      toast({ title: 'Erro', description: 'Informe o nome do participante', variant: 'destructive' });
      return;
    }
    setParticipantes(prev => [...prev, { id: generateId(), nome: novoNome.trim(), cotas: 1 }]);
    setNovoNome('');
  };

  const handleRemoverParticipante = (id: string) => {
    setParticipantes(prev => prev.filter(p => p.id !== id));
  };

  const handleSalvarEdicao = () => {
    if (!editingId) return;
    setParticipantes(prev => prev.map(p =>
      p.id === editingId ? { ...p, nome: editNome.trim() } : p
    ));
    setEditingId(null);
    setEditNome('');
  };

  const gerarPDF = () => {
    if (jogos.length === 0) {
      toast({ title: 'Erro', description: 'Gere os jogos antes de exportar', variant: 'destructive' });
      return;
    }

    const doc = new jsPDF();
    const dataAtual = new Date().toLocaleDateString('pt-BR');

    // Header
    doc.setFillColor(147, 0, 137);
    doc.rect(0, 0, 210, 40, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(24);
    doc.setFont('helvetica', 'bold');
    doc.text('LOTO EXPERT PRO', 105, 18, { align: 'center' });
    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.text('Gerador de Bolão', 105, 30, { align: 'center' });

    // Info
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text(nomeBolao, 20, 55);

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Data: ${dataAtual}`, 20, 65);
    doc.text(`Dezenas por jogo: ${qtdDezenas}`, 20, 72);
    doc.text(`Quantidade de jogos: ${qtdJogos}`, 20, 79);
    doc.text(`Preço por jogo: ${formatCurrency(precoPorJogo)}`, 20, 86);
    doc.text(`Custo total: ${formatCurrency(custoTotal)}`, 20, 93);
    if (participantes.length > 0) {
      doc.text(`Participantes: ${participantes.length}`, 20, 100);
      doc.text(`Custo por participante: ${formatCurrency(custoPorParticipante)}`, 20, 107);
    }

    // Separator
    doc.setDrawColor(147, 0, 137);
    doc.setLineWidth(0.5);
    let yPos = participantes.length > 0 ? 115 : 100;
    doc.line(20, yPos, 190, yPos);
    yPos += 10;

    // Games
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('Jogos do Bolão', 20, yPos);
    yPos += 10;

    jogos.forEach((jogo, idx) => {
      if (yPos > 265) { doc.addPage(); yPos = 20; }
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.text(`Jogo ${idx + 1}:`, 20, yPos);
      doc.setFont('helvetica', 'normal');
      doc.text(jogo.dezenas.map(d => d.toString().padStart(2, '0')).join(' - '), 45, yPos);
      yPos += 8;
    });

    // Participants
    if (participantes.length > 0) {
      yPos += 5;
      if (yPos > 250) { doc.addPage(); yPos = 20; }
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('Participantes', 20, yPos);
      yPos += 10;

      doc.setFillColor(240, 240, 240);
      doc.rect(20, yPos - 5, 170, 10, 'F');
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.text('Nome', 25, yPos + 2);
      doc.text('Valor a Pagar', 140, yPos + 2);
      yPos += 12;

      doc.setFont('helvetica', 'normal');
      participantes.forEach((p, idx) => {
        if (yPos > 270) { doc.addPage(); yPos = 20; }
        if (idx % 2 === 0) {
          doc.setFillColor(250, 250, 250);
          doc.rect(20, yPos - 5, 170, 8, 'F');
        }
        doc.text(p.nome, 25, yPos);
        doc.text(formatCurrency(custoPorParticipante), 140, yPos);
        yPos += 10;
      });
    }

    // Footer
    doc.setFontSize(8);
    doc.setTextColor(128, 128, 128);
    doc.text('Gerado por Loto Expert Pro V12 - Senior Edition', 105, 285, { align: 'center' });

    doc.save(`bolao_${nomeBolao.replace(/\s+/g, '_')}_${dataAtual.replace(/\//g, '-')}.pdf`);
    toast({ title: 'PDF Gerado!', description: 'O relatório foi baixado com sucesso.' });
  };

  const dezenasOptions = [15, 16, 17, 18, 19, 20];
  const jogosOptions = [1, 2, 3, 5, 10, 15, 20, 30, 50];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Dices className="w-6 h-6 text-accent" />
          Gerador de Bolão
        </h2>
        <p className="text-muted-foreground">
          Gere jogos inteligentes para o bolão e divida os custos entre os participantes
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Config */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-sm">Configuração</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Nome do Bolão</Label>
              <Input
                value={nomeBolao}
                onChange={e => setNomeBolao(e.target.value)}
                placeholder="Ex: Bolão do Escritório"
              />
            </div>

            <div className="space-y-2">
              <Label>Dezenas por Jogo</Label>
              <Select value={qtdDezenas.toString()} onValueChange={v => setQtdDezenas(Number(v))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {dezenasOptions.map(d => (
                    <SelectItem key={d} value={d.toString()}>
                      {d} dezenas — {formatCurrency(PRECOS_LOTOFACIL[d] || 0)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Quantidade de Jogos</Label>
              <Select value={qtdJogos.toString()} onValueChange={v => setQtdJogos(Number(v))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {jogosOptions.map(q => (
                    <SelectItem key={q} value={q.toString()}>
                      {q} jogo{q > 1 ? 's' : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Cost summary */}
            <div className="p-3 rounded-lg bg-muted/50 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Preço por jogo:</span>
                <span className="font-mono font-semibold">{formatCurrency(precoPorJogo)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Custo total:</span>
                <span className="font-mono font-bold text-primary">{formatCurrency(custoTotal)}</span>
              </div>
              {participantes.length > 0 && (
                <div className="flex justify-between text-sm border-t border-border pt-2">
                  <span className="text-muted-foreground">Por participante ({participantes.length}):</span>
                  <span className="font-mono font-bold text-accent">{formatCurrency(custoPorParticipante)}</span>
                </div>
              )}
            </div>

            <Button
              onClick={handleGerarJogos}
              className="w-full"
              disabled={gerando}
            >
              {gerando ? (
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4 mr-2" />
              )}
              Gerar Jogos IA
            </Button>

            {/* Participants */}
            <div className="border-t border-border pt-4 space-y-2">
              <Label>Participantes</Label>
              <div className="flex gap-2">
                <Input
                  value={novoNome}
                  onChange={e => setNovoNome(e.target.value)}
                  placeholder="Nome"
                  onKeyDown={e => e.key === 'Enter' && handleAdicionarParticipante()}
                  className="flex-1"
                />
                <Button size="icon" onClick={handleAdicionarParticipante}>
                  <Plus className="w-4 h-4" />
                </Button>
              </div>

              {participantes.length > 0 && (
                <div className="space-y-1 max-h-48 overflow-y-auto">
                  <AnimatePresence>
                    {participantes.map(p => (
                      <motion.div
                        key={p.id}
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="flex items-center justify-between gap-2 py-1.5 px-2 rounded bg-muted/30 group"
                      >
                        {editingId === p.id ? (
                          <>
                            <Input
                              value={editNome}
                              onChange={e => setEditNome(e.target.value)}
                              className="h-7 text-sm flex-1"
                              autoFocus
                            />
                            <Button variant="ghost" size="icon" className="w-6 h-6" onClick={handleSalvarEdicao}>
                              <Check className="w-3 h-3 text-accent" />
                            </Button>
                            <Button variant="ghost" size="icon" className="w-6 h-6" onClick={() => setEditingId(null)}>
                              <X className="w-3 h-3" />
                            </Button>
                          </>
                        ) : (
                          <>
                            <span className="text-sm truncate flex-1">{p.nome}</span>
                            <span className="text-xs font-mono text-accent">{formatCurrency(custoPorParticipante)}</span>
                            <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                              <Button variant="ghost" size="icon" className="w-6 h-6" onClick={() => { setEditingId(p.id); setEditNome(p.nome); }}>
                                <Edit2 className="w-3 h-3" />
                              </Button>
                              <Button variant="ghost" size="icon" className="w-6 h-6" onClick={() => handleRemoverParticipante(p.id)}>
                                <Trash2 className="w-3 h-3 text-destructive" />
                              </Button>
                            </div>
                          </>
                        )}
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Games */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-sm">
              Jogos Gerados ({jogos.length})
            </CardTitle>
            <div className="flex gap-2">
              {jogos.length > 0 && (
                <>
                  <Button variant="outline" size="sm" onClick={() => setJogos([])}>
                    <Trash2 className="w-4 h-4 mr-2" />
                    Limpar
                  </Button>
                  <Button size="sm" onClick={gerarPDF} className="bg-accent text-accent-foreground hover:bg-accent/90">
                    <Download className="w-4 h-4 mr-2" />
                    Exportar PDF
                  </Button>
                </>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {jogos.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Dices className="w-12 h-12 mx-auto mb-4 opacity-30" />
                <p>Nenhum jogo gerado</p>
                <p className="text-sm">Configure e clique em "Gerar Jogos IA"</p>
              </div>
            ) : (
              <div className="space-y-3">
                {jogos.map((jogo, idx) => (
                  <motion.div
                    key={jogo.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className="p-3 rounded-lg border bg-muted/20"
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-xs font-bold text-muted-foreground">JOGO {idx + 1}</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {jogo.dezenas.map(d => (
                        <div
                          key={d}
                          className="w-9 h-9 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold"
                        >
                          {d.toString().padStart(2, '0')}
                        </div>
                      ))}
                    </div>
                  </motion.div>
                ))}

                {/* Summary footer */}
                <div className="mt-4 p-4 bg-muted/30 rounded-lg grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <div className="text-xs text-muted-foreground">Jogos</div>
                    <div className="text-lg font-bold font-mono">{jogos.length}</div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">Dezenas/Jogo</div>
                    <div className="text-lg font-bold font-mono">{qtdDezenas}</div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">Custo Total</div>
                    <div className="text-lg font-bold font-mono text-primary">{formatCurrency(custoTotal)}</div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">
                      {participantes.length > 0 ? `Por Pessoa (${participantes.length})` : 'Participantes'}
                    </div>
                    <div className="text-lg font-bold font-mono text-accent">
                      {participantes.length > 0 ? formatCurrency(custoPorParticipante) : '—'}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
