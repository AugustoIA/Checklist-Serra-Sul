import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { triggerPDFDownload } from './download-pdf';

interface jsPDFWithAutoTable extends jsPDF {
  autoTable: (options: any) => jsPDF;
}

export const generateSchoolInspectionPDF = (inspection: any) => {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    putOnlyUsedFonts: true
  }) as jsPDFWithAutoTable;

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const contentWidth = pageWidth - (margin * 2);

  const safeName = (inspection.num_inspeccao || 'Inspecao').toString().replace(/[^a-zA-Z0-9_-]/g, '');
  const fileName = `RELATORIO_TECNICO_${safeName}.pdf`;

  // --- 1. CAPA / CABEÇALHO CORPORATIVO ---
  doc.setFillColor(15, 23, 42); // Slate 900
  doc.rect(0, 0, pageWidth, 50, 'F');
  
  // Logo placeholder or image
  try {
    doc.addImage('/logo-serra-sul.png', 'PNG', margin, 12, 45, 25);
  } catch (e) {
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(14);
    doc.text('SERRA SUL', margin, 20);
    doc.setFontSize(8);
    doc.text('ENGINEERING', margin, 25);
  }

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('RELATÓRIO TÉCNICO DE INSPEÇÃO', pageWidth - margin, 22, { align: 'right' });
  
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184); // Slate 400
  doc.text(`Nº RELATÓRIO: ${inspection.num_inspeccao}`, pageWidth - margin, 32, { align: 'right' });
  doc.text(`DATA: ${new Date(inspection.data_inspecao).toLocaleDateString()}`, pageWidth - margin, 37, { align: 'right' });
  doc.text(`SAP ID: ${inspection.sap_id || 'N/A'}`, pageWidth - margin, 42, { align: 'right' });

  // --- 2. INFORMAÇÕES GERAIS ---
  let currentY = 65;
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('INFORMAÇÕES DA UNIDADE', margin, currentY);
  
  autoTable(doc, {
    startY: currentY + 5,
    margin: { left: margin, right: margin },
    head: [['Campo', 'Descrição']],
    body: [
      ['Unidade Escolar', inspection.escola_nome],
      ['Endereço / Localização', inspection.escola_localizacao || 'Não especificado'],
      ['Responsável Técnico', inspection.responsavel_nome || 'Augusto'],
      ['Status Geral', inspection.status.toUpperCase()]
    ],
    theme: 'striped',
    headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontSize: 9 },
    bodyStyles: { fontSize: 9, cellPadding: 4 },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 45 } }
  });

  currentY = (doc as any).lastAutoTable.finalY + 15;

  // --- 3. DASHBOARD DE CONFORMIDADE ---
  const totalItems = inspection.items?.length || 0;
  const resolvedItems = inspection.items?.filter((i: any) => i.concluido).length || 0;
  const percentage = totalItems > 0 ? Math.round((resolvedItems / totalItems) * 100) : 0;

  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('SUMÁRIO DE CONFORMIDADE', margin, currentY);

  doc.setFillColor(248, 250, 252);
  doc.roundedRect(margin, currentY + 5, contentWidth, 25, 3, 3, 'F');
  
  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text('Total de Itens', margin + 10, currentY + 15);
  doc.text('Resolvidos', margin + 50, currentY + 15);
  doc.text('Percentual de Conclusão', margin + 100, currentY + 15);

  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text(`${totalItems}`, margin + 10, currentY + 23);
  doc.setTextColor(percentage === 100 ? [16, 185, 129] : [15, 23, 42]);
  doc.text(`${resolvedItems}`, margin + 50, currentY + 23);
  doc.text(`${percentage}%`, margin + 100, currentY + 23);

  currentY += 45;

  // --- 4. DETALHAMENTO TÉCNICO E GALERIA DE EVIDÊNCIAS ---
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('DETALHAMENTO POR AMBIENTE', margin, currentY);
  currentY += 8;

  inspection.items?.forEach((item: any, idx: number) => {
    // Check page space
    if (currentY > pageHeight - 60) {
      doc.addPage();
      currentY = 20;
    }

    // Ambiente Header
    doc.setFillColor(241, 245, 249);
    doc.rect(margin, currentY, contentWidth, 10, 'F');
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text(`${idx + 1}. ${item.bloco} - ${item.local}`, margin + 4, currentY + 6.5);
    
    // Status Badge inside header
    const statusText = item.concluido ? 'RESOLVIDO' : 'PENDENTE';
    const statusColor = item.concluido ? [16, 185, 129] : [245, 158, 11];
    doc.setTextColor(...statusColor);
    doc.text(statusText, pageWidth - margin - 4, currentY + 6.5, { align: 'right' });
    doc.setTextColor(15, 23, 42);
    
    currentY += 16;

    // Diagnóstico
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text('DIAGNÓSTICO:', margin, currentY);
    doc.setFont('helvetica', 'normal');
    const diagLines = doc.splitTextToSize(item.descricao_problema, contentWidth);
    doc.text(diagLines, margin, currentY + 5);
    currentY += (diagLines.length * 4.5) + 10;

    // EVIDÊNCIAS ANTES
    doc.setFont('helvetica', 'bold');
    doc.text('EVIDÊNCIAS DE CAMPO (ANTES):', margin, currentY);
    currentY += 6;

    const imgWidth = 55;
    const imgHeight = 40;
    const spacing = 5;
    let xOffset = margin;

    item.fotos_antes?.forEach((ev: any, fIdx: number) => {
      const url = typeof ev === 'object' ? ev.url : ev;
      const loc = typeof ev === 'object' ? ev.local : 'Registro';
      const comment = typeof ev === 'object' ? ev.comentario : '';

      if (xOffset + imgWidth > pageWidth - margin) {
        xOffset = margin;
        currentY += imgHeight + 15;
        if (currentY > pageHeight - 60) { doc.addPage(); currentY = 20; xOffset = margin; }
      }

      try {
        doc.addImage(url, 'JPEG', xOffset, currentY, imgWidth, imgHeight);
        doc.setFontSize(7);
        doc.setFont('helvetica', 'bold');
        doc.text(`LOCAL: ${loc.toUpperCase()}`, xOffset, currentY + imgHeight + 3);
        if (comment) {
          doc.setFont('helvetica', 'italic');
          const cLines = doc.splitTextToSize(comment, imgWidth);
          doc.text(cLines, xOffset, currentY + imgHeight + 6.5);
        }
      } catch (e) {}
      xOffset += imgWidth + spacing;
    });

    currentY += imgHeight + 20;

    // SOLUÇÃO E EVIDÊNCIAS DEPOIS
    if (item.concluido) {
      if (currentY > pageHeight - 60) { doc.addPage(); currentY = 20; }
      
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.text('AÇÕES EXECUTADAS:', margin, currentY);
      doc.setFont('helvetica', 'normal');
      const solLines = doc.splitTextToSize(item.descricao_solucao || 'N/A', contentWidth);
      doc.text(solLines, margin, currentY + 5);
      currentY += (solLines.length * 4.5) + 10;

      doc.setFont('helvetica', 'bold');
      doc.text('EVIDÊNCIAS DE CONCLUSÃO (DEPOIS):', margin, currentY);
      currentY += 6;

      xOffset = margin;
      item.fotos_depois?.forEach((ev: any, fIdx: number) => {
        const url = typeof ev === 'object' ? ev.url : ev;
        const loc = typeof ev === 'object' ? ev.local : 'Conclusão';
        const comment = typeof ev === 'object' ? ev.comentario : '';

        if (xOffset + imgWidth > pageWidth - margin) {
          xOffset = margin;
          currentY += imgHeight + 15;
          if (currentY > pageHeight - 60) { doc.addPage(); currentY = 20; xOffset = margin; }
        }

        try {
          doc.addImage(url, 'JPEG', xOffset, currentY, imgWidth, imgHeight);
          doc.setFontSize(7);
          doc.setFont('helvetica', 'bold');
          doc.text(`REF: ${loc.toUpperCase()}`, xOffset, currentY + imgHeight + 3);
          if (comment) {
            doc.setFont('helvetica', 'italic');
            const cLines = doc.splitTextToSize(comment, imgWidth);
            doc.text(cLines, xOffset, currentY + imgHeight + 6.5);
          }
        } catch (e) {}
        xOffset += imgWidth + spacing;
      });
      currentY += imgHeight + 25;
    } else {
      currentY += 10;
    }
  });

  // --- 5. BLOCO DE ASSINATURAS ---
  if (currentY > pageHeight - 50) {
    doc.addPage();
    currentY = 40;
  } else {
    currentY += 20;
  }

  const sigWidth = 70;
  const sigSpacing = (contentWidth - (sigWidth * 2)) / 3;

  doc.setDrawColor(200);
  doc.line(margin + sigSpacing, currentY, margin + sigSpacing + sigWidth, currentY);
  doc.line(pageWidth - margin - sigSpacing - sigWidth, currentY, pageWidth - margin - sigSpacing, currentY);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text('RESPONSÁVEL PELA INSPEÇÃO', margin + sigSpacing + (sigWidth/2), currentY + 5, { align: 'center' });
  doc.text('SUPERVISÃO / ENGENHARIA', pageWidth - margin - sigSpacing - (sigWidth/2), currentY + 5, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.text('Assinatura e Carimbo', margin + sigSpacing + (sigWidth/2), currentY + 9, { align: 'center' });
  doc.text('Aprovação Técnica', pageWidth - margin - sigSpacing - (sigWidth/2), currentY + 9, { align: 'center' });

  // --- 6. FOOTER / PAGINAÇÃO ---
  const totalPages = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(241, 245, 249);
    doc.line(margin, pageHeight - 15, pageWidth - margin, pageHeight - 15);
    
    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);
    doc.text('ESTE DOCUMENTO É PROPRIEDADE DA SERRA SUL ENGINEERING - USO RESTRITO', margin, pageHeight - 10);
    doc.text(`Página ${i} de ${totalPages}`, pageWidth - margin, pageHeight - 10, { align: 'right' });
  }

  triggerPDFDownload(doc, fileName);
};
