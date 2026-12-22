import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Users, 
  Plus, 
  Trash2, 
  Calculator, 
  FileText, 
  Download,
  Edit2,
  Check,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { formatCurrency, generateId } from '@/lib/lotofacil-utils';
import { Participante } from '@/types/lotofacil';
import { useToast } from '@/hooks/use-toast';
import { jsPDF } from 'jspdf';

export function CalculadoraBolao() {
  const { toast } = useToast();
  const [participantes, setParticipantes] = useState<Participante[]>([]);
  const [nomeBolao, setNomeBolao] = useState('Meu Bolão Lotofácil');
  const [valorTotal, setValorTotal] = useState('');
  const [novoNome, setNovoNome] = useState('');
  const [novasCotas, setNovasCotas] = useState('1');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editNome, setEditNome] = useState('');
  const [editCotas, setEditCotas] = useState('');

  const totalCotas = useMemo(() => 
    participantes.reduce((acc, p) => acc + p.cotas, 0), 
    [participantes]
  );

  const valorPorCota = useMemo(() => {
    const total = parseFloat(valorTotal.replace(/[^\d,.-]/g, '').replace(',', '.')) || 0;
    if (totalCotas === 0) return 0;
    return total / totalCotas;
  }, [valorTotal, totalCotas]);

  const valorTotalNum = useMemo(() => {
    return parseFloat(valorTotal.replace(/[^\d,.-]/g, '').replace(',', '.')) || 0;
  }, [valorTotal]);

  const handleAdicionarParticipante = () => {
    if (!novoNome.trim()) {
      toast({
        title: 'Erro',
        description: 'Informe o nome do participante',
        variant: 'destructive',
      });
      return;
    }

    const cotas = parseFloat(novasCotas.replace(',', '.')) || 1;
    if (cotas <= 0) {
      toast({
        title: 'Erro',
        description: 'Quantidade de cotas deve ser maior que zero',
        variant: 'destructive',
      });
      return;
    }

    const novoParticipante: Participante = {
      id: generateId(),
      nome: novoNome.trim(),
      cotas,
    };

    setParticipantes(prev => [...prev, novoParticipante]);
    setNovoNome('');
    setNovasCotas('1');

    toast({
      title: 'Participante adicionado!',
      description: `${novoParticipante.nome} foi adicionado ao bolão.`,
    });
  };

  const handleRemoverParticipante = (id: string) => {
    setParticipantes(prev => prev.filter(p => p.id !== id));
  };

  const handleEditarParticipante = (participante: Participante) => {
    setEditingId(participante.id);
    setEditNome(participante.nome);
    setEditCotas(participante.cotas.toString());
  };

  const handleSalvarEdicao = () => {
    if (!editingId) return;

    const cotas = parseFloat(editCotas.replace(',', '.')) || 1;
    
    setParticipantes(prev => prev.map(p => 
      p.id === editingId 
        ? { ...p, nome: editNome.trim(), cotas }
        : p
    ));
    
    setEditingId(null);
    setEditNome('');
    setEditCotas('');
  };

  const handleCancelarEdicao = () => {
    setEditingId(null);
    setEditNome('');
    setEditCotas('');
  };

  const handleLimparTudo = () => {
    setParticipantes([]);
    setValorTotal('');
  };

  const gerarPDF = () => {
    if (participantes.length === 0) {
      toast({
        title: 'Erro',
        description: 'Adicione participantes antes de gerar o relatório',
        variant: 'destructive',
      });
      return;
    }

    const doc = new jsPDF();
    const dataAtual = new Date().toLocaleDateString('pt-BR');
    
    // Header
    doc.setFillColor(147, 0, 137); // #930089
    doc.rect(0, 0, 210, 40, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(24);
    doc.setFont('helvetica', 'bold');
    doc.text('LOTO EXPERT PRO', 105, 18, { align: 'center' });
    
    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.text('Relatório de Rateio do Bolão', 105, 30, { align: 'center' });

    // Informações do Bolão
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text(nomeBolao, 20, 55);

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Data: ${dataAtual}`, 20, 65);
    doc.text(`Total de Participantes: ${participantes.length}`, 20, 72);
    doc.text(`Total de Cotas: ${totalCotas}`, 20, 79);
    doc.text(`Valor Total: ${formatCurrency(valorTotalNum)}`, 20, 86);
    doc.text(`Valor por Cota: ${formatCurrency(valorPorCota)}`, 20, 93);

    // Linha separadora
    doc.setDrawColor(147, 0, 137);
    doc.setLineWidth(0.5);
    doc.line(20, 100, 190, 100);

    // Tabela de Participantes
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('Participantes', 20, 112);

    // Cabeçalho da tabela
    const tableTop = 120;
    doc.setFillColor(240, 240, 240);
    doc.rect(20, tableTop, 170, 10, 'F');
    
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('Nome', 25, tableTop + 7);
    doc.text('Cotas', 95, tableTop + 7);
    doc.text('% Part.', 120, tableTop + 7);
    doc.text('Valor a Receber', 145, tableTop + 7);

    // Linhas da tabela
    doc.setFont('helvetica', 'normal');
    let yPos = tableTop + 18;

    participantes.forEach((p, index) => {
      if (yPos > 270) {
        doc.addPage();
        yPos = 20;
      }

      const percentual = totalCotas > 0 ? (p.cotas / totalCotas) * 100 : 0;
      const valorReceber = p.cotas * valorPorCota;

      if (index % 2 === 0) {
        doc.setFillColor(250, 250, 250);
        doc.rect(20, yPos - 5, 170, 8, 'F');
      }

      doc.text(p.nome, 25, yPos);
      doc.text(p.cotas.toString(), 95, yPos);
      doc.text(`${percentual.toFixed(2)}%`, 120, yPos);
      doc.text(formatCurrency(valorReceber), 145, yPos);

      yPos += 10;
    });

    // Rodapé
    doc.setFontSize(8);
    doc.setTextColor(128, 128, 128);
    doc.text('Gerado por Loto Expert Pro V12 - Senior Edition', 105, 285, { align: 'center' });

    // Salvar
    doc.save(`bolao_${nomeBolao.replace(/\s+/g, '_')}_${dataAtual.replace(/\//g, '-')}.pdf`);

    toast({
      title: 'PDF Gerado!',
      description: 'O relatório foi baixado com sucesso.',
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Users className="w-6 h-6 text-accent" />
          Calculadora de Bolão
        </h2>
        <p className="text-muted-foreground">
          Gerencie participantes e calcule o rateio dos prêmios
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form Section */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-sm">Configuração do Bolão</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Nome do Bolão</Label>
              <Input
                value={nomeBolao}
                onChange={(e) => setNomeBolao(e.target.value)}
                placeholder="Ex: Bolão do Escritório"
              />
            </div>

            <div className="space-y-2">
              <Label>Valor Total do Prêmio (R$)</Label>
              <Input
                value={valorTotal}
                onChange={(e) => setValorTotal(e.target.value)}
                placeholder="Ex: 10000.00"
                className="font-mono"
              />
            </div>

            <div className="border-t pt-4 space-y-2">
              <Label>Adicionar Participante</Label>
              <Input
                value={novoNome}
                onChange={(e) => setNovoNome(e.target.value)}
                placeholder="Nome do participante"
                onKeyDown={(e) => e.key === 'Enter' && handleAdicionarParticipante()}
              />
              <div className="flex gap-2">
                <Input
                  value={novasCotas}
                  onChange={(e) => setNovasCotas(e.target.value)}
                  placeholder="Cotas"
                  className="w-24 font-mono"
                  type="number"
                  min="0.5"
                  step="0.5"
                />
                <Button 
                  onClick={handleAdicionarParticipante}
                  className="flex-1"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Adicionar
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Table Section */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-sm">
              Participantes ({participantes.length})
            </CardTitle>
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleLimparTudo}
                disabled={participantes.length === 0}
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Limpar
              </Button>
              <Button 
                size="sm" 
                onClick={gerarPDF}
                disabled={participantes.length === 0}
                className="bg-accent text-accent-foreground hover:bg-accent/90"
              >
                <Download className="w-4 h-4 mr-2" />
                Exportar PDF
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {participantes.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Users className="w-12 h-12 mx-auto mb-4 opacity-30" />
                <p>Nenhum participante adicionado</p>
                <p className="text-sm">Adicione participantes usando o formulário ao lado</p>
              </div>
            ) : (
              <div className="rounded-lg border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30">
                      <TableHead>Participante</TableHead>
                      <TableHead className="text-center">Cotas</TableHead>
                      <TableHead className="text-center">% Part.</TableHead>
                      <TableHead className="text-right">A Receber</TableHead>
                      <TableHead className="w-20"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <AnimatePresence>
                      {participantes.map((participante) => {
                        const percentual = totalCotas > 0 
                          ? (participante.cotas / totalCotas) * 100 
                          : 0;
                        const valorReceber = participante.cotas * valorPorCota;
                        const isEditing = editingId === participante.id;

                        return (
                          <motion.tr
                            key={participante.id}
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, x: -100 }}
                            className="group"
                          >
                            <TableCell>
                              {isEditing ? (
                                <Input
                                  value={editNome}
                                  onChange={(e) => setEditNome(e.target.value)}
                                  className="h-8"
                                  autoFocus
                                />
                              ) : (
                                <span className="font-medium">{participante.nome}</span>
                              )}
                            </TableCell>
                            <TableCell className="text-center font-mono">
                              {isEditing ? (
                                <Input
                                  value={editCotas}
                                  onChange={(e) => setEditCotas(e.target.value)}
                                  className="h-8 w-20 mx-auto text-center"
                                  type="number"
                                  min="0.5"
                                  step="0.5"
                                />
                              ) : (
                                participante.cotas
                              )}
                            </TableCell>
                            <TableCell className="text-center font-mono text-muted-foreground">
                              {percentual.toFixed(2)}%
                            </TableCell>
                            <TableCell className="text-right font-mono font-semibold text-accent">
                              {formatCurrency(valorReceber)}
                            </TableCell>
                            <TableCell>
                              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                {isEditing ? (
                                  <>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="w-7 h-7"
                                      onClick={handleSalvarEdicao}
                                    >
                                      <Check className="w-3 h-3 text-accent" />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="w-7 h-7"
                                      onClick={handleCancelarEdicao}
                                    >
                                      <X className="w-3 h-3" />
                                    </Button>
                                  </>
                                ) : (
                                  <>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="w-7 h-7"
                                      onClick={() => handleEditarParticipante(participante)}
                                    >
                                      <Edit2 className="w-3 h-3" />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="w-7 h-7"
                                      onClick={() => handleRemoverParticipante(participante.id)}
                                    >
                                      <Trash2 className="w-3 h-3 text-destructive" />
                                    </Button>
                                  </>
                                )}
                              </div>
                            </TableCell>
                          </motion.tr>
                        );
                      })}
                    </AnimatePresence>
                  </TableBody>
                </Table>
              </div>
            )}

            {/* Summary */}
            {participantes.length > 0 && (
              <div className="mt-4 p-4 bg-muted/30 rounded-lg grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <div className="text-xs text-muted-foreground">Total Cotas</div>
                  <div className="text-lg font-bold font-mono">{totalCotas}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Valor por Cota</div>
                  <div className="text-lg font-bold font-mono text-primary">
                    {formatCurrency(valorPorCota)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Participantes</div>
                  <div className="text-lg font-bold font-mono">{participantes.length}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Valor Total</div>
                  <div className="text-lg font-bold font-mono text-accent">
                    {formatCurrency(valorTotalNum)}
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
