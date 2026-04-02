import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { triggerPDFDownload } from './download-pdf';

export const generateRDOPDF = async (rdo: any) => {
  const doc = new jsPDF({ putOnlyUsedFonts: true });

  // ── Metadados ─────────────────────────────────────────────────────────────
  const safeDate = rdo.data
    ? new Date(rdo.data).toLocaleDateString('pt-BR').replace(/\//g, '-')
    : 'SEM-DATA';
  const osNum = rdo.ordens_servico?.num_os || rdo.ordens_servico?.numero_os || `OS-${rdo.os_id || '?'}`;
  const fileName = `RDO_${osNum}_${safeDate}.pdf`;

  doc.setProperties({
    title: `RDO - ${osNum} - ${safeDate}`,
    subject: 'Relatorio Diario de Obra - Serra Sul',
    author: rdo.responsavel_nome || 'Serra Sul System',
    creator: 'Serra Sul Engineering System'
  });

  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const ml = 15; // margin left
  const mr = pageW - 15; // margin right

  // ══════════════════════════════════════════════════════════════════════════
  // PÁGINA 1 — CABEÇALHO + DADOS GERAIS
  // ══════════════════════════════════════════════════════════════════════════

  // Faixa superior escura
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageW, 45, 'F');

  // Faixa dourada lateral
  doc.setFillColor(212, 175, 55);
  doc.rect(0, 0, 5, 45, 'F');

  // Título
  doc.setTextColor(212, 175, 55);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('RELATORIO DIARIO DE OBRA', ml + 5, 18);

  doc.setTextColor(180, 200, 220);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text('RDO — Serra Sul Engenharia | Sistema de Controle de Campo', ml + 5, 26);

  // Badge O.S. e Data
  doc.setFillColor(30, 50, 80);
  doc.rect(ml + 5, 30, 80, 10, 'F');
  doc.setTextColor(212, 175, 55);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text(`O.S.: ${osNum}`, ml + 8, 37);

  doc.setFillColor(30, 50, 80);
  doc.rect(ml + 95, 30, 80, 10, 'F');
  doc.setTextColor(255, 255, 255);
  doc.text(`Data: ${new Date(rdo.data).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })}`, ml + 98, 37);

  let cy = 55; // currentY

  // ── 1. IDENTIFICAÇÃO DO RELATÓRIO ─────────────────────────────────────────
  doc.setFillColor(241, 245, 249);
  doc.rect(ml, cy, pageW - 30, 7, 'F');
  doc.setTextColor(30, 41, 59);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('1. IDENTIFICACAO DO RELATORIO', ml + 3, cy + 5);
  cy += 9;

  autoTable(doc, {
    startY: cy,
    body: [
      ['Responsavel Tecnico:', rdo.responsavel_nome || 'N/A',
       'Empresa Contratada:', rdo.ordens_servico?.empresa || 'N/A'],
      ['Condicao Climatica:', rdo.clima?.replace(/[^\x00-\x7F]/g, '') || 'N/A',
       'Condicao do Solo:', rdo.condicao_solo || 'N/A'],
      ['Desvio por Clima:', rdo.desvio_clima ? 'SIM — Houve impacto' : 'NAO',
       'Gerado em:', new Date().toLocaleString('pt-BR')],
    ],
    theme: 'plain',
    styles: { fontSize: 8, cellPadding: { top: 2, bottom: 2, left: 3, right: 3 } },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 42, textColor: [71, 85, 105] },
      1: { cellWidth: 'auto' },
      2: { fontStyle: 'bold', cellWidth: 42, textColor: [71, 85, 105] },
      3: { cellWidth: 'auto' },
    },
    margin: { left: ml, right: 15 }
  });
  cy = (doc as any).lastAutoTable.finalY + 8;

  // ── 2. EFETIVO EM CAMPO ───────────────────────────────────────────────────
  doc.setFillColor(241, 245, 249);
  doc.rect(ml, cy, pageW - 30, 7, 'F');
  doc.setTextColor(30, 41, 59);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('2. EFETIVO EM CAMPO', ml + 3, cy + 5);
  cy += 9;

  const efProprio = Number(rdo.efetivo_proprio) || 0;
  const efTerceiro = Number(rdo.efetivo_terceiro) || 0;
  const efTotal = efProprio + efTerceiro;
  const hh = efTotal * 8; // HH estimado (8h/dia)

  autoTable(doc, {
    startY: cy,
    head: [['Categoria', 'Qtd Trabalhadores', 'HH Estimado (8h/dia)', 'Participacao']],
    body: [
      ['Equipe Propria (Serra Sul)', efProprio, `${efProprio * 8} HH`, efTotal > 0 ? `${Math.round((efProprio / efTotal) * 100)}%` : '—'],
      ['Terceirizados / Subempreiteiros', efTerceiro, `${efTerceiro * 8} HH`, efTotal > 0 ? `${Math.round((efTerceiro / efTotal) * 100)}%` : '—'],
      ['TOTAL GERAL DO DIA', { content: efTotal.toString(), styles: { fontStyle: 'bold' } }, { content: `${hh} HH`, styles: { fontStyle: 'bold' } }, '100%'],
    ],
    theme: 'striped',
    headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontSize: 8 },
    bodyStyles: { fontSize: 8 },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { cellWidth: 'auto' },
      1: { cellWidth: 38, halign: 'center' },
      2: { cellWidth: 38, halign: 'center' },
      3: { cellWidth: 28, halign: 'center' },
    },
    margin: { left: ml, right: 15 }
  });
  cy = (doc as any).lastAutoTable.finalY + 8;

  // ── 3. ATIVIDADES REALIZADAS ──────────────────────────────────────────────
  if (cy > 220) { doc.addPage(); cy = 20; }

  doc.setFillColor(241, 245, 249);
  doc.rect(ml, cy, pageW - 30, 7, 'F');
  doc.setTextColor(30, 41, 59);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('3. SERVICOS EXECUTADOS NO DIA', ml + 3, cy + 5);
  cy += 9;

  const atividades = rdo.atividades_realizadas || 'Nenhuma atividade registrada.';
  // Detectar se tem formato de lista com marcadores
  const atividadeLines = atividades.split('\n').filter((l: string) => l.trim());

  if (atividadeLines.length > 1) {
    const rows = atividadeLines.map((linha: string, i: number) => [`${i + 1}.`, linha.trim()]);
    autoTable(doc, {
      startY: cy,
      body: rows,
      theme: 'striped',
      bodyStyles: { fontSize: 8 },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      columnStyles: {
        0: { cellWidth: 8, halign: 'center', textColor: [16, 185, 129], fontStyle: 'bold' },
        1: { cellWidth: 'auto' }
      },
      margin: { left: ml, right: 15 }
    });
    cy = (doc as any).lastAutoTable.finalY + 8;
  } else {
    autoTable(doc, {
      startY: cy,
      body: [[atividades]],
      theme: 'plain',
      bodyStyles: { fontSize: 9, cellPadding: { top: 4, bottom: 4, left: 5, right: 5 }, fontStyle: 'italic' },
      margin: { left: ml, right: 15 }
    });
    cy = (doc as any).lastAutoTable.finalY + 8;
  }

  // ── 4. OCORRÊNCIAS ────────────────────────────────────────────────────────
  if (rdo.ocorrencias_obs) {
    if (cy > 220) { doc.addPage(); cy = 20; }

    doc.setFillColor(254, 243, 199);
    doc.rect(ml, cy, pageW - 30, 7, 'F');
    doc.setTextColor(146, 64, 14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text('4. OCORRENCIAS E OBSERVACOES', ml + 3, cy + 5);
    cy += 9;

    const obsLines = doc.splitTextToSize(rdo.ocorrencias_obs, pageW - 34);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(120, 53, 15);
    doc.text(obsLines, ml + 3, cy + 4);
    cy += (obsLines.length * 4.5) + 12;
    doc.setTextColor(15, 23, 42);
  }

  // ── 5. INSUMOS / MATERIAIS APLICADOS ─────────────────────────────────────
  const insumos = Array.isArray(rdo.insumos) ? rdo.insumos : [];
  if (insumos.length > 0) {
    if (cy > 200) { doc.addPage(); cy = 20; }

    doc.setFillColor(241, 245, 249);
    doc.rect(ml, cy, pageW - 30, 7, 'F');
    doc.setTextColor(30, 41, 59);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text('5. INSUMOS / MATERIAIS APLICADOS', ml + 3, cy + 5);
    cy += 9;

    const insBody = insumos.map((ins: any, i: number) => [
      `${i + 1}`,
      ins.nome || ins.descricao || 'Material',
      ins.categoria || '—',
      `${ins.quantidade || 0} ${ins.unidade_medida || 'un'}`
    ]);

    autoTable(doc, {
      startY: cy,
      head: [['#', 'Material / Insumo', 'Categoria', 'Qtd Consumida']],
      body: insBody,
      theme: 'striped',
      headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontSize: 8 },
      bodyStyles: { fontSize: 8 },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      columnStyles: {
        0: { cellWidth: 8, halign: 'center' },
        1: { cellWidth: 'auto' },
        2: { cellWidth: 35 },
        3: { cellWidth: 30, halign: 'right' },
      },
      margin: { left: ml, right: 15 }
    });
    cy = (doc as any).lastAutoTable.finalY + 8;
  }

  // ── 6. ASSINATURA DIGITAL ─────────────────────────────────────────────────
  if (cy > 210) { doc.addPage(); cy = 20; }

  doc.setFillColor(15, 23, 42);
  doc.rect(ml, cy, pageW - 30, 7, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('6. VALIDACAO E ASSINATURA DO RESPONSAVEL TECNICO', ml + 3, cy + 5);
  cy += 11;

  if (rdo.assinatura_url && !rdo.assinatura_url.startsWith('data:image')) {
    // URL externa — tentar inserir imagem
    try {
      doc.addImage(rdo.assinatura_url, 'PNG', ml, cy, 60, 22);
    } catch {
      // ignore
    }
  }

  // Linha de assinatura
  doc.setDrawColor(150, 150, 150);
  doc.setLineWidth(0.4);
  doc.line(ml, cy + 25, ml + 80, cy + 25);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text(rdo.responsavel_nome || 'Responsavel Tecnico', ml, cy + 30);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  if (rdo.assinatura_url) {
    doc.text('Assinatura digital confirmada', ml, cy + 35);
    doc.text(`Em: ${new Date(rdo.created_at || Date.now()).toLocaleString('pt-BR')}`, ml, cy + 39);
    if (rdo.assinatura_lat && rdo.assinatura_lng) {
      doc.text(`Geo-validado: Lat ${rdo.assinatura_lat?.toFixed(5)}, Lng ${rdo.assinatura_lng?.toFixed(5)}`, ml, cy + 43);
    }
  } else {
    doc.setTextColor(200, 0, 0);
    doc.text('AGUARDANDO ASSINATURA DIGITAL', ml, cy + 35);
  }
  cy += 50;

  // ══════════════════════════════════════════════════════════════════════════
  // PÁGINA DE FOTOS (se houver)
  // ══════════════════════════════════════════════════════════════════════════
  const fotos = Array.isArray(rdo.rdo_fotos) ? rdo.rdo_fotos : [];
  const fotosComDados = fotos.filter((f: any) => f.url_foto);

  if (fotosComDados.length > 0) {
    doc.addPage();

    // Cabeçalho da página de fotos
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, pageW, 18, 'F');
    doc.setFillColor(212, 175, 55);
    doc.rect(0, 0, 5, 18, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('REGISTRO FOTOGRAFICO DE OBRA', ml + 5, 12);
    doc.setFontSize(8);
    doc.setTextColor(180, 200, 220);
    doc.text(`O.S. ${osNum} | ${new Date(rdo.data).toLocaleDateString('pt-BR')} | Resp.: ${rdo.responsavel_nome || 'N/A'}`, pageW - 15, 12, { align: 'right' });

    let photoY = 25;
    let col = 0;
    const imgW = 85;
    const imgH = 60;
    const spacing = 10;

    for (const foto of fotosComDados) {
      if (photoY > 230) {
        doc.addPage();
        // Mini cabeçalho continuação
        doc.setFillColor(15, 23, 42);
        doc.rect(0, 0, pageW, 10, 'F');
        doc.setTextColor(180, 200, 220);
        doc.setFontSize(7);
        doc.text(`Registro Fotografico — Continuacao | RDO ${osNum}`, ml, 7);
        photoY = 18;
        col = 0;
      }

      const xPos = ml + col * (imgW + spacing);

      try {
        // Detectar tipo da imagem
        const src = foto.url_foto as string;
        const imgType = src.includes('data:image/png') ? 'PNG' : 'JPEG';
        doc.addImage(src, imgType, xPos, photoY, imgW, imgH);
      } catch {
        // Foto inválida: mostrar placeholder
        doc.setFillColor(240, 240, 240);
        doc.rect(xPos, photoY, imgW, imgH, 'F');
        doc.setFontSize(7);
        doc.setTextColor(150);
        doc.text('[Imagem indisponivel]', xPos + imgW / 2, photoY + imgH / 2, { align: 'center' });
      }

      // Legenda abaixo da foto
      doc.setFontSize(7);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(80, 80, 80);
      const legenda = foto.legenda || `Foto ${fotosComDados.indexOf(foto) + 1} de ${fotosComDados.length}`;
      const legendaLines = doc.splitTextToSize(legenda, imgW);
      doc.text(legendaLines, xPos, photoY + imgH + 4);

      col++;
      if (col >= 2) {
        col = 0;
        photoY += imgH + 16;
      }
    }
  }

  // ══════════════════════════════════════════════════════════════════════════
  // RODAPÉ EM TODAS AS PÁGINAS
  // ══════════════════════════════════════════════════════════════════════════
  const totalPages = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);

    // Linha separadora
    doc.setDrawColor(212, 175, 55);
    doc.setLineWidth(0.3);
    doc.line(ml, pageH - 13, mr, pageH - 13);

    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text(`Serra Sul Engenharia — RDO ${osNum} — ${safeDate}`, ml, pageH - 8);
    doc.text(`Pagina ${i} de ${totalPages}`, mr, pageH - 8, { align: 'right' });

    // Marca d'água sutil "DOCUMENTO OFICIAL"
    if (i === 1) {
      doc.setTextColor(230, 235, 240);
      doc.setFontSize(28);
      doc.setFont('helvetica', 'bold');
      doc.text('RDO OFICIAL', pageW / 2, pageH / 2 + 40, { align: 'center', angle: 45 });
    }
  }

  // DOWNLOAD
  triggerPDFDownload(doc, fileName);
};
