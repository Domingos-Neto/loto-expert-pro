import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import html2canvas from 'html2canvas';
import type { RecomendacaoHistorico } from '@/lib/recomendacoes-storage';

interface Stats {
  total: number;
  conferidas: number;
  pendentes: number;
  media: number;
  max: number;
  premiados: number;
}

function fmtData(iso: string) {
  try {
    return new Date(iso).toLocaleString('pt-BR', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  } catch { return iso; }
}

export async function exportarHistoricoPDF(
  recomendacoes: RecomendacaoHistorico[],
  stats: Stats,
  graficoEl: HTMLElement | null,
) {
  const pdf = new jsPDF('p', 'mm', 'a4');
  const pageW = pdf.internal.pageSize.getWidth();
  const margin = 14;
  let y = margin;

  // Cabeçalho
  pdf.setFillColor(99, 102, 241);
  pdf.rect(0, 0, pageW, 22, 'F');
  pdf.setTextColor(255);
  pdf.setFontSize(16);
  pdf.setFont('helvetica', 'bold');
  pdf.text('Loto Expert — Histórico de Recomendações', margin, 13);
  pdf.setFontSize(9);
  pdf.setFont('helvetica', 'normal');
  pdf.text(`Gerado em ${new Date().toLocaleString('pt-BR')}`, margin, 18);
  y = 30;

  // Estatísticas (cards)
  pdf.setTextColor(30);
  pdf.setFontSize(12);
  pdf.setFont('helvetica', 'bold');
  pdf.text('Estatísticas de Desempenho', margin, y);
  y += 5;

  const cards: [string, string][] = [
    ['Total geradas', String(stats.total)],
    ['Conferidas', String(stats.conferidas)],
    ['Pendentes', String(stats.pendentes)],
    ['Média de acertos', stats.media.toFixed(2)],
    ['Melhor resultado', stats.max ? `${stats.max}/15` : '-'],
    ['Premiações (≥11)', String(stats.premiados)],
  ];
  const cardW = (pageW - margin * 2 - 10) / 3;
  const cardH = 18;
  cards.forEach((c, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = margin + col * (cardW + 5);
    const yy = y + row * (cardH + 4);
    pdf.setDrawColor(220);
    pdf.setFillColor(245, 247, 250);
    pdf.roundedRect(x, yy, cardW, cardH, 2, 2, 'FD');
    pdf.setFontSize(8);
    pdf.setTextColor(110);
    pdf.setFont('helvetica', 'normal');
    pdf.text(c[0].toUpperCase(), x + 3, yy + 5);
    pdf.setFontSize(14);
    pdf.setTextColor(30);
    pdf.setFont('helvetica', 'bold');
    pdf.text(c[1], x + 3, yy + 13);
  });
  y += Math.ceil(cards.length / 3) * (cardH + 4) + 6;

  // Gráfico (captura via html2canvas)
  if (graficoEl) {
    try {
      const canvas = await html2canvas(graficoEl, {
        backgroundColor: '#ffffff',
        scale: 2,
        logging: false,
        useCORS: true,
      });
      const img = canvas.toDataURL('image/png');
      const imgW = pageW - margin * 2;
      const imgH = (canvas.height * imgW) / canvas.width;
      if (y + imgH > pdf.internal.pageSize.getHeight() - margin) {
        pdf.addPage();
        y = margin;
      }
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(12);
      pdf.setTextColor(30);
      pdf.text('Evolução dos Acertos', margin, y);
      y += 4;
      pdf.addImage(img, 'PNG', margin, y, imgW, imgH);
      y += imgH + 6;
    } catch (e) {
      console.warn('Falha ao capturar gráfico:', e);
    }
  }

  // Tabela de recomendações
  const ordenadas = [...recomendacoes].sort((a, b) => b.concursoAlvo - a.concursoAlvo);
  const rows = ordenadas.map(r => [
    `#${r.concursoAlvo}`,
    fmtData(r.timestamp),
    `${r.score.total}%`,
    r.dezenas.slice().sort((a, b) => a - b).map(n => String(n).padStart(2, '0')).join(' '),
    r.conferida ? `${r.conferida.acertos}/15` : '⏳ Pendente',
  ]);

  autoTable(pdf, {
    startY: y,
    head: [['Concurso', 'Gerada em', 'Score', 'Dezenas', 'Acertos']],
    body: rows,
    theme: 'striped',
    headStyles: { fillColor: [99, 102, 241], textColor: 255, fontSize: 9 },
    bodyStyles: { fontSize: 8 },
    columnStyles: {
      0: { cellWidth: 18, halign: 'center' },
      1: { cellWidth: 32 },
      2: { cellWidth: 16, halign: 'center' },
      3: { cellWidth: 'auto', font: 'courier' },
      4: { cellWidth: 22, halign: 'center', fontStyle: 'bold' },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 4) {
        const txt = String(data.cell.raw);
        const m = txt.match(/^(\d+)\/15/);
        if (m) {
          const n = parseInt(m[1]);
          if (n >= 13) data.cell.styles.textColor = [16, 185, 129];
          else if (n >= 11) data.cell.styles.textColor = [234, 179, 8];
        }
      }
    },
    margin: { left: margin, right: margin },
  });

  // Rodapé
  const pageCount = pdf.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    pdf.setPage(i);
    pdf.setFontSize(8);
    pdf.setTextColor(150);
    pdf.text(
      `Loto Expert Pro V12 — Página ${i}/${pageCount}`,
      pageW / 2,
      pdf.internal.pageSize.getHeight() - 6,
      { align: 'center' },
    );
  }

  pdf.save(`historico-recomendacoes-${new Date().toISOString().slice(0, 10)}.pdf`);
}
