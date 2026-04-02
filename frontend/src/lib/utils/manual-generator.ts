import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { triggerPDFDownload } from './download-pdf';

export const generateManualPDF = async () => {
  const doc = new jsPDF({
    putOnlyUsedFonts: true
  });
  
  const fileName = "Manual_do_Sistema_Serra_Sul.pdf";
  
  if (doc.setProperties) {
    doc.setProperties({
      title: 'Manual do Sistema Serra Sul',
      subject: 'Manual de Operação & Guia Tecnológico',
      author: 'Serra Sul Engineering',
      creator: 'jsPDF'
    });
  }

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // --- PÁGINA 1: CAPA PREMIUM ---
  doc.setFillColor(30, 41, 59); // Slate 900
  doc.rect(0, 0, pageWidth, pageHeight, 'F');
  
  // Detalhe Gold
  doc.setFillColor(212, 175, 55); // Brand Gold
  doc.rect(0, 60, 15, 80, 'F');

  doc.setTextColor(212, 175, 55);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(45);
  doc.text('MANUAL DO', 25, 100);
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(28);
  doc.text('SISTEMA', 25, 125);

  doc.setFontSize(14);
  doc.setFont('helvetica', 'normal');
  doc.text('MANUAL DE OPERAÇÃO & GUIA TECNOLÓGICO', 25, 150);
  
  doc.setDrawColor(255, 255, 255, 0.2);
  doc.line(25, 160, 150, 160);

  doc.setFontSize(10);
  doc.text('ENGENHARIA DE ALTA PERFORMANCE | VERSÃO 2026.1', 25, 175);
  doc.text('CONTROLE DE CAMPO • LOGÍSTICA • BI EXECUTIVO', 25, 182);

  // --- PÁGINA 2: INTRODUÇÃO & TECNOLOGIA ---
  doc.addPage();
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.text('1. CONCEITO & TECNOLOGIA', 20, 30);
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  const intro = "O Sistema Serra Sul é um ecossistema digital projetado para eliminar falhas de comunicação e perdas financeiras no canteiro de obras. Unimos mobilidade total com inteligência de dados.";
  doc.text(doc.splitTextToSize(intro, pageWidth - 40), 20, 45);

  // Box Tecnologia
  doc.setFillColor(248, 250, 252); // Slate 50
  doc.roundedRect(20, 65, pageWidth - 40, 80, 5, 5, 'F');
  
  doc.setFont('helvetica', 'bold');
  doc.text('• MODO PWA (OFFLINE-FIRST)', 30, 80);
  doc.setFont('helvetica', 'normal');
  doc.text('O sistema funciona sem internet. Dados são sincronizados automaticamente ao detectar sinal.', 30, 88);

  doc.setFont('helvetica', 'bold');
  doc.text('• INTELIGÊNCIA CLIMÁTICA', 30, 105);
  doc.setFont('helvetica', 'normal');
  doc.text('O sistema detecta via GPS o clima e solo, facilitando o preenchimento do Diário de Obra.', 30, 113);

  doc.setFont('helvetica', 'bold');
  doc.text('• ASSINATURA DIGITAL GEO-VALIDADA', 30, 130);
  doc.setFont('helvetica', 'normal');
  doc.text('Validação técnica via touch com registro de coordenadas GPS do responsável.', 30, 138);

  // Box Segurança
  doc.setFillColor(30, 41, 59);
  doc.roundedRect(20, 160, pageWidth - 40, 60, 5, 5, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(12);
  doc.text('SEGURANÇA DE DADOS & PRIVACIDADE', 30, 175);
  doc.setFontSize(9);
  doc.text('• Criptografia Bancária (SSL/TLS)', 30, 185);
  doc.text('• Backups Diários em Nuvem (Google/AWS)', 30, 192);
  doc.text('• Controle de Acesso por Cargo (RBAC)', 30, 199);
  doc.text('• Acesso Blindado: Dados confidenciais restritos à diretoria.', 30, 206);

  // --- PÁGINA 3: PASSO A PASSO ---
  doc.addPage();
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.text('2. O FLUXO DE TRABALHO', 20, 30);

  const steps = [
    ['PASSO 1: CHECKLIST', 'Inspeção técnica em campo. O sistema identifica falhas e gera inconformidades.'],
    ['PASSO 2: O.S.', 'As falhas viram Ordens de Serviço. Gestão de prazos, custos e fornecedores.'],
    ['PASSO 3: RDO', 'Diário de obra geo-validado. Registro de efetivo, fotos e assinatura digital.'],
    ['PASSO 4: SUPRIMENTOS', 'Requisição de materiais e controle de estoque com baixa automática.'],
    ['PASSO 5: INDICADORES', 'Análise executiva do progresso físico e financeiro através de painéis inteligentes.']
  ];

  autoTable(doc, {
    startY: 45,
    head: [['Etapa do Processo', 'O que o sistema faz por você']],
    body: steps,
    theme: 'grid',
    headStyles: { fillColor: [212, 175, 55], textColor: [30, 41, 59], fontStyle: 'bold' },
    styles: { cellPadding: 8, fontSize: 10 },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 50 } }
  });

  // --- RODAPÉ ---
  const totalPages = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text(`Guia Oficial Serra Sul - Manual do Sistema`, 20, 285);
    doc.text(`Página ${i} de ${totalPages}`, pageWidth - 40, 285);
  }

  // FINAL DOWNLOAD TRIGGER
  triggerPDFDownload(doc, fileName);
};
