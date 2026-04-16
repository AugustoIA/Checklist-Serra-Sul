import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { CHECKLIST_DATA } from '@/lib/checklist-data';
import { triggerPDFDownload } from './download-pdf';

// Extend jsPDF type to include autotable
interface jsPDFWithAutoTable extends jsPDF {
  autoTable: (options: any) => jsPDF;
}

export const generateChecklistPDF = (data: any, options: { withValues?: boolean } = {}) => {
  const { withValues = false } = options;
  const doc = new jsPDF({
    putOnlyUsedFonts: true
  }) as jsPDFWithAutoTable;

  const safeName = (data.num_checklist || 'Checklist').toString().replace(/[^a-zA-Z0-9_-]/g, '');
  const suffix = withValues ? '_Interno' : '_Simples';
  const fileName = `${safeName}_Relatorio${suffix}.pdf`;

  if (doc.setProperties) {
    doc.setProperties({
      title: fileName.replace('.pdf', ''),
      subject: 'Relatório de Inspeção - Serra Sul',
      author: 'Serra Sul System',
      creator: 'jsPDF'
    });
  }
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header - Serra Sul Estilo Enterprise
  doc.setFillColor(15, 23, 42); // Slate 900
  doc.rect(0, 0, pageWidth, 40, 'F');
  
  // Logo no PDF - Ajustado para 32x26 (compensando estiramento vertical no jsPDF)
  try {
    doc.addImage('/logo-serra-sul.png', 'PNG', 165, 7, 32, 26);
  } catch (e) {
    console.error('Erro ao carregar logo no PDF', e);
  }

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.text('Relatório de Inspeção', 15, 20);
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(200, 200, 200);
  doc.text(`Checklist Nº: ${data.num_checklist}`, 15, 30);
  doc.text(`Data: ${new Date(data.data_inspecao).toLocaleDateString('pt-BR')}`, 15, 35);

  // Property Details
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Dados do Imóvel', 15, 50);
  
  autoTable(doc, {
    startY: 55,
    theme: 'plain',
    headStyles: { fillColor: [241, 245, 249], textColor: [71, 85, 105], fontStyle: 'bold' },
    body: [
      ['Complemento:', data.complemento, 'Modelo:', data.modelo],
      ['Bairro:', data.bairro || data.Bairro || data.itens_json?._bairro || 'N/A', 'Fiscal:', data.fiscal],
      ['Tipo Escopo:', data.tipo_escopo, 'Relatório:', data.tipo_relatorio_fotos],
    ],
    styles: { fontSize: 9, cellPadding: 2 },
  });

  let currentY = (doc as any).lastAutoTable.finalY + 15;

  // Checklist Items by Tab
  Object.entries(CHECKLIST_DATA).forEach(([_, section]) => {
    // Only show tabs that have marked items
    const markedItems: any[] = [];
    
    const checkItem = (item: any) => {
      const itemData = data.itens_json[item.id];
      if (itemData) {
        const row = [item.text, itemData.qty || 'Sim'];
        if (withValues) {
          const valorRaw = itemData.valor || '0';
          const valor = parseFloat(valorRaw.replace(/\./g, '').replace(',', '.')) || 0;
          const qty = parseFloat(itemData.qty?.replace(/\./g, '').replace(',', '.')) || 1;
          const total = valor * qty;
          
          row.push(`R$ ${valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`);
          row.push(`R$ ${total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`);
        }
        markedItems.push(row);
      }
    };

    if (section.subsections) {
      Object.values(section.subsections).forEach(sub => {
        sub.items.forEach(checkItem);
      });
    } else {
      section.items?.forEach(checkItem);
    }

    if (markedItems.length > 0) {
      if (currentY > 250) {
        doc.addPage();
        currentY = 20;
      }

      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text(section.title.toUpperCase(), 15, currentY);
      
      autoTable(doc, {
        startY: currentY + 5,
        head: [withValues ? ['Item de Inspeção', 'Qtd', 'Unitário', 'Total'] : ['Item de Inspeção', 'Status / Qtd']],
        body: markedItems,
        theme: 'striped',
        headStyles: { fillColor: [218, 165, 32], textColor: [255, 255, 255] }, // Gold
        styles: { fontSize: 8 },
        margin: { left: 15, right: 15 }
      });

      currentY = (doc as any).lastAutoTable.finalY + 15;
    }
  });

  // Itens Adicionais / Fora de Padrão
  const customItems = Object.entries(data.itens_json || {})
    .filter(([k]) => k.startsWith('_CUSTOM_'))
    .map(([_, itemData]: [string, any]) => {
      const row = [itemData.label || 'Item Adicional', itemData.qty || 'Sim'];
      if (withValues) {
        const valorRaw = itemData.valor || '0';
        const valor = parseFloat(valorRaw.replace(/\./g, '').replace(',', '.')) || 0;
        const qty = parseFloat(itemData.qty?.toString().replace(/\./g, '').replace(',', '.') || '1') || 1;
        const total = valor * (isNaN(qty) ? 1 : qty);
        
        row.push(`R$ ${valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`);
        row.push(`R$ ${total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`);
      }
      return row;
    });

  if (customItems.length > 0) {
    if (currentY > 250) {
      doc.addPage();
      currentY = 20;
    }

    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(218, 165, 32); // Gold
    doc.text('ITENS ADICIONAIS / PERSONALIZADOS', 15, currentY);
    doc.setTextColor(15, 23, 42);

    autoTable(doc, {
      startY: currentY + 5,
      head: [withValues ? ['Descrição do Item', 'Qtd', 'Unitário', 'Total'] : ['Descrição do Item', 'Quantidade']],
      body: customItems,
      theme: 'grid',
      headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255] },
      styles: { fontSize: 8 },
      margin: { left: 15, right: 15 }
    });

    currentY = (doc as any).lastAutoTable.finalY + 15;
  }

  // Photo Registry - All items including standard and custom
  const allPhotos = Object.entries(data.fotos_json || {}).map(([id, base64]) => {
    let label = 'Item sem nome';
    
    if (id.startsWith('_CUSTOM_')) {
      label = data.itens_json?.[id]?.label || 'Item Adicional';
    } else {
      // Find label in standard CHECKLIST_DATA
      Object.values(CHECKLIST_DATA).forEach((section: any) => {
        const item = section.items?.find((i: any) => i.id.toString() === id.toString());
        if (item) label = item.text;
        
        if (!item && section.subsections) {
          Object.values(section.subsections).forEach((sub: any) => {
            const subItem = sub.items?.find((i: any) => i.id.toString() === id.toString());
            if (subItem) label = subItem.text;
          });
        }
      });
    }
    
    return { id, base64: base64 as string, label };
  });

  if (allPhotos.length > 0) {
    doc.addPage();
    currentY = 20;

    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text('REGISTRO FOTOGRÁFICO DE EVIDÊNCIAS', 15, currentY);
    doc.line(15, currentY + 2, pageWidth - 15, currentY + 2);
    currentY += 15;

    let col = 0;
    const imgWidth = 85;
    const imgHeight = 65;
    const spacing = 10;

    for (const photo of allPhotos) {
      if (currentY > 210) { // Slightly more margin for labels
        doc.addPage();
        currentY = 20;
        col = 0;
      }

      const xPos = 15 + (col * (imgWidth + spacing));
      
      try {
        doc.addImage(photo.base64, 'JPEG', xPos, currentY, imgWidth, imgHeight);
        
        doc.setFontSize(8);
        doc.setFont('helvetica', 'bold');
        const textLines = doc.splitTextToSize(photo.label.toUpperCase(), imgWidth);
        doc.text(textLines, xPos, currentY + imgHeight + 5);
      } catch (e) {
        console.error('Error adding image to PDF', e);
      }

      col++;
      if (col > 1) { // 2 images per row
        col = 0;
        currentY += imgHeight + 20; // Increased spacing for multi-line labels
      }
    }
  }

  // Observations
  if (data.observacoes) {
    if (currentY > 250) { doc.addPage(); currentY = 20; }
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('Observações Adicionais', 15, currentY);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(doc.splitTextToSize(data.observacoes, pageWidth - 30), 15, currentY + 7);
    currentY += 25;
  }

  // Signatures Space
  if (currentY > 250) { doc.addPage(); currentY = 20; }
  doc.line(15, currentY + 20, 90, currentY + 20);
  doc.text('Fiscal responsável', 15, currentY + 25);
  
  doc.line(110, currentY + 20, 185, currentY + 20);
  doc.text('Responsável Técnico', 110, currentY + 25);

  // Footer - Page numbers
  const pageCount = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text(`Página ${i} de ${pageCount} | Gerado em ${new Date().toLocaleString('pt-BR')}`, pageWidth / 2, doc.internal.pageSize.getHeight() - 10, { align: 'center' });
  }

  // FINAL DOWNLOAD TRIGGER
  triggerPDFDownload(doc, fileName);
};

export const generateOSPDF = (os: any) => {
  const doc = new jsPDF({
    putOnlyUsedFonts: true
  }) as jsPDFWithAutoTable;
  
  // Suporte a ambos os campos (num_os e numero_os)
  const osNumber = os.num_os || os.numero_os || 'OS';
  const safeName = osNumber.toString().replace(/[^a-zA-Z0-9_-]/g, '');
  const fileName = `${safeName}_Termo.pdf`;
  
  if (doc.setProperties) {
    doc.setProperties({
      title: fileName.replace('.pdf', ''),
      subject: 'Ordem de Serviço - Serra Sul',
      author: 'Serra Sul System',
      creator: 'jsPDF'
    });
  }

  const pageWidth = doc.internal.pageSize.getWidth();

  // Header
  doc.setFillColor(15, 23, 42); 
  doc.rect(0, 0, pageWidth, 40, 'F');
  
  // Logo no PDF - Ajustado para 32x26
  try {
    doc.addImage('/logo-serra-sul.png', 'PNG', 165, 7, 32, 26);
  } catch (e) {
    console.error('Erro ao carregar logo no PDF', e);
  }

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.text('Ordem de Serviço', 15, 20);
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(200, 200, 200);
  doc.text(`O.S. Nº: ${osNumber}`, 15, 30);
  doc.text(`Criada em: ${new Date(os.created_at).toLocaleDateString('pt-BR')}`, 15, 35);

  // General Details
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Detalhes da Ordem de Serviço', 15, 50);

  // Montar lista de endereços reais a partir do rateio_imoveis
  let locsText = 'N/A';
  const rateio = Array.isArray(os.rateio_imoveis) ? os.rateio_imoveis : [];
  if (rateio.length > 0) {
    locsText = rateio.map((r: any) => r.complemento || r.endereco || r.lote || '').filter(Boolean).join(' | ');
  } else if (Array.isArray(os.complemento) && os.complemento.length > 0) {
    locsText = os.complemento.join(' | ');
  } else if (os.complemento) {
    locsText = os.complemento;
  }
  
  autoTable(doc, {
    startY: 55,
    theme: 'plain',
    headStyles: { fillColor: [241, 245, 249], textColor: [71, 85, 105], fontStyle: 'bold' },
    body: [
      ['Empresa:', os.empresa || 'N/A', 'Status:', (os.status || 'N/A').toUpperCase()],
      ['Valor da OS:', `R$ ${os.valor || '0,00'}`, 'Tipo de Escopo:', os.tipo_escopo || 'N/A'],
      ['Prazo:', os.prazo_estimado ? new Date(os.prazo_estimado).toLocaleDateString('pt-BR') : 'N/A', 'Imóveis:', locsText],
      ['Checklists:', os.checklist_vinculado || 'Nenhum Adicionado', '', ''],
    ],
    styles: { fontSize: 9, cellPadding: 2 },
    columnStyles: { 3: { cellWidth: 80 } },
  });

  let currentY = (doc as any).lastAutoTable.finalY + 15;

  // Itens de Serviço
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Cronograma de Execução', 15, currentY);
  
  let itens: any[] = [];
  if (Array.isArray(os.itens_servico)) itens = os.itens_servico;
  else if (typeof os.itens_servico === 'string') {
    try { itens = JSON.parse(os.itens_servico); if (!Array.isArray(itens)) itens = []; } catch { itens = []; }
  }

  if (itens.length > 0) {
    // Agrupar por propertyName (imóvel/lote) para exibir uma tabela por imóvel
    const groups: Record<string, any[]> = {};
    itens.forEach((item: any) => {
      // Usar propertyName, ou checklistNum, ou fallback
      const key = item.propertyName || item.checklistNum || 'Itens Diversos';
      if (!groups[key]) groups[key] = [];
      groups[key].push(item);
    });

    let grandTotal = 0;

    Object.entries(groups).forEach(([propertyName, groupItens], idx) => {
      if (currentY > 230) { doc.addPage(); currentY = 20; }

      // Cabeçalho do imóvel
      doc.setFillColor(241, 245, 249);
      doc.rect(15, currentY, pageWidth - 30, 8, 'F');
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(16, 185, 129);
      doc.text(`📍 Imóvel ${idx + 1}: ${propertyName}`, 18, currentY + 5.5);
      doc.setTextColor(15, 23, 42);
      currentY += 10;

      let houseTotal = 0;
      const tableBody = groupItens.map((item: any) => {
        const qty = parseFloat(item.quantidade?.toString().replace(/\./g, '').replace(',', '.') || '1') || 1;
        const price = parseFloat(item.valor_unitario?.toString().replace(/\./g, '').replace(',', '.') || '0') || 0;
        const total = qty * price;
        houseTotal += total;
        grandTotal += total;

        const statusIcon = item.concluido ? '✓' : '○';
        return [
          `${statusIcon} ${item.descricao || 'Serviço'}`,
          `${item.quantidade || 1} ${item.unidade || 'un'}`,
          price > 0 ? `R$ ${price.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '-',
          total > 0 ? `R$ ${total.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '-'
        ];
      });

      // Linha de subtotal
      tableBody.push([
        { content: 'SUBTOTAL DA UNIDADE', colSpan: 3, styles: { halign: 'right' as const, fontStyle: 'bold' as const, fontSize: 8 } },
        { content: `R$ ${houseTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, styles: { fontStyle: 'bold' as const, fillColor: [240, 253, 244] as [number,number,number] } }
      ]);

      autoTable(doc, {
        startY: currentY,
        head: [['Descrição do Serviço', 'Qtd/Un', 'Valor Unit.', 'Total']],
        body: tableBody,
        theme: 'striped',
        headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontSize: 8, fontStyle: 'bold' },
        bodyStyles: { fontSize: 8 },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        columnStyles: {
          0: { cellWidth: 'auto' },
          1: { cellWidth: 25, halign: 'center' },
          2: { cellWidth: 28, halign: 'right' },
          3: { cellWidth: 28, halign: 'right' }
        },
        margin: { left: 15, right: 15 }
      });

      currentY = (doc as any).lastAutoTable.finalY + 8;
    });

    // Total Geral
    if (grandTotal > 0 && Object.keys(groups).length > 1) {
      if (currentY > 260) { doc.addPage(); currentY = 20; }
      doc.setFillColor(15, 23, 42);
      doc.rect(15, currentY, pageWidth - 30, 10, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.text('TOTAL GERAL DA ORDEM DE SERVIÇO:', 18, currentY + 7);
      doc.text(`R$ ${grandTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, pageWidth - 15, currentY + 7, { align: 'right' });
      doc.setTextColor(15, 23, 42);
      currentY += 18;
    }
  } else {
    // Sem itens_servico: tentar parsear o campo escopo com padrão [ENDEREÇO] • Serviço | ...
    if (os.escopo) {
      // Detectar se o escopo tem o padrão estruturado com [ENDERECO] • Serviço
      const rawItems = os.escopo.split('|').map((s: string) => s.trim()).filter(Boolean);
      const hasPattern = rawItems.some((s: string) => /^\[.+\]/.test(s) || s.includes('•'));

      if (hasPattern && rawItems.length > 1) {
        // Parsear: agrupar por endereço
        const escopoGroups: Record<string, string[]> = {};

        rawItems.forEach((entry: string) => {
          // Tenta extrair [ENDEREÇO] • Descrição
          const bracketMatch = entry.match(/^\[([^\]]+)\]\s*[•\-]?\s*(.+)$/);
          if (bracketMatch) {
            const addr = bracketMatch[1].trim();
            const desc = bracketMatch[2].trim();
            if (!escopoGroups[addr]) escopoGroups[addr] = [];
            escopoGroups[addr].push(desc);
          } else {
            // Sem endereço identificado → grupo "Diversos"
            if (!escopoGroups['Diversos']) escopoGroups['Diversos'] = [];
            escopoGroups['Diversos'].push(entry);
          }
        });

        // Renderizar uma tabela por endereço/imóvel
        Object.entries(escopoGroups).forEach(([addr, servicos], idx) => {
          if (currentY > 230) { doc.addPage(); currentY = 20; }

          // Cabeçalho do imóvel
          doc.setFillColor(241, 245, 249);
          doc.rect(15, currentY, pageWidth - 30, 8, 'F');
          doc.setFontSize(9);
          doc.setFont('helvetica', 'bold');
          doc.setTextColor(16, 185, 129);
          doc.text(`Imóvel ${idx + 1}: ${addr}`, 18, currentY + 5.5);
          doc.setTextColor(15, 23, 42);
          currentY += 10;

          const tableBody = servicos.map((desc: string, i: number) => [
            `${i + 1}.`,
            desc
          ]);

          autoTable(doc, {
            startY: currentY,
            head: [['Nº', 'Descrição do Serviço']],
            body: tableBody,
            theme: 'striped',
            headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontSize: 8, fontStyle: 'bold' },
            bodyStyles: { fontSize: 8 },
            alternateRowStyles: { fillColor: [248, 250, 252] },
            columnStyles: {
              0: { cellWidth: 10, halign: 'center' },
              1: { cellWidth: 'auto' }
            },
            margin: { left: 15, right: 15 }
          });

          currentY = (doc as any).lastAutoTable.finalY + 8;
        });

      } else {
        // Escopo sem padrão reconhecível: exibir como texto formatado
        if (currentY > 250) { doc.addPage(); currentY = 20; }
        doc.setFontSize(9);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(15, 23, 42);
        const lines = doc.splitTextToSize(os.escopo, pageWidth - 30);
        doc.text(lines, 15, currentY);
        currentY += (lines.length * 5) + 10;
      }
    } else {
      // Sem escopo e sem itens
      if (currentY > 250) { doc.addPage(); currentY = 20; }
      doc.setFillColor(248, 250, 252);
      doc.rect(15, currentY, pageWidth - 30, 12, 'F');
      doc.setFontSize(9);
      doc.setFont('helvetica', 'italic');
      doc.setTextColor(100, 116, 139);
      doc.text('Nenhum serviço detalhado registrado nesta O.S.', 18, currentY + 8);
      doc.setTextColor(15, 23, 42);
      currentY += 18;
    }
  }

  // ─── SEGURANÇA DO TRABALHO ────────────────────────────────────────────────
  const epis = os.epis_necessarios?.split(',').map((e: string) => e.trim()).filter(Boolean) || [];
  const altura = os.trabalho_altura?.split(',').map((e: string) => e.trim()).filter(Boolean) || [];

  // Formatar nome do EPI: remove underscore e capitaliza cada palavra
  const formatEPI = (epi: string) =>
    epi.replace(/_/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase());

  if (epis.length > 0 || altura.length > 0 || os.obs_seguranca) {
    if (currentY > 210) { doc.addPage(); currentY = 20; }

    // Cabeçalho da seção - fundo escuro
    doc.setFillColor(15, 23, 42);
    doc.rect(15, currentY, pageWidth - 30, 10, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('SEGURANCA DO TRABALHO', 18, currentY + 7);
    // Ícone textual de segurança
    doc.text('[!]', pageWidth - 22, currentY + 7, { align: 'right' });
    doc.setTextColor(15, 23, 42);
    currentY += 12;

    // ── EPIs ──────────────────────────────────────────────────────────────
    if (epis.length > 0) {
      // Sub-cabeçalho EPIs
      doc.setFillColor(254, 243, 199); // Amarelo suave
      doc.rect(15, currentY, pageWidth - 30, 7, 'F');
      doc.setFontSize(8);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(146, 64, 14); // Âmbar escuro
      doc.text('EPIs OBRIGATORIOS (Equipamentos de Protecao Individual)', 18, currentY + 5);
      doc.setTextColor(15, 23, 42);
      currentY += 9;

      // Tabela de EPIs em 3 colunas para melhor uso do espaço
      const formattedEpis = epis.map(formatEPI);
      const cols = 3;
      const rows: string[][] = [];
      for (let i = 0; i < formattedEpis.length; i += cols) {
        rows.push([
          formattedEpis[i] ? `[x] ${formattedEpis[i]}` : '',
          formattedEpis[i + 1] ? `[x] ${formattedEpis[i + 1]}` : '',
          formattedEpis[i + 2] ? `[x] ${formattedEpis[i + 2]}` : '',
        ]);
      }

      autoTable(doc, {
        startY: currentY,
        body: rows,
        theme: 'plain',
        bodyStyles: { fontSize: 8, cellPadding: { top: 2, bottom: 2, left: 3, right: 3 } },
        alternateRowStyles: { fillColor: [255, 251, 235] },
        columnStyles: {
          0: { cellWidth: 'auto', fontStyle: 'bold', textColor: [146, 64, 14] as [number,number,number] },
          1: { cellWidth: 'auto', fontStyle: 'bold', textColor: [146, 64, 14] as [number,number,number] },
          2: { cellWidth: 'auto', fontStyle: 'bold', textColor: [146, 64, 14] as [number,number,number] },
        },
        margin: { left: 15, right: 15 }
      });

      currentY = (doc as any).lastAutoTable.finalY + 6;
    }

    // ── TRABALHO EM ALTURA ────────────────────────────────────────────────
    if (altura.length > 0) {
      doc.setFillColor(239, 246, 255); // Azul suave
      doc.rect(15, currentY, pageWidth - 30, 7, 'F');
      doc.setFontSize(8);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 64, 175); // Azul escuro
      doc.text('TRABALHO EM ALTURA - NR-35', 18, currentY + 5);
      doc.setTextColor(15, 23, 42);
      currentY += 9;

      const alturaRows = altura.map(formatEPI).map((a: string) => [`[^] ${a}`]);

      autoTable(doc, {
        startY: currentY,
        body: alturaRows,
        theme: 'plain',
        bodyStyles: {
          fontSize: 8,
          cellPadding: { top: 2, bottom: 2, left: 3, right: 3 },
          fontStyle: 'bold',
          textColor: [30, 64, 175] as [number,number,number]
        },
        alternateRowStyles: { fillColor: [239, 246, 255] },
        margin: { left: 15, right: 15 }
      });

      currentY = (doc as any).lastAutoTable.finalY + 6;
    }

    // ── OBSERVAÇÕES DE SEGURANÇA ──────────────────────────────────────────
    if (os.obs_seguranca) {
      doc.setFillColor(254, 226, 226); // Vermelho suave
      doc.rect(15, currentY, pageWidth - 30, 7, 'F');
      doc.setFontSize(8);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(153, 27, 27);
      doc.text('OBSERVACOES E REQUISITOS LEGAIS', 18, currentY + 5);
      doc.setTextColor(15, 23, 42);
      currentY += 9;

      const obsLines = doc.splitTextToSize(os.obs_seguranca, pageWidth - 36);
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(69, 10, 10);
      doc.text(obsLines, 18, currentY + 4);
      currentY += (obsLines.length * 4.5) + 12;
      doc.setTextColor(15, 23, 42);
    }

    currentY += 4;
  }


  // Signatures
  if (currentY > 240) { doc.addPage(); currentY = 20; }
  doc.line(15, currentY + 20, 90, currentY + 20);
  doc.setFontSize(9);
  doc.text(`Solicitante: ${os.nome_solicitante || 'Vanessa Porto'}`, 15, currentY + 25);
  doc.text(os.assinatura_solicitante ? '(Assinatura Digital Confirmada)' : '(Pendente)', 15, currentY + 30);
  
  doc.line(110, currentY + 20, 185, currentY + 20);
  doc.text(`Executante: ${os.nome_executante || 'Responsável Técnico'}`, 110, currentY + 25);
  doc.text(os.assinatura_executante ? '(Assinatura Digital Confirmada)' : '(Pendente)', 110, currentY + 30);

  // FINAL DOWNLOAD TRIGGER
  triggerPDFDownload(doc, fileName);
};

export const generateFinalizacaoPDF = async (fin: any) => {
  const doc = new jsPDF({
    putOnlyUsedFonts: true
  }) as jsPDFWithAutoTable;

  // Set Metadata at the START
  const fileName = `Relatorio_Entrega_${fin.numero_os}.pdf`;
  if (doc.setProperties) {
    doc.setProperties({
      title: fileName.replace('.pdf', ''),
      subject: 'Relatório de Entrega Técnica - Serra Sul',
      author: 'Serra Sul System',
      creator: 'jsPDF'
    });
  }

  const pageWidth = doc.internal.pageSize.getWidth();

  // 1. Header & Logo
  doc.setFillColor(0, 126, 122); // brand-green
  doc.rect(0, 0, pageWidth, 40, 'F');
  
  doc.setFontSize(22);
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.text('Relatório de Entrega Técnica', 15, 20);
  
  doc.setFontSize(10);
  doc.setTextColor(255, 255, 255);
  doc.text(`O.S.: ${fin.numero_os} | Site: ${fin.site || 'Serra Sul'}`, 15, 30);
  doc.text(`Emissão: ${new Date().toLocaleDateString()}`, pageWidth - 55, 20);

  let currentY = 50;

  // 2. Info Grid
  doc.setTextColor(50, 50, 50);
  doc.setFontSize(12);
  doc.text('Dados da Conclusão', 15, currentY);
  currentY += 8;
  
  autoTable(doc, {
    startY: currentY,
    head: [['Campo', 'Informação']],
    body: [
      ['Localidade/Imóvel', fin.localidade || '---'],
      ['Equipe Responsável', fin.empresa || '---'],
      ['Data de Início', fin.data_inicio || '---'],
      ['Data de Término', fin.data_termino || '---'],
      ['Escopo Executado', fin.escopo || '---'],
    ],
    theme: 'striped',
    headStyles: { fillColor: [0, 126, 122] },
    styles: { fontSize: 9 }
  });
  
  currentY = (doc as any).lastAutoTable.finalY + 15;

  // 3. Performance Metrics (HH & S-Curve Summary)
  doc.setFillColor(249, 178, 51); // brand-gold
  doc.rect(15, currentY, pageWidth - 30, 25, 'F');
  
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('MÉTRICAS DE PERFORMANCE E HH', 20, currentY + 7);
  
  doc.setFontSize(14);
  doc.text(`${fin.hh_total || 0} HH`, 20, currentY + 18);
  doc.setFontSize(8);
  doc.text('TOTAL HOMEM-HORA', 20, currentY + 22);
  
  doc.setFontSize(14);
  doc.text('100%', pageWidth - 60, currentY + 18);
  doc.setFontSize(8);
  doc.text('AVANÇO CURVA-S FINAL', pageWidth - 60, currentY + 22);

  currentY += 35;

  // 4. Comparison Section (After Photos)
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Evidências Fotográficas (Conclusão)', 15, currentY);
  currentY += 10;

  const photos = Array.isArray(fin.photos) ? fin.photos : JSON.parse(fin.photos || '[]');
  
  if (photos.length > 0) {
    for (let i = 0; i < photos.length; i++) {
        const p = photos[i];
        if (currentY > 230) {
            doc.addPage();
            currentY = 20;
        }

        try {
            doc.addImage(p.data, 'JPEG', 15, currentY, 85, 50);
            doc.setFontSize(8);
            doc.setFont('helvetica', 'bold');
            doc.text(`Evidência de Conclusão - Local: ${p.local || 'Não especificado'}`, 15, currentY + 55);
            
            if (i + 1 < photos.length) {
                const p2 = photos[i + 1];
                doc.addImage(p2.data, 'JPEG', 110, currentY, 85, 50);
                doc.text(`Evidência de Conclusão - Local: ${p2.local || 'Não especificado'}`, 110, currentY + 55);
                i++;
            }
            currentY += 65;
        } catch (e) {
            console.error('Error adding image to PDF', e);
        }
    }
  }

  // 5. Checklists Info
  if (currentY > 240) { doc.addPage(); currentY = 20; }
  currentY += 10;
  doc.setFontSize(12);
  doc.text('Conformidade e Observações', 15, currentY);
  currentY += 10;
  
  const compliance = [];
  if (fin.acessibilidade) compliance.push('Acessibilidade Conforme');
  if (fin.guia_arquitetura) compliance.push('Seguiu Guia de Arquitetura');
  if (fin.sem_incidentes) compliance.push('Trabalho Sem Incidentes (SSMA)');
  
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`Status: ${compliance.join(', ') || 'Sem notas adicionais'}`, 15, currentY);
  currentY += 10;
  
  if (fin.observacoes) {
    const splitObs = (doc as any).splitTextToSize(`Obervações: ${fin.observacoes}`, pageWidth - 30);
    doc.text(splitObs, 15, currentY);
    currentY += (splitObs.length * 5) + 10;
  }

  // 6. Signatures
  if (currentY > 230) { doc.addPage(); currentY = 20; }
  currentY += 20;
  
  if (fin.assinatura_contratada) {
    doc.addImage(fin.assinatura_contratada, 'PNG', 15, currentY, 50, 20);
  }
  doc.line(15, currentY + 22, 90, currentY + 22);
  doc.text(`Responável Contratada: ${fin.nome_contratada}`, 15, currentY + 27);
  
  if (fin.assinatura_fiscal) {
    doc.addImage(fin.assinatura_fiscal, 'PNG', 110, currentY, 50, 20);
  }
  doc.line(110, currentY + 22, 185, currentY + 22);
  doc.text(`Fiscal Serra Sul: ${fin.nome_fiscal}`, 110, currentY + 27);

  // FINAL DOWNLOAD TRIGGER
  triggerPDFDownload(doc, fileName);
};

// ─────────────────────────────────────────────────────────────────────────────
// INSPEÇÃO ESCOLAR — PDF Estruturado (Paleta Oficial Vale S.A.)
// ─────────────────────────────────────────────────────────────────────────────
export const generateSchoolInspectionPDF = async (inspecao: any) => {
  const doc = new jsPDF({ putOnlyUsedFonts: true }) as jsPDFWithAutoTable;
  const pageWidth = doc.internal.pageSize.getWidth();

  // ── Cores Vale ──────────────────────────────────────────────────────────────
  const VALE_TEAL:   [number, number, number] = [0, 126, 122];    // #007E7A
  const VALE_GOLD:   [number, number, number] = [236, 177, 31];   // #ECB11F
  const VALE_GRAY:   [number, number, number] = [145, 145, 145];  // #919191
  const DARK:        [number, number, number] = [15, 23, 42];     // Slate 900
  const WHITE:       [number, number, number] = [255, 255, 255];

  const fileName = `Inspecao_Escolar_${inspecao.num_inspeccao || inspecao.id || 'SST'}.pdf`;
  doc.setProperties({
    title: `Inspeção Escolar — ${inspecao.escola_nome}`,
    subject: 'Inspeção Técnica Escolar — Serra Sul SST',
    author: 'Serra Sul Engineering',
    creator: 'jsPDF'
  });

  // ── Capa / Header ────────────────────────────────────────────────────────────
  doc.setFillColor(...VALE_TEAL);
  doc.rect(0, 0, pageWidth, 48, 'F');

  // Faixa amarela no topo (3px)
  doc.setFillColor(...VALE_GOLD);
  doc.rect(0, 0, pageWidth, 3, 'F');

  try { doc.addImage('/logo-serra-sul.png', 'PNG', 165, 9, 30, 24); } catch {}

  doc.setTextColor(...WHITE);
  doc.setFontSize(20);
  doc.setFont('helvetica', 'bold');
  doc.text('Inspeção Técnica Escolar', 15, 22);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(204, 235, 233);
  doc.text(`N° ${inspecao.num_inspeccao || '—'}   |   Tipo: ${inspecao.tipo_inspecao || 'Rotina'}`, 15, 31);
  doc.text(`Emissão: ${new Date().toLocaleDateString('pt-BR')}`, 15, 38);

  let currentY = 58;

  // ── Dados da Inspeção ────────────────────────────────────────────────────────
  doc.setTextColor(...DARK);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('IDENTIFICAÇÃO DA INSPEÇÃO', 15, currentY);
  currentY += 5;

  autoTable(doc, {
    startY: currentY,
    theme: 'plain',
    body: [
      ['Unidade Escolar:', inspecao.escola_nome || '—', 'ID SAP:', inspecao.escola_id_sap || '—'],
      ['Data da Inspeção:', inspecao.data_inspecao ? new Date(inspecao.data_inspecao).toLocaleDateString('pt-BR') : '—', 'Fiscal Responsável:', inspecao.fiscal_nome || inspecao.fiscal || 'SST'],
      ['Total de Ambientes:', (inspecao.itens || []).length, 'Status Geral:', (inspecao.itens || []).some((i: any) => i.status === 'nao_conforme') ? 'NÃO CONFORME' : 'CONFORME'],
      ['Representante:', inspecao.rep_nome || 'Não informado', '', ''],
    ],
    headStyles: { fillColor: [241, 245, 249], textColor: [71, 85, 105], fontStyle: 'bold' },
    styles: { fontSize: 9, cellPadding: 2.5 },
    columnStyles: {
      0: { fontStyle: 'bold', textColor: VALE_GRAY, cellWidth: 38 },
      2: { fontStyle: 'bold', textColor: VALE_GRAY, cellWidth: 38 },
    },
    margin: { left: 15, right: 15 }
  });

  currentY = (doc as any).lastAutoTable.finalY + 12;

  // ── Tabela de Ambientes ──────────────────────────────────────────────────────
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('AMBIENTES INSPECIONADOS', 15, currentY);
  currentY += 5;

  const itens: any[] = Array.isArray(inspecao.itens) ? inspecao.itens : [];

  const tableBody = itens.map((item: any, idx: number) => {
    const statusLabel =
      item.status === 'conforme'     ? 'Conforme'     :
      item.status === 'nao_conforme' ? 'Não Conforme' : 'Parcial';
    return [
      `${idx + 1}`,
      item.bloco || '—',
      item.local || '—',
      statusLabel,
      item.descricao_problema || '—',
      item.data_limite ? new Date(item.data_limite).toLocaleDateString('pt-BR') : '—',
    ];
  });

  autoTable(doc, {
    startY: currentY,
    head: [['Nº', 'Bloco/Setor', 'Local Específico', 'Status', 'Observações', 'Prazo']],
    body: tableBody,
    theme: 'striped',
    headStyles: { fillColor: VALE_TEAL, textColor: WHITE, fontSize: 8, fontStyle: 'bold' },
    bodyStyles: { fontSize: 8 },
    alternateRowStyles: { fillColor: [245, 251, 251] },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 28 },
      2: { cellWidth: 35 },
      3: {
        cellWidth: 26,
        fontStyle: 'bold',
      },
      4: { cellWidth: 'auto' },
      5: { cellWidth: 22, halign: 'center' },
    },
    // Colorir status automaticamente
    didParseCell: (data: any) => {
      if (data.column.index === 3 && data.section === 'body') {
        const val = data.cell.text[0];
        if (val === 'Não Conforme') data.cell.styles.textColor = [220, 38, 38];
        if (val === 'Conforme')     data.cell.styles.textColor = [5, 150, 105];
        if (val === 'Parcial')      data.cell.styles.textColor = [180, 120, 0];
      }
    },
    margin: { left: 15, right: 15 }
  });

  currentY = (doc as any).lastAutoTable.finalY + 15;

  // ── Registro Fotográfico ─────────────────────────────────────────────────────
  const itensFotos = itens.filter((i: any) => Array.isArray(i.fotos_antes) && i.fotos_antes.length > 0);

  if (itensFotos.length > 0) {
    if (currentY > 200) { doc.addPage(); currentY = 20; }
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...DARK);
    doc.text('REGISTRO FOTOGRÁFICO', 15, currentY);
    doc.setFillColor(...VALE_GOLD);
    doc.rect(15, currentY + 2, 60, 1.5, 'F');
    currentY += 12;

    for (const item of itensFotos) {
      if (currentY > 240) { doc.addPage(); currentY = 20; }

      // Sub-cabeçalho do ambiente
      doc.setFillColor(242, 242, 247);
      doc.rect(15, currentY, pageWidth - 30, 7, 'F');
      doc.setFontSize(8);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...VALE_TEAL);
      doc.text(`📍 ${item.bloco || 'Bloco'} — ${item.local || 'Local'}`, 18, currentY + 5);
      doc.setTextColor(...DARK);
      currentY += 10;

      let col = 0;
      const imgW = 85, imgH = 55, gap = 10;
      for (const foto of item.fotos_antes) {
        if (currentY > 220) { doc.addPage(); currentY = 20; }
        const xPos = 15 + col * (imgW + gap);
        try {
          doc.addImage(foto, 'JPEG', xPos, currentY, imgW, imgH);
        } catch {}
        col++;
        if (col >= 2) { col = 0; currentY += imgH + 8; }
      }
      if (col > 0) currentY += imgH + 8;
      currentY += 4;
    }
  }

  // ── Resumo de Conformidade ────────────────────────────────────────────────────
  if (currentY > 240) { doc.addPage(); currentY = 20; }
  const conformes    = itens.filter((i: any) => i.status === 'conforme').length;
  const naoConformes = itens.filter((i: any) => i.status === 'nao_conforme').length;
  const parciais     = itens.filter((i: any) => i.status === 'parcial').length;

  doc.setFillColor(...DARK);
  doc.rect(15, currentY, pageWidth - 30, 12, 'F');
  doc.setTextColor(...WHITE);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text(`CONFORMES: ${conformes}   |   NÃO CONFORMES: ${naoConformes}   |   PARCIAIS: ${parciais}`, pageWidth / 2, currentY + 8, { align: 'center' });
  currentY += 20;

  // ── Assinaturas ──────────────────────────────────────────────────────────────
  if (currentY > 230) { doc.addPage(); currentY = 20; }
  
  const sigW = 50, sigH = 20;

  // Fiscal
  if (inspecao.signature_fiscal) {
    try { doc.addImage(inspecao.signature_fiscal, 'PNG', 15, currentY, sigW, sigH); } catch {}
  }
  doc.setTextColor(...DARK);
  doc.setFontSize(8);
  doc.line(15, currentY + sigH + 2, 90, currentY + sigH + 2);
  doc.text(`Fiscal: ${inspecao.fiscal_nome || 'Responsável SST'}`, 15, currentY + sigH + 8);

  // Representante
  if (inspecao.signature_rep) {
    try { doc.addImage(inspecao.signature_rep, 'PNG', 115, currentY, sigW, sigH); } catch {}
  }
  doc.line(115, currentY + sigH + 2, 195, currentY + sigH + 2);
  doc.text(`Representante: ${inspecao.rep_nome || 'Unidade Escolar'}`, 115, currentY + sigH + 8);

  // ── Paginação ─────────────────────────────────────────────────────────────────
  const pageCount = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(7);
    doc.setTextColor(...VALE_GRAY);
    doc.text(
      `Pág. ${i}/${pageCount}   |   Serra Sul Engenharia SST   |   Gerado em ${new Date().toLocaleString('pt-BR')}`,
      pageWidth / 2,
      doc.internal.pageSize.getHeight() - 8,
      { align: 'center' }
    );
  }

  triggerPDFDownload(doc, fileName);
};

