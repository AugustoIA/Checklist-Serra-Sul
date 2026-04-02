import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { IServiceOrder, IOSChecklistAnswer } from '@/types/database.types';

/**
 * 💡 SOLID: Single Responsibility Principle.
 * A classe abstrata injetável do PDF Service simplesmente recebe os Modelos de Dados consolidados e expele o buffer (BLOB).
 * Deixou de ser um spaguetti code amarrado à UI (DOM elements) como era no antigo "pdf-generator.js".
 */
export class PDFService {
  constructor(private readonly osData: IServiceOrder, private readonly answers: IOSChecklistAnswer[]) {}

  public async generateReportBlob(): Promise<Blob> {
    // A4 Portrait, mm
    const doc = new jsPDF({
      orientation: 'p',
      unit: 'mm',
      format: 'a4',
      putOnlyUsedFonts: true
    });
    
    // Set Metadata
    const fileName = `OS_${this.osData.os_number}_Relatorio.pdf`;
    if (doc.setProperties) {
      doc.setProperties({
        title: fileName.replace('.pdf', ''),
        subject: 'Relatório de Ordem de Serviço - Serra Sul',
        author: 'Serra Sul System',
        creator: 'jsPDF'
      });
    }

    // Header Style (Enterprise Branding)
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(21, 128, 61); // brand-green
    doc.text(`Ordem de Serviço Nº: ${this.osData.os_number}`, 14, 22);
    
    // SubHeader: Status & Datas
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text(`Data de Abertura: ${new Date(this.osData.open_date).toLocaleDateString('pt-BR')}`, 14, 30);
    
    doc.setFont('helvetica', 'bold');
    const [r, g, b] = this.getStatusColor(this.osData.status);
    doc.setTextColor(r, g, b);
    doc.text(`Status: ${this.osData.status.toUpperCase()}`, 100, 30);

    // Dynamic Data Table Mapping 
    const tableBody = this.answers.map(ans => [
      ans.item_id, // Seria o nome do Checklist item
      ans.is_checked ? 'CONFORME' : 'NÃO CONFORME / PEND.',
      String(ans.quantity || '-'),
      ans.notes || 'N/A'
    ]);

    // Usando Autotable de forma isolada, não manipulando arrays expostos de DataBinding
    autoTable(doc, { 
      startY: 38,
      head: [['Item Verificado', 'Status', 'Qtd', 'Observações Técnicas']],
      body: tableBody,
      theme: 'grid',
      headStyles: { fillColor: [21, 128, 61], textColor: 255 }, // Brand Green background on header
      alternateRowStyles: { fillColor: [248, 250, 252] } // subtle slade-50 background  
    });

    // Retornamos um Blob em vez de doc.save() direto. 
    // Assim o Controller na UI/Client Node decide se quer fazer "Preview", Enviar por "Email Action" ou "Download".
    // IMPORTANTE: O caller deve usar o Blob com o tipo 'application/pdf' para garantir o nome correto no download.
    return doc.output('blob');
  }

  // Pure function helper for color decoupling
  private getStatusColor(status: string): [number, number, number] {
    switch (status) {
      case 'pendente': return [220, 38, 38]; // Red
      case 'andamento': return [202, 138, 4]; // Yellow
      case 'finalizada': return [21, 128, 61]; // Green
      default: return [100, 100, 100]; // Gray
    }
  }
}
