import jsPDF from 'jspdf';
import type { JogoGerado } from '@/types/lotofacil';
import { PRECOS_LOTOFACIL } from '@/types/lotofacil';
import { formatCurrency, rotuloAderencia } from '@/lib/lotofacil-utils';

/**
 * Exporta a lista completa de jogos salvos, agrupada por data.
 */
export function exportarJogosSalvosPDF(
  jogosGerados: JogoGerado[],
  jogosPorData: [string, JogoGerado[]][],
): void {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 20;

  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('Lotofácil - Jogos Salvos', pageWidth / 2, y, { align: 'center' });
  y += 8;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `Exportado em: ${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR')}`,
    pageWidth / 2, y, { align: 'center' },
  );
  y += 5;
  doc.text(`Total: ${jogosGerados.length} jogo(s)`, pageWidth / 2, y, { align: 'center' });
  y += 12;

  for (const [data, jogos] of jogosPorData) {
    if (y > 270) { doc.addPage(); y = 20; }
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text(`${data}  (${jogos.length} jogo${jogos.length > 1 ? 's' : ''})`, 14, y);
    y += 2;
    doc.setDrawColor(100, 100, 100);
    doc.line(14, y, pageWidth - 14, y);
    y += 8;

    jogos.forEach((jogo, idx) => {
      if (y > 265) { doc.addPage(); y = 20; }
      const dezStr = jogo.dezenas.map(d => String(d).padStart(2, '0')).join(' - ');
      const scoreStr = jogo.score ? `Índice: ${jogo.score.total}/100 (${rotuloAderencia(jogo.score.label)})` : '';
      const hora = new Date(jogo.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(0, 0, 0);
      doc.text(`Jogo ${idx + 1}  |  ${hora}  ${scoreStr}`, 14, y);
      y += 5;
      doc.setFontSize(11);
      doc.setFont('courier', 'normal');
      doc.text(dezStr, 14, y);
      y += 4;
      if (jogo.parametros) {
        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(120, 120, 120);
        doc.text(
          `P:${jogo.parametros.pares} I:${jogo.parametros.impares} Soma:${jogo.parametros.soma} Mold:${jogo.parametros.moldura} Prm:${jogo.parametros.primos}`,
          14, y,
        );
        doc.setTextColor(0, 0, 0);
        y += 6;
      }
      y += 2;
    });
    y += 4;
  }

  doc.save(`lotofacil-jogos-${new Date().toISOString().slice(0, 10)}.pdf`);
}

/**
 * Exporta um único jogo salvo em PDF.
 */
export function exportarJogoIndividualPDF(jogo: JogoGerado): void {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 20;

  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('Lotofácil - Jogo Individual', pageWidth / 2, y, { align: 'center' });
  y += 8;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `Exportado em: ${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR')}`,
    pageWidth / 2, y, { align: 'center' },
  );
  y += 12;

  const hora = new Date(jogo.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const data = new Date(jogo.timestamp).toLocaleDateString('pt-BR');
  const dezStr = jogo.dezenas.map(d => String(d).padStart(2, '0')).join(' - ');
  const scoreStr = jogo.score ? `Índice: ${jogo.score.total}/100 (${rotuloAderencia(jogo.score.label)})` : '';

  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text(`Data: ${data}  |  Hora: ${hora}`, 14, y);
  y += 6;
  if (scoreStr) {
    doc.text(scoreStr, 14, y);
    y += 6;
  }
  y += 4;
  doc.setFontSize(14);
  doc.setFont('courier', 'bold');
  doc.text(dezStr, 14, y);
  y += 10;

  if (jogo.parametros) {
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Pares: ${jogo.parametros.pares}  |  Ímpares: ${jogo.parametros.impares}`, 14, y); y += 5;
    doc.text(`Soma: ${jogo.parametros.soma}  |  Moldura: ${jogo.parametros.moldura}`, 14, y); y += 5;
    doc.text(
      `Primos: ${jogo.parametros.primos}  |  Fibonacci: ${jogo.parametros.fibonaccis}  |  Múlt.3: ${jogo.parametros.multiplos3}`,
      14, y,
    ); y += 5;
  }

  if (jogo.score) {
    y += 6;
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('Detalhamento do Índice:', 14, y); y += 6;
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(
      `Filtros: ${jogo.score.filtros}/25  |  Temperatura: ${jogo.score.temperatura}/25  |  Correlação: ${jogo.score.correlacao}/25`,
      14, y,
    ); y += 5;
    doc.text(`Repetição: ${jogo.score.repeticao}/15  |  Equilíbrio: ${jogo.score.equilibrio}/10`, 14, y);
  }

  const preco = PRECOS_LOTOFACIL[jogo.dezenas.length] || PRECOS_LOTOFACIL[15];
  y += 10;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text(`Valor da aposta (${jogo.dezenas.length} dezenas): ${formatCurrency(preco)}`, 14, y);

  doc.save(`lotofacil-jogo-${new Date(jogo.timestamp).toISOString().slice(0, 10)}-${hora.replace(':', '')}.pdf`);
}
