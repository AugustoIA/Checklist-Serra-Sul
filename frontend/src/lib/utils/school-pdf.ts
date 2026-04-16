import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { triggerPDFDownload } from './download-pdf';

interface jsPDFWithAutoTable extends jsPDF {
  autoTable: (options: any) => jsPDF;
}

// Helper function to load image and convert to Base64 to avoid CORS and loading issues in jsPDF
const loadImage = (url: string): Promise<string> => {
  return new Promise((resolve) => {
    if (!url) {
      resolve('');
      return;
    }
    
    // If it's already base64, just return it
    if (url.startsWith('data:')) {
      resolve(url);
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous'; 
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(img, 0, 0);
      resolve(canvas.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = () => {
      console.warn(`Falha ao carregar imagem para o PDF: ${url}`);
      resolve(''); // Return empty string to skip this image in the PDF
    };
    img.src = url;
  });
};

export const generateSchoolInspectionPDF = async (inspection: any) => {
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
  
  // Logo placeholder
  try {
    // Attempt to load logo - use local path or base64
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(14);
    doc.text('SERRA SUL', margin, 20);
    doc.setFontSize(8);
    doc.text('ENGINEERING', margin, 25);
  } catch (e) {}

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('RELATÓRIO TÉCNICO DE INSPEÇÃO', pageWidth - margin, 22, { align: 'right' });
  
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184); // Slate 400
  doc.text(`Nº RELATÓRIO: ${inspection.num_inspeccao || 'N/A'}`, pageWidth - margin, 32, { align: 'right' });
  doc.text(`DATA: ${new Date(inspection.data_inspecao || Date.now()).toLocaleDateString()}`, pageWidth - margin, 37, { align: 'right' });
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
      ['Unidade Escolar', inspection.escola_nome || 'N/A'],
      ['Representante', inspection.rep_nome || 'Não informado'],
      ['Fiscal Responsável', inspection.fiscal_nome || 'Fiscal SST'],
      ['Status Geral', inspection.status?.toUpperCase() || 'PENDENTE']
    ],
    theme: 'striped',
    headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontSize: 9 },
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
  doc.rect(margin, currentY + 5, contentWidth, 25, 'F'); // Sharp rect for industrial look
  doc.setDrawColor(226, 232, 240);
  doc.rect(margin, currentY + 5, contentWidth, 25, 'S');
  
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('TOTAL DE ITENS', margin + 10, currentY + 12);
  doc.text('RESOLVIDOS', margin + 60, currentY + 12);
  doc.text('ÍNDICE DE CONFORMIDADE', margin + 110, currentY + 12);

  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text(`${totalItems}`, margin + 10, currentY + 22);
  doc.text(`${resolvedItems}`, margin + 60, currentY + 22);
  
  if (percentage === 100) doc.setTextColor(16, 185, 129);
  doc.text(`${percentage}%`, margin + 110, currentY + 22);

  currentY += 45;

  // --- 4. DETALHAMENTO TÉCNICO E GALERIA DE EVIDÊNCIAS ---
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('DETALHAMENTO POR AMBIENTE', margin, currentY);
  currentY += 8;

  for (let idx = 0; idx < (inspection.items?.length || 0); idx++) {
    const item = inspection.items[idx];
    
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
    
    const statusText = item.concluido ? 'CONFORME' : 'NÃO CONFORME';
    if (item.concluido) {
      doc.setTextColor(16, 185, 129);
    } else {
      doc.setTextColor(225, 29, 72); // Rose 600
    }
    doc.text(statusText, pageWidth - margin - 4, currentY + 6.5, { align: 'right' });
    doc.setTextColor(15, 23, 42);
    
    currentY += 16;

    // Diagnóstico
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text('DIAGNÓSTICO TÉCNICO:', margin, currentY);
    doc.setFont('helvetica', 'normal');
    const diagLines = doc.splitTextToSize(item.descricao_problema || 'Nenhuma observação.', contentWidth);
    doc.text(diagLines, margin, currentY + 5);
    currentY += (diagLines.length * 4.5) + 10;

    // EVIDÊNCIAS ANTES
    doc.setFont('helvetica', 'bold');
    doc.text('EVIDÊNCIAS DE CAMPO (AS-FOUND):', margin, currentY);
    currentY += 6;

    const imgWidth = 55;
    const imgHeight = 40;
    const spacing = 5;
    let xOffset = margin;

    const fotosAntes = item.fotos_antes || [];
    for (const ev of fotosAntes) {
      const url = typeof ev === 'object' ? ev.url : ev;
      const loc = typeof ev === 'object' ? ev.local : 'Registro';
      const comment = typeof ev === 'object' ? ev.comentario : '';

      if (xOffset + imgWidth > pageWidth - margin) {
        xOffset = margin;
        currentY += imgHeight + 15;
        if (currentY > pageHeight - 60) { doc.addPage(); currentY = 20; xOffset = margin; }
      }

      const base64 = await loadImage(url);
      if (base64) {
        try {
          doc.addImage(base64, 'JPEG', xOffset, currentY, imgWidth, imgHeight, undefined, 'FAST');
          doc.setFontSize(6);
          doc.setFont('helvetica', 'bold');
          doc.text(`${loc.toUpperCase()}`, xOffset, currentY + imgHeight + 3);
          if (comment) {
            doc.setFont('helvetica', 'normal');
            const cLines = doc.splitTextToSize(comment, imgWidth);
            doc.text(cLines, xOffset, currentY + imgHeight + 6);
          }
        } catch (e) {}
      }
      xOffset += imgWidth + spacing;
    }

    currentY += imgHeight + 20;

    // SOLUÇÃO E EVIDÊNCIAS DEPOIS
    if (item.concluido) {
      if (currentY > pageHeight - 60) { doc.addPage(); currentY = 20; }
      
      doc.setFont('helvetica', 'bold');
      doc.text('AÇÃO CORRETIVA EXECUTADA:', margin, currentY);
      doc.setFont('helvetica', 'normal');
      const solLines = doc.splitTextToSize(item.descricao_solucao || 'N/A', contentWidth);
      doc.text(solLines, margin, currentY + 5);
      currentY += (solLines.length * 4.5) + 10;

      doc.setFont('helvetica', 'bold');
      doc.text('COMPROVAÇÃO DE SOLUÇÃO (AS-BUILT):', margin, currentY);
      currentY += 6;

      xOffset = margin;
      const fotosDepois = item.fotos_depois || [];
      for (const ev of fotosDepois) {
        const url = typeof ev === 'object' ? ev.url : ev;
        const loc = typeof ev === 'object' ? ev.local : 'Conclusão';
        const comment = typeof ev === 'object' ? ev.comentario : '';

        if (xOffset + imgWidth > pageWidth - margin) {
          xOffset = margin;
          currentY += imgHeight + 15;
          if (currentY > pageHeight - 60) { doc.addPage(); currentY = 20; xOffset = margin; }
        }

        const base64 = await loadImage(url);
        if (base64) {
          try {
            doc.addImage(base64, 'JPEG', xOffset, currentY, imgWidth, imgHeight, undefined, 'FAST');
            doc.setFontSize(6);
            doc.setFont('helvetica', 'bold');
            doc.text(`${loc.toUpperCase()}`, xOffset, currentY + imgHeight + 3);
            if (comment) {
              doc.setFont('helvetica', 'normal');
              const cLines = doc.splitTextToSize(comment, imgWidth);
              doc.text(cLines, xOffset, currentY + imgHeight + 6);
            }
          } catch (e) {}
        }
        xOffset += imgWidth + spacing;
      }
      currentY += imgHeight + 25;
    } else {
      currentY += 10;
    }
  }

  // --- 5. BLOCO DE ASSINATURAS ---
  if (currentY > pageHeight - 70) {
    doc.addPage();
    currentY = 40;
  } else {
    currentY += 20;
  }

  const sigWidth = 60;
  const sigHeight = 25;
  const sigPosX1 = margin + 15;
  const sigPosX2 = pageWidth - margin - sigWidth - 15;

  // Assinatura Fiscal
  if (inspection.signature_fiscal) {
    const sigBase64 = await loadImage(inspection.signature_fiscal);
    if (sigBase64) {
      doc.addImage(sigBase64, 'PNG', sigPosX1, currentY - sigHeight, sigWidth, sigHeight);
    }
  }
  
  // Assinatura Rep
  if (inspection.signature_rep) {
    const sigBase64 = await loadImage(inspection.signature_rep);
    if (sigBase64) {
      doc.addImage(sigBase64, 'PNG', sigPosX2, currentY - sigHeight, sigWidth, sigHeight);
    }
  }

  doc.setDrawColor(203, 213, 225);
  doc.line(sigPosX1, currentY, sigPosX1 + sigWidth, currentY);
  doc.line(sigPosX2, currentY, sigPosX2 + sigWidth, currentY);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text(inspection.fiscal_nome?.toUpperCase() || 'FISCAL SST', sigPosX1 + (sigWidth / 2), currentY + 5, { align: 'center' });
  doc.text(inspection.rep_nome?.toUpperCase() || 'REPRESENTANTE ESCOLA', sigPosX2 + (sigWidth / 2), currentY + 5, { align: 'center' });

  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.text('ASSINATURA DO FISCAL', sigPosX1 + (sigWidth / 2), currentY + 9, { align: 'center' });
  doc.text('ASSINATURA DO REPRESENTANTE', sigPosX2 + (sigWidth / 2), currentY + 9, { align: 'center' });

  // --- 6. FOOTER / PAGINAÇÃO ---
  const totalPages = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(241, 245, 249);
    doc.line(margin, pageHeight - 15, pageWidth - margin, pageHeight - 15);
    
    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);
    doc.text('RELATÓRIO GERADO PELO SISTEMA DE GESTÃO SERRA SUL ENGINEERING', margin, pageHeight - 10);
    doc.text(`Página ${i} de ${totalPages}`, pageWidth - margin, pageHeight - 10, { align: 'right' });
  }

  triggerPDFDownload(doc, fileName);
};
