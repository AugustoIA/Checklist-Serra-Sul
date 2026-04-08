import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { triggerPDFDownload } from './download-pdf';

interface jsPDFWithAutoTable extends jsPDF {
  autoTable: (options: any) => jsPDF;
}

export const generateSchoolInspectionPDF = (inspection: any) => {
  const doc = new jsPDF({
    putOnlyUsedFonts: true
  }) as jsPDFWithAutoTable;

  const safeName = (inspection.num_inspeccao || 'Inspecao_Escola').toString().replace(/[^a-zA-Z0-9_-]/g, '');
  const fileName = `Relatorio_Escola_${safeName}.pdf`;

  if (doc.setProperties) {
    doc.setProperties({
      title: fileName.replace('.pdf', ''),
      subject: 'Relatório de Inspeção Escolar - Serra Sul',
      author: 'Serra Sul System',
      creator: 'jsPDF Enterprise'
    });
  }

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // 1. HEADER (ENTORNO CORPORATIVO)
  doc.setFillColor(15, 23, 42); // Slate 900
  doc.rect(0, 0, pageWidth, 45, 'F');
  
  // Logo
  try {
    doc.addImage('/logo-serra-sul.png', 'PNG', 165, 8, 30, 24);
  } catch (e) {
    console.error('Logo loading failed for school PDF', e);
  }

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.text('Inspeção de Infraestrutura', 15, 22);
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(200, 200, 200);
  doc.text(`Unidade: ${inspection.escola_nome}`, 15, 32);
  doc.text(`Sistema ID: ${inspection.num_inspeccao} | SAP ID: ${inspection.sap_id || 'N/A'}`, 15, 38);

  // 2. RESUMO DA INSPEÇÃO (TABELA)
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Resumo dos Ambientes', 15, 58);

  const tableBody = (inspection.items || []).map((item: any) => [
    item.bloco,
    item.local,
    item.concluido ? 'RESOLVIDO' : 'PENDENTE',
    item.concluido ? new Date(item.data_solucao).toLocaleDateString() : '---'
  ]);

  autoTable(doc, {
    startY: 63,
    head: [['Bloco', 'Local / Ambiente', 'Situação', 'Data Resolução']],
    body: tableBody,
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontSize: 9 },
    bodyStyles: { fontSize: 8 },
    columnStyles: {
      2: { fontStyle: 'bold', halign: 'center' }
    }
  });

  let currentY = (doc as any).lastAutoTable.finalY + 15;

  // 3. DETALHAMENTO FOTOGRÁFICO (ANTES VS DEPOIS)
  inspection.items?.forEach((item: any, idx: number) => {
    // Check if we need a new page for the next environment
    if (currentY > 220) {
      doc.addPage();
      currentY = 20;
    }

    // Header do Ambiente
    doc.setFillColor(241, 245, 249);
    doc.rect(15, currentY, pageWidth - 30, 8, 'F');
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(`Ambiente ${idx + 1}: ${item.bloco} - ${item.local}`, 18, currentY + 5.5);
    currentY += 12;

    // Descriptions
    doc.setFontSize(8);
    // Problem Column
    doc.setFont('helvetica', 'bold');
    doc.text('PROBLEMA IDENTIFICADO:', 15, currentY);
    doc.setFont('helvetica', 'normal');
    const probLines = doc.splitTextToSize(item.descricao_problema, (pageWidth / 2) - 20);
    doc.text(probLines, 15, currentY + 5);

    // Solution Column (if exists)
    if (item.concluido) {
      doc.setFont('helvetica', 'bold');
      doc.text('SOLUÇÃO EXECUTADA:', (pageWidth / 2) + 5, currentY);
      doc.setFont('helvetica', 'normal');
      const solLines = doc.splitTextToSize(item.descricao_solucao || '---', (pageWidth / 2) - 20);
      doc.text(solLines, (pageWidth / 2) + 5, currentY + 5);
    }

    // Adjust Y based on text height
    const textHeight = Math.max(probLines.length, item.concluido ? (doc.splitTextToSize(item.descricao_solucao || '', (pageWidth / 2) - 20).length) : 0) * 4;
    currentY += textHeight + 10;

    // Photos Side by Side
    const imgWidth = 85;
    const imgHeight = 60;

    // Helper to render evidence block
    const renderEvidence = (evData: any, x: number, y: number, label: string, color: [number, number, number]) => {
      const isStructured = typeof evData === 'object' && evData !== null;
      const url = isStructured ? evData.url : evData;
      const local = isStructured ? evData.local : null;
      const comentario = isStructured ? evData.comentario : null;

      try {
        doc.addImage(url, 'JPEG', x, y, imgWidth, imgHeight);
        doc.setFontSize(7);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(...color);
        doc.text(label, x, y + imgHeight + 4);
        
        doc.setTextColor(15, 23, 42); // Back to Slate 900
        let textY = y + imgHeight + 8;
        
        if (local) {
          doc.setFont('helvetica', 'bold');
          doc.text(`LOCAL: ${local.toUpperCase()}`, x, textY);
          textY += 3.5;
        }
        
        if (comentario) {
          doc.setFont('helvetica', 'italic');
          const lines = doc.splitTextToSize(`Obs: ${comentario}`, imgWidth);
          doc.text(lines, x, textY);
          textY += lines.length * 3.5;
        }

        return textY - (y + imgHeight + 20); // Return height consumed beyond images
      } catch (e) {
        console.error(`Failed to add image: ${label}`, e);
        return 0;
      }
    };

    let extraHeight = 0;

    // Before Photos (First one)
    if (item.fotos_antes && item.fotos_antes.length > 0) {
       extraHeight = Math.max(extraHeight, renderEvidence(item.fotos_antes[0], 15, currentY, 'EVIDÊNCIA: ANTES (PROBLEMA)', [15, 23, 42]));
    }

    // After Photos (First one)
    if (item.concluido && item.fotos_depois && item.fotos_depois.length > 0) {
       extraHeight = Math.max(extraHeight, renderEvidence(item.fotos_depois[0], (pageWidth / 2) + 5, currentY, 'EVIDÊNCIA: DEPOIS (RESOLVIDO)', [16, 185, 129]));
    }

    currentY += imgHeight + 20 + extraHeight;
  });

  // 4. FOOTER (PAGINAÇÃO)
  const totalPages = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFontSize(7);
    doc.setTextColor(150, 150, 150);
    doc.text(`Relatório de Inspeção Escolar | Serra Sul Engineering | Página ${i} de ${totalPages}`, pageWidth / 2, pageHeight - 10, { align: 'center' });
  }

  triggerPDFDownload(doc, fileName);
};
