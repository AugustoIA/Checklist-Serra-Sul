/**
 * Finalização (Work Completion) PDF Generator
 * Replicates the Vale premium layout for project closure.
 */

class FinalizacaoPDFGenerator {
    constructor() {
        this.jsPDF = window.jspdf?.jsPDF;
    }

    async generatePDF(data) {
        if (!this.jsPDF) {
            throw new Error('jsPDF não carregado');
        }

        const doc = new this.jsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: 'a4',
            compress: true,
            putOnlyUsedFonts: true
        });

        // Set Metadata if possible
        const filename = data.filename || 'finalizacao.pdf';
        if (doc.setProperties) {
            doc.setProperties({
                title: filename.replace('.pdf', ''),
                subject: 'Finalização de Obra - Serra Sul',
                author: 'Serra Sul System',
                creator: 'jsPDF'
            });
        }

        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        const margin = 12;
        let yPos = margin;

        const primaryColor = [0, 108, 224]; // Azure
        const secondaryColor = [246, 166, 28]; // Vale Amber
        const darkGray = [60, 60, 60];

        // ===== HEADER =====
        doc.setFontSize(14);
        doc.setTextColor(...primaryColor);
        doc.setFont('helvetica', 'bold');
        doc.text('Formulário de Finalização de Obras', margin, yPos + 5);

        // Vale Logo right aligned - fix projection ratio
        try {
            const logoImg = document.getElementById('valeLogo');
            if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
                const naturalW = logoImg.naturalWidth;
                const naturalH = logoImg.naturalHeight;
                const logoSizeW = 32; // Standard width for Vale
                const h = (naturalH * logoSizeW) / naturalW;

                const canvas = document.createElement('canvas');
                canvas.width = naturalW;
                canvas.height = naturalH;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(logoImg, 0, 0);
                const logoData = canvas.toDataURL('image/png');
                doc.addImage(logoData, 'PNG', pageWidth - margin - logoSizeW, yPos - 5, logoSizeW, h);
            } else {
                console.warn('Vale Logo image not ready or not found');
            }
        } catch (e) {
            console.warn('Erro ao carregar logo no PDF:', e);
        }

        yPos += 20;
        doc.setDrawColor(200, 200, 200);
        doc.line(margin, yPos, pageWidth - margin, yPos);
        yPos += 5;

        // Header Table Details
        doc.setFontSize(7);
        doc.setTextColor(...darkGray);
        doc.setFont('helvetica', 'normal');

        doc.setFont('helvetica', 'bold'); doc.text('Diretoria Emitente:', margin, yPos);
        doc.setFont('helvetica', 'normal'); doc.text('Diretoria de Serviços Operacionais Norte', margin + 25, yPos);
        yPos += 4;

        doc.setFont('helvetica', 'bold'); doc.text('Responsável Técnico:', margin, yPos);
        doc.setFont('helvetica', 'normal'); doc.text('Lucas de Paiva Romeiro / Matrícula: 01526542 // Área: Infraestrutura Corporativa', margin + 27, yPos);
        yPos += 4;

        doc.setFont('helvetica', 'bold'); doc.text('Público Alvo:', margin, yPos);
        doc.setFont('helvetica', 'normal'); doc.text('Coordenação de Arquitetura', margin + 18, yPos);

        const treinamentoX = margin; // Move to its own line or adjust spacing
        yPos += 4;
        doc.setFont('helvetica', 'bold'); doc.text('Necessidade de Treinamento:', treinamentoX, yPos);
        doc.setFont('helvetica', 'normal'); doc.text('( ) SIM ( X ) NÃO', treinamentoX + 38, yPos);
        yPos += 8;

        // 1- Objetivo
        this.drawSectionHeader(doc, '1- Objetivo', margin, yPos, pageWidth - 2 * margin);
        yPos += 8;
        doc.setFontSize(8);
        doc.text('Formalização da conclusão das obras junto ao cliente.', margin + 2, yPos);
        yPos += 6;

        // 2- Identificação da obra
        this.drawSectionHeader(doc, '2- Identificação da obra', margin, yPos, pageWidth - 2 * margin);
        yPos += 8;

        const tableY = yPos;
        const colW = (pageWidth - 2 * margin) / 3;

        // Grid Table for ID
        doc.setDrawColor(100, 100, 100);
        doc.setLineWidth(0.1);

        // Row 1
        this.drawTableCell(doc, 'Site:', data.site, margin, yPos, colW, 10);
        this.drawTableCell(doc, 'Localidade:', data.localidade, margin + colW, yPos, colW, 10);
        this.drawTableCell(doc, 'Nome da obra:', data.nomeObra, margin + 2 * colW, yPos, colW, 10);
        yPos += 10;

        // Row 2
        this.drawTableCell(doc, 'Cliente:', data.cliente, margin, yPos, colW + 10, 10);
        this.drawTableCell(doc, 'Empresa:', data.empresa, margin + colW + 10, yPos, colW - 10, 10);

        const dateW = colW / 2;
        this.drawTableCell(doc, 'Data de início:', this.formatDate(data.dataInicio), margin + 2 * colW, yPos, dateW, 10);
        this.drawTableCell(doc, 'Data de término:', this.formatDate(data.dataTermino), margin + 2 * colW + dateW, yPos, dateW, 10);
        yPos += 16;

        // Escopo
        doc.setFontSize(8);
        doc.setFont('helvetica', 'bold');
        doc.text('Escopo da obra:', margin, yPos);
        yPos += 3;

        doc.setFont('helvetica', 'normal');
        const splitEscopo = doc.splitTextToSize(data.escopo || 'Nenhum escopo informado.', pageWidth - 2 * margin);
        doc.text(splitEscopo, margin, yPos);
        yPos += (splitEscopo.length * 4) + 6;

        // 3- Informações gerais
        this.drawSectionHeader(doc, '3- Informações gerais', margin, yPos, pageWidth - 2 * margin);
        yPos += 8;

        const checkX = margin + 5;
        const labelX = checkX + 15;
        const boxX = margin + 110;

        const checkItems = [
            { label: 'Obra teve adequação à acessibilidade?', val: data.acessibilidade },
            { label: 'Obra feita de acordo com o Guia de Arquitetura?', val: data.guiaArquitetura },
            { label: 'Houve algum incidente/acidente registrado durante a obra?', val: !data.semIncidentes }
        ];

        checkItems.forEach(item => {
            doc.setFont('helvetica', 'normal');
            doc.text(item.label, margin + 2, yPos + 3);

            // Sim/Não Boxes
            doc.text('Sim', boxX - 10, yPos + 3);
            doc.rect(boxX, yPos, 8, 5);
            if (item.val) doc.text('X', boxX + 2, yPos + 4);

            doc.text('Não', boxX + 15, yPos + 3);
            doc.rect(boxX + 25, yPos, 8, 5);
            if (!item.val) doc.text('X', boxX + 27, yPos + 4);

            yPos += 6;
        });

        yPos += 4;

        // 4- Observações
        this.drawSectionHeader(doc, '4- Observações', margin, yPos, pageWidth - 2 * margin);
        yPos += 8;
        const splitObs = doc.splitTextToSize(data.observacoes || 'Nenhuma observação adicional.', pageWidth - 2 * margin);
        doc.text(splitObs, margin + 2, yPos);
        yPos += (splitObs.length * 4) + 10;

        // 5- Fotos
        if (yPos > 230) { doc.addPage(); yPos = margin; }
        this.drawSectionHeader(doc, '5- Fotos', margin, yPos, pageWidth - 2 * margin);
        yPos += 10;

        let photosArray = data.photos;
        if (typeof photosArray === 'string') {
            try {
                photosArray = JSON.parse(photosArray);
            } catch (e) {
                console.error('Erro ao parsear fotos:', e);
                photosArray = [];
            }
        }

        if (photosArray && photosArray.length > 0) {
            const photoWidth = (pageWidth - 2 * margin - 10) / 2;
            const photoHeight = 55;
            let currentX = margin;

            for (let i = 0; i < photosArray.length; i++) {
                if (yPos + photoHeight + 15 > pageHeight) {
                    doc.addPage();
                    yPos = margin;
                }

                const photo = photosArray[i];
                try {
                    if (photo && photo.data) {
                        doc.addImage(photo.data, 'JPEG', currentX, yPos, photoWidth, photoHeight);
                        doc.setDrawColor(200, 200, 200);
                        doc.rect(currentX, yPos, photoWidth, photoHeight + 8);

                        doc.setFontSize(7);
                        doc.setFont('helvetica', 'italic');
                        doc.text(photo.local || 'Local não informado', currentX + 2, yPos + photoHeight + 5);
                    }
                } catch (e) {
                    console.error('Erro ao adicionar foto no PDF:', e);
                }

                if (i % 2 === 0) {
                    currentX = margin + photoWidth + 10;
                } else {
                    currentX = margin;
                    yPos += photoHeight + 15;
                }
            }
            if (photosArray.length % 2 !== 0) yPos += photoHeight + 15;
        } else {
            doc.text('Nenhuma foto anexada.', margin + 2, yPos);
            yPos += 10;
        }

        // 6- Assinaturas
        if (yPos > 240) { doc.addPage(); yPos = margin; }
        yPos += 10;

        const sigWidth = (pageWidth - 2 * margin - 15) / 2;
        const sigHeight = 25;

        // Contratada
        this.drawSignatureBox(doc, 'Contratada', data.nomeContratada, data.assinaturaContratada, margin, yPos, sigWidth, sigHeight);

        // Fiscal
        this.drawSignatureBox(doc, 'Fiscal - Vale/Gerenciadora', data.nomeFiscal, data.assinaturaFiscal, margin + sigWidth + 15, yPos, sigWidth, sigHeight);

        return doc;
    }

    drawSectionHeader(doc, title, x, y, width) {
        doc.setFillColor(240, 240, 240);
        doc.rect(x, y, width, 5, 'F');
        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(30, 30, 30);
        doc.text(title, x + 2, y + 4);
        doc.setDrawColor(150, 150, 150);
        doc.line(x, y, x + width, y);
        doc.line(x, y + 5, x + width, y + 5);
    }

    drawTableCell(doc, label, value, x, y, width, height) {
        doc.rect(x, y, width, height);
        doc.setFontSize(7);
        doc.setFont('helvetica', 'bold');
        doc.text(label, x + 2, y + 4);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.text(String(value || '-'), x + 2, y + 8);
    }

    drawSignatureBox(doc, label, name, sigData, x, y, width, height) {
        doc.setDrawColor(100, 100, 100);
        doc.line(x + 5, y + height - 8, x + width - 5, y + height - 8);

        if (sigData) {
            try {
                const imgW = width * 0.6;
                const imgH = height * 0.5;
                doc.addImage(sigData, 'PNG', x + (width - imgW) / 2, y, imgW, imgH);
            } catch (e) {
                console.error('Erro ao adicionar assinatura:', e);
            }
        }

        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.text(name || '___________________________', x + width / 2, y + height - 4, { align: 'center' });
        doc.setFontSize(7);
        doc.setFont('helvetica', 'bold');
        doc.text(label, x + width / 2, y + height, { align: 'center' });
    }

    formatDate(dateStr) {
        if (!dateStr) return '-';
        const d = new Date(dateStr);
        if (isNaN(d.getTime())) return dateStr;
        return d.toLocaleDateString('pt-BR');
    }
}

const finalizacaoPDF = new FinalizacaoPDFGenerator();
