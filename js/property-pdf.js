/**
 * PDF Generator for Property Inventory
 * Grouped by Category with Status coloring
 */

class PropertyPDFGenerator {
    constructor() {
        this.jsPDF = window.jspdf?.jsPDF;
    }

    async generateReport(properties) {
        if (!this.jsPDF) {
            throw new Error('jsPDF não carregado');
        }

        const doc = new this.jsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: 'a4',
            putOnlyUsedFonts: true
        });

        // Set Metadata if possible
        const title = properties._filename || 'inventario_imoveis';
        if (doc.setProperties) {
            doc.setProperties({
                title: title.replace('.pdf', ''),
                subject: 'Inventário de Imóveis - Serra Sul',
                author: 'Serra Sul System',
                creator: 'jsPDF'
            });
        }

        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        const margin = 15;
        let yPos = margin;

        const colors = {
            primary: [26, 90, 138],
            vago: [239, 68, 68],
            reforma: [0, 162, 255],
            ocupado: [16, 185, 129],
            headerBg: [240, 245, 250]
        };

        // ===== HEADER =====
        doc.setFontSize(16);
        doc.setTextColor(...colors.primary);
        doc.setFont('helvetica', 'bold');
        doc.text('RELATÓRIO DE INVENTÁRIO DE IMÓVEIS', pageWidth / 2, yPos + 5, { align: 'center' });

        doc.setFontSize(9);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(100, 100, 100);
        doc.text(`Gerado em: ${new Date().toLocaleString('pt-BR')}`, pageWidth / 2, yPos + 12, { align: 'center' });

        yPos += 20;

        // ===== SUMMARY TABLE =====
        const stats = this.calculateStats(properties);
        doc.setFillColor(...colors.headerBg);
        doc.roundedRect(margin, yPos, pageWidth - 2 * margin, 20, 2, 2, 'F');

        doc.setFontSize(10);
        doc.setTextColor(0, 0, 0);
        doc.setFont('helvetica', 'bold');
        doc.text('RESUMO DO INVENTÁRIO', margin + 5, yPos + 7);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.text(`Total: ${stats.total}`, margin + 5, yPos + 14);
        doc.setTextColor(...colors.vago);
        doc.text(`Vagos: ${stats.vago}`, margin + 35, yPos + 14);
        doc.setTextColor(...colors.reforma);
        doc.text(`Reforma: ${stats.reforma}`, margin + 65, yPos + 14);
        doc.setTextColor(...colors.ocupado);
        doc.text(`Ocupados: ${stats.ocupado} (${stats.percentOcupado}%)`, margin + 95, yPos + 14);

        yPos += 30;

        // ===== GROUPED LIST =====
        const categories = this.groupProperties(properties);

        for (const [catName, list] of Object.entries(categories)) {
            if (list.length === 0) continue;

            // Check page overflow for category header
            if (yPos > pageHeight - 30) {
                doc.addPage();
                yPos = margin;
            }

            // Category Header
            doc.setFillColor(...colors.primary);
            doc.rect(margin, yPos, pageWidth - 2 * margin, 7, 'F');
            doc.setTextColor(255, 255, 255);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(10);
            doc.text(`${catName.toUpperCase()} (${list.length})`, margin + 3, yPos + 5);
            yPos += 10;

            // Table Headers
            doc.setTextColor(100, 100, 100);
            doc.setFontSize(8);
            doc.text('COMPLEMENTO', margin + 3, yPos);
            doc.text('MODELO', margin + 70, yPos);
            doc.text('TIPO', margin + 115, yPos);
            doc.text('STATUS', margin + 155, yPos);
            yPos += 2;
            doc.setDrawColor(230, 230, 230);
            doc.line(margin, yPos, pageWidth - margin, yPos);
            yPos += 5;

            // Items
            list.forEach(p => {
                if (yPos > pageHeight - 15) {
                    doc.addPage();
                    yPos = margin;
                }

                const comp = (p.Complemento || p.complemento || 'S/C').toString();
                const modelo = (p['Modelo de Imóvel'] || p.modeloImovel || '-').toString();
                const tipo = (p['Tipo de Imóvel'] || p.tipoImovel || '-').toString();
                const rawStatus = (p['Status do Imóvel'] || p.Status || p.status || 'OCUPADO').toString();
                const statusLabel = rawStatus.toUpperCase();

                doc.setTextColor(0, 0, 0);
                doc.setFont('helvetica', 'normal');
                doc.setFontSize(7);
                doc.text(comp.substring(0, 30), margin + 3, yPos);
                doc.text(modelo.substring(0, 20), margin + 70, yPos);
                doc.text(tipo.substring(0, 18), margin + 115, yPos);

                // Status Color
                if (statusLabel.includes('VAGO') || statusLabel.includes('DESOCUPADO')) doc.setTextColor(...colors.vago);
                else if (statusLabel.includes('REFORMA') || statusLabel.includes('AGUARDANDO')) doc.setTextColor(...colors.reforma);
                else if (statusLabel.includes('OCUPADO')) doc.setTextColor(...colors.ocupado);
                else doc.setTextColor(100, 100, 100);

                doc.setFont('helvetica', 'bold');
                doc.text(statusLabel.substring(0, 15), margin + 155, yPos);

                yPos += 6;
            });

            yPos += 10;
        }

        // FOOTER
        const totalPages = doc.internal.getNumberOfPages();
        for (let i = 1; i <= totalPages; i++) {
            doc.setPage(i);
            doc.setFontSize(7);
            doc.setTextColor(150, 150, 150);
            doc.text(`Página ${i} de ${totalPages}`, pageWidth - margin, pageHeight - 10, { align: 'right' });
            doc.text('Checklist de Obras - Relatório Gerencial de Inventário', margin, pageHeight - 10);
        }

        return doc;
    }

    calculateStats(properties) {
        let vago = 0, reforma = 0, ocupado = 0;
        properties.forEach(p => {
            const s = (p['Status do Imóvel'] || p.Status || p.status || 'OCUPADO').toString().toUpperCase();
            if (s.includes('VAGO') || s.includes('DESOCUPADO')) vago++;
            else if (s.includes('REFORMA') || s.includes('AGUARDANDO')) reforma++;
            else ocupado++;
        });
        const total = properties.length;
        return {
            total, vago, reforma, ocupado,
            percentOcupado: total > 0 ? Math.round((ocupado / total) * 100) : 0
        };
    }

    groupProperties(properties) {
        const categories = {
            'Apartamentos': [],
            'Casas Amec': [],
            'Imperial': [],
            'Flat': []
        };

        properties.forEach(p => {
            const modelo = (p['Modelo de Imóvel'] || p.modeloImovel || '').toString().toUpperCase();
            const comp = (p.Complemento || p.complemento || '').toString().toUpperCase();
            const tipo = (p['Tipo de Imóvel'] || p.tipoImovel || '').toString().toUpperCase();

            if (modelo.includes('FLAT') || comp.includes('FLAT') || comp.includes('COBERTURA')) {
                categories['Flat'].push(p);
            } else if (modelo.includes('IMPERIAL') || comp.includes('IMPERIAL')) {
                categories['Imperial'].push(p);
            } else if (modelo.includes('APARTAMENTO') || comp.includes('APARTAMENTO') || comp.includes('APT') || tipo.includes('APARTAMENTO')) {
                categories['Apartamentos'].push(p);
            } else {
                // Everything else goes to Casas Amec
                categories['Casas Amec'].push(p);
            }
        });

        return categories;
    }

    async downloadReport(properties, filename) {
        properties._filename = filename || 'inventario_imoveis.pdf';
        const doc = await this.generateReport(properties);
        doc.save(properties._filename);
    }
}

const propertyPDFGenerator = new PropertyPDFGenerator();
