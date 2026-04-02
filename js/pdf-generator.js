// PDF Generator for Checklist
// Uses jsPDF library

class PDFGenerator {
    constructor() {
        this.jsPDF = window.jspdf?.jsPDF;
    }

    /**
     * Generates a PDF from the checklist data
     * @param {Object} data - The checklist form data
     * @param {Object} options - Generation options
     * @param {boolean} options.skipPhotos - If true, skips the photo report (PDF Leve)
     * @returns {Promise<Blob>} PDF blob
     */
    async generatePDF(data, options = {}) {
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
        const filename = options.filename || 'checklist.pdf';
        if (doc.setProperties) {
            doc.setProperties({
                title: filename.replace('.pdf', ''),
                subject: 'Checklist de Inspeção - Serra Sul',
                author: 'Serra Sul System',
                creator: 'jsPDF'
            });
        }

        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        const margin = 15;
        let yPos = margin;

        // Robust field extraction
        const getVal = (fields) => {
            const keys = Object.keys(data);
            const normalize = (s) => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, '');

            for (let f of fields) {
                if (data[f] !== undefined && data[f] !== null && String(data[f]).trim() !== '') return data[f];
                const target = normalize(f);
                for (let k of keys) {
                    if (normalize(k) === target && data[k] !== undefined && data[k] !== null && String(data[k]).trim() !== '') {
                        return data[k];
                    }
                }
            }
            return null;
        };

        // Standardize keys
        data.tipoRelatorioFotos = getVal(['tipoRelatorioFotos', 'Tipo Relatório Fotos', 'Tipo_Relatorio_Fotos', 'Relatorio_Fotos', 'Relatório de Fotos']);

        // Items loading
        let itemsData = data.items || data.Itens || data.itens || data.Itens_JSON || data.itens_json || data['Itens'] || {};
        if (typeof itemsData === 'string') {
            try { itemsData = JSON.parse(itemsData); } catch (e) { itemsData = {}; }
        }
        data.items = itemsData;

        // Photos loading - More robust fallback
        let photosData = data.photos;
        // If photos is empty object, try other fields
        if (!photosData || (typeof photosData === 'object' && Object.keys(photosData).length === 0)) {
            photosData = data.Fotos || data.fotos || data.Fotos_JSON || data['Fotos_JSON'] || {};
        }

        if (typeof photosData === 'string') {
            try { photosData = JSON.parse(photosData); } catch (e) { photosData = {}; }
        }
        data.photos = photosData;

        // Colors
        const primaryColor = [26, 90, 138];
        const headerBg = [230, 240, 250];
        const checkColor = [46, 204, 113];

        // ===== HEADER =====
        const logoSize = 20; // Square logo
        let logoEndX = margin;

        // Try to add logo - preserve natural aspect ratio
        try {
            const logoImg = document.getElementById('logo');
            if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
                // Use natural dimensions to preserve aspect ratio
                const naturalW = logoImg.naturalWidth;
                const naturalH = logoImg.naturalHeight;
                const scale = Math.min(logoSize / naturalW, logoSize / naturalH);
                const w = naturalW * scale;
                const h = naturalH * scale;

                const canvas = document.createElement('canvas');
                canvas.width = naturalW;
                canvas.height = naturalH;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(logoImg, 0, 0, naturalW, naturalH);
                const logoData = canvas.toDataURL('image/png');
                // Center the logo in the allocated space
                doc.addImage(logoData, 'PNG', margin, yPos, w, h);
                logoEndX = margin + w + 5;
            }
        } catch (e) {
            console.warn('Não foi possível adicionar logo:', e);
        }

        // Title - positioned to the right of logo
        const titleCenterX = logoEndX + (pageWidth - logoEndX - margin) / 2;
        doc.setFontSize(14);
        doc.setTextColor(...primaryColor);
        doc.setFont('helvetica', 'bold');
        doc.text('CHECK-LIST - INSPEÇÃO PARA REFORMA DE IMÓVEL', titleCenterX, yPos + 7, { align: 'center' });

        doc.setFontSize(11);
        doc.text(`Nº ${data.numeroChecklist || data['Nº Checklist'] || data.id || 'S/N'}`, titleCenterX, yPos + 13, { align: 'center' });

        doc.setFontSize(8);
        doc.text('Serra Sul - Contrato ACG', titleCenterX, yPos + 18, { align: 'center' });

        yPos += logoSize + 8;

        // ===== INFO SECTION =====
        doc.setFillColor(...headerBg);
        doc.roundedRect(margin, yPos, pageWidth - 2 * margin, 32, 3, 3, 'F');

        doc.setFontSize(9);
        doc.setTextColor(0, 0, 0);

        const col1 = margin + 5;
        const col2 = pageWidth / 2;

        const localizacao = getVal(['complemento', 'Complemento', 'local', 'Localizacao', 'Localização', 'Localizacao_Original']) || '-';
        const modelo = getVal(['modelo', 'Modelo', 'tipo_imovel', 'Modelo de Imóvel', 'Modelo_Imovel']) || '-';
        const dataReg = getVal(['dataRegistro', 'Data Registro', 'timestamp', 'Carimbo de data/hora']) || '-';
        const numCheck = getVal(['numeroChecklist', 'Nº Checklist', 'Nº do Checklist', 'id', 'ID', 'Id']) || '-';
        const escopo = getVal(['tipoEscopo', 'Tipo de Escopo', 'Escopo', 'Escopo_da_Obra', 'Tipo_Escopo', 'Escopo_Obra', 'Escopo da Obra']) || '-';

        doc.setFont('helvetica', 'bold');
        doc.text('Localização:', col1, yPos + 7);
        doc.setFont('helvetica', 'normal');
        doc.text(String(localizacao), col1 + 25, yPos + 7);

        doc.setFont('helvetica', 'bold');
        doc.text('Modelo de Imóvel:', col2, yPos + 7);
        doc.setFont('helvetica', 'normal');
        doc.text(String(modelo), col2 + 32, yPos + 7);

        doc.setFont('helvetica', 'bold');
        doc.text('Data Registro:', col1, yPos + 14);
        doc.setFont('helvetica', 'normal');
        doc.text(this.formatDateTime(dataReg) || '-', col1 + 25, yPos + 14);

        doc.setFont('helvetica', 'bold');
        doc.text('Nº do Checklist:', col2, yPos + 14);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(200, 0, 0); // Red for ID
        doc.text(String(numCheck), col2 + 32, yPos + 14);
        doc.setTextColor(0, 0, 0); // Reset

        doc.setFont('helvetica', 'bold');
        doc.text('Tipo de Escopo:', col1, yPos + 21);
        doc.setFont('helvetica', 'normal'); // Standard style
        doc.text(String(escopo), col1 + 30, yPos + 21);
        doc.setTextColor(0, 0, 0); // Build-in safety

        yPos += 35; // More space before checklist sections for premium look

        // ===== CHECKLIST SECTIONS =====
        const sections = Object.entries(CHECKLIST_DATA);

        // Helper function to render items
        const renderItems = (items, data, doc) => {
            const itemsPerRow = 2;
            const colWidth = (pageWidth - 2 * margin - 5) / itemsPerRow;

            for (let i = 0; i < items.length; i++) {
                const item = items[i];
                const val = data.items[item.id] || data.items[String(item.id)] || data.items[`check-${item.id}`] || {};
                const itemData = {
                    checked: val.checked === true || val.checked === 'true',
                    qty: val.qty || ''
                };

                const col = i % itemsPerRow;
                const xPos = margin + (col * colWidth) + 3;

                // Check if we need a new page
                if (col === 0 && yPos > pageHeight - 20) {
                    doc.addPage();
                    yPos = margin;
                }

                // Checkbox
                if (itemData.checked) {
                    doc.setFillColor(...checkColor);
                    doc.roundedRect(xPos, yPos - 3, 4, 4, 0.5, 0.5, 'F');
                } else {
                    doc.setDrawColor(150, 150, 150);
                    doc.roundedRect(xPos, yPos - 3, 4, 4, 0.5, 0.5, 'S');
                }

                // Item number and text
                doc.setTextColor(0, 0, 0);
                doc.setFontSize(7);
                doc.setFont('helvetica', 'bold');
                doc.text(`${item.id}.`, xPos + 6, yPos);

                doc.setFont('helvetica', 'normal');
                const maxTextWidth = colWidth - 20;
                const text = doc.splitTextToSize(item.text, maxTextWidth);
                doc.text(text[0], xPos + 12, yPos);

                // Quantity if applicable
                if (item.hasQty && itemData.qty) {
                    doc.setFont('helvetica', 'italic');
                    doc.text(`(${itemData.qty})`, xPos + colWidth - 15, yPos);
                }

                // Move to next row if we're at the end of column 2
                if (col === 1 || i === items.length - 1) {
                    yPos += 5;
                }
            }
        };

        for (const [sectionKey, section] of sections) {
            // Check if we need a new page
            if (yPos > pageHeight - 50) {
                doc.addPage();
                yPos = margin;
            }

            // Section header - premium design with shadow effect
            doc.setFillColor(20, 80, 120); // Slightly darker for shadow
            doc.roundedRect(margin + 0.5, yPos + 0.5, pageWidth - 2 * margin, 8, 2, 2, 'F');
            doc.setFillColor(...primaryColor);
            doc.roundedRect(margin, yPos, pageWidth - 2 * margin, 8, 2, 2, 'F');
            doc.setTextColor(255, 255, 255);
            doc.setFontSize(10);
            doc.setFont('helvetica', 'bold');
            // Section header - remove all emojis and symbols at start
            const sectionTitle = section.title
                .replace(/[\u{1F000}-\u{1FFFF}]|[\u{2000}-\u{2FFF}]|[\u{FE00}-\u{FEFF}]|[\u{E000}-\u{EFFF}]/gu, '')
                .replace(/^\s+/, '')
                .trim();
            doc.text(sectionTitle, margin + 5, yPos + 5.5);

            yPos += 12; // More space between header and items

            // Check if section has subsections (like Banheiros and Quartos)
            if (section.subsections) {
                for (const [subKey, subsection] of Object.entries(section.subsections)) {
                    // Check if we need a new page
                    if (yPos > pageHeight - 30) {
                        doc.addPage();
                        yPos = margin;
                    }

                    // Subsection header - smaller, lighter style
                    doc.setFillColor(200, 210, 220);
                    doc.roundedRect(margin, yPos, pageWidth - 2 * margin, 6, 1, 1, 'F');
                    doc.setTextColor(40, 60, 80);
                    doc.setFontSize(8);
                    doc.setFont('helvetica', 'bold');
                    doc.text(subsection.title, margin + 5, yPos + 4);

                    yPos += 10;

                    // Render subsection items
                    doc.setFontSize(8);
                    doc.setTextColor(0, 0, 0);
                    renderItems(subsection.items, data, doc);

                    yPos += 3;
                }
            } else {
                // Render section items normally
                doc.setFontSize(8);
                doc.setTextColor(0, 0, 0);
                renderItems(section.items, data, doc);
            }

            yPos += 3;
        }

        // ===== OBSERVATIONS =====
        if (yPos > pageHeight - 50) {
            doc.addPage();
            yPos = margin;
        }

        doc.setFillColor(...primaryColor);
        doc.roundedRect(margin, yPos, pageWidth - 2 * margin, 7, 2, 2, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.text('OBSERVAÇÕES / COMENTÁRIOS', margin + 5, yPos + 5);
        yPos += 10;

        doc.setTextColor(0, 0, 0);
        doc.setFontSize(9);
        doc.setFont('helvetica', 'normal');

        const obsText = data.observacoes || 'Nenhuma observação registrada.';
        const obsLines = doc.splitTextToSize(obsText, pageWidth - 2 * margin - 10);

        doc.setDrawColor(200, 200, 200);
        doc.roundedRect(margin, yPos, pageWidth - 2 * margin, Math.max(obsLines.length * 5 + 6, 20), 2, 2, 'S');
        doc.text(obsLines, margin + 5, yPos + 6);

        yPos += Math.max(obsLines.length * 5 + 10, 25);

        // ===== SIGNATURES =====
        if (yPos > pageHeight - 60) {
            doc.addPage();
            yPos = margin;
        }

        doc.setFillColor(...primaryColor);
        doc.roundedRect(margin, yPos, pageWidth - 2 * margin, 7, 2, 2, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.text('ASSINATURAS DOS ENVOLVIDOS', margin + 5, yPos + 5);
        yPos += 12;

        const sigWidth = 80;
        const sigHeight = 35;
        const sigX = (pageWidth / 2) - (sigWidth / 2);

        this.drawSignatureBox(doc, data, sigX, yPos, sigWidth, sigHeight);
        yPos += sigHeight + 10;

        // ===== PHOTO REPORT (MULTI-SECTOR) =====
        if (!options.skipPhotos && data.photos && Object.keys(data.photos).length > 0) {
            yPos = await this.drawPhotoReport(doc, data, margin, pageWidth, pageHeight, primaryColor);
        }

        // ===== FOOTER =====
        yPos = pageHeight - 15;
        doc.setDrawColor(200, 200, 200);
        doc.line(margin, yPos, pageWidth - margin, yPos);

        doc.setFontSize(7);
        doc.text('Serra Sul - Segurança, Produtividade e Bem Estar', pageWidth / 2, yPos + 5, { align: 'center' });
        doc.text(`Gerado em: ${this.formatDateTime(new Date().toISOString())}`, pageWidth / 2, yPos + 9, { align: 'center' });

        return doc;
    }

    async drawPhotoReport(doc, data, margin, pageWidth, pageHeight, primaryColor) {
        doc.addPage();
        let yPos = margin;
        const tipoRelat = data.tipoRelatorioFotos || 'AMBOS';

        doc.setFillColor(...primaryColor);
        doc.roundedRect(margin, yPos, pageWidth - 2 * margin, 8, 2, 2, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(11);
        doc.setFont('helvetica', 'bold');

        let reportTitle = 'RELATÓRIO FOTOGRÁFICO - ';
        if (tipoRelat === 'ANTES') reportTitle += 'ANTES DA REFORMA';
        else if (tipoRelat === 'DEPOIS') reportTitle += 'DEPOIS DA REFORMA';
        else reportTitle += 'ANTES E DEPOIS';

        doc.text(reportTitle, pageWidth / 2, yPos + 5.5, { align: 'center' });
        yPos += 15;

        const photoWidth = tipoRelat === 'AMBOS' ? (pageWidth - 2 * margin - 10) / 2 : (pageWidth - 2 * margin) / 1.5;
        const photoHeight = tipoRelat === 'AMBOS' ? 55 : 80;
        const centerX = (pageWidth / 2) - (photoWidth / 2);

        const addPhotoToPDF = (photoData, x, y, w, h, label, photoKey) => {
            if (!photoData) return false;
            try {
                let format = 'JPEG';
                if (photoData.includes('image/png')) format = 'PNG';
                else if (photoData.includes('image/webp')) format = 'WEBP';
                doc.addImage(photoData, format, x, y, w, h);
                return true;
            } catch (e) {
                console.error(`❌ Error adding ${label} photo for ${photoKey}:`, e);
                return false;
            }
        };

        const processPhotoSection = (photoKey, title) => {
            const tryKeys = [
                photoKey,
                photoKey.replace(/_/g, '-'),
                photoKey.replace('_', '-'),
                photoKey.replace(/-/g, '_')
            ];

            let photos = null;
            for (const k of tryKeys) {
                if (data.photos && data.photos[k]) {
                    photos = data.photos[k];
                    break;
                }
            }

            if (!photos) return;

            const hasBefore = photos.before && (tipoRelat === 'AMBOS' || tipoRelat === 'ANTES');
            const hasAfter = photos.after && (tipoRelat === 'AMBOS' || tipoRelat === 'DEPOIS');
            if (!hasBefore && !hasAfter) return;

            if (yPos > pageHeight - (photoHeight + 20)) {
                doc.addPage();
                yPos = margin;
            }

            doc.setFillColor(240, 240, 240);
            doc.rect(margin, yPos, pageWidth - 2 * margin, 6, 'F');
            doc.setTextColor(...primaryColor);
            doc.setFontSize(9);
            doc.text(title.replace(/[\u{1F000}-\u{1FFFF}]/gu, '').trim(), margin + 2, yPos + 4.5);
            yPos += 10;

            if (tipoRelat === 'AMBOS') {
                if (photos.before) addPhotoToPDF(photos.before, margin, yPos, photoWidth, photoHeight, 'ANTES', photoKey);
                const x2 = margin + photoWidth + 10;
                if (photos.after) addPhotoToPDF(photos.after, x2, yPos, photoWidth, photoHeight, 'DEPOIS', photoKey);
            } else {
                const pData = tipoRelat === 'ANTES' ? photos.before : photos.after;
                const label = tipoRelat === 'ANTES' ? 'ANTES' : 'DEPOIS';
                addPhotoToPDF(pData, centerX, yPos, photoWidth, photoHeight, label, photoKey);
            }
            yPos += photoHeight + 10;
        };

        for (const [key, section] of Object.entries(CHECKLIST_DATA)) {
            if (section.subsections) {
                for (const subKey of Object.keys(section.subsections)) {
                    processPhotoSection(`${key}_${subKey}`, `${section.title} - ${section.subsections[subKey].title}`);
                }
            } else {
                processPhotoSection(key, section.title);
            }
        }

        if (yPos > pageHeight - 60) {
            doc.addPage();
            yPos = margin;
        }

        const sigW = 80;
        const sigH = 35;
        const sX = (pageWidth / 2) - (sigW / 2);
        this.drawSignatureBox(doc, data, sX, yPos + 10, sigW, sigH);
        return yPos + sigH + 10;
    }

    drawSignatureBox(doc, data, x, y, width, height) {
        doc.setDrawColor(150, 150, 150);
        doc.roundedRect(x, y, width, height, 2, 2, 'S');

        const centerX = x + (width / 2);
        const sigData = data.assinaturaInspetor || data.assinaturaResponsavel || data.assinatura;

        if (sigData) {
            try {
                // Determine image width (smaller than box) to center it
                const imgW = width * 0.8;
                const imgH = height * 0.5;
                const imgX = centerX - (imgW / 2);
                doc.addImage(sigData, 'PNG', imgX, y + 5, imgW, imgH);
            } catch (e) {
                console.warn('Erro ao adicionar assinatura ao PDF:', e);
            }
        }

        doc.setTextColor(0, 0, 0);
        doc.setFontSize(8);
        doc.text(data.nomeInspetor || '___________________________', centerX, y + height - 10, { align: 'center' });
        doc.setFontSize(7);
        doc.text('Assinatura de Fiscal/Vale', centerX, y + height - 5, { align: 'center' });
    }

    /**
     * Generates and downloads the PDF
     * @param {Object} data - Checklist data
     * @param {string} filename - Output filename
     * @param {Object} options - Generation options
     */
    async downloadPDF(data, filename, options) {
        if (!options) options = {};
        if (!options.filename) options.filename = filename || 'checklist.pdf';
        
        var doc = await this.generatePDF(data, options);
        console.log('PDFGenerator: Iniciando download:', options.filename);
        doc.save(options.filename);
    }

    /**
     * Generates and opens PDF in new tab
     * @param {Object} data - Checklist data
     * @param {Object} options - Generation options
     */
    async openPDF(data, options = {}) {
        if (!options.filename) options.filename = 'checklist_view.pdf';
        const doc = await this.generatePDF(data, options);
        const blob = doc.output('blob', { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        
        // Abrir em nova aba com o título configurado nos metadados
        const newWindow = window.open(url, '_blank');
        if (newWindow) {
            newWindow.document.title = options.filename;
        }
    }

    /**
     * Returns PDF as blob for saving
     * @param {Object} data - Checklist data
     * @param {Object} options - Generation options
     * @returns {Promise<Blob>}
     */
    async getPDFBlob(data, options = {}) {
        const doc = await this.generatePDF(data, options);
        return doc.output('blob');
    }

    /**
     * Formats date string
     * @param {string} dateStr - ISO date string
     * @returns {string} Formatted date
     */
    formatDate(dateStr) {
        if (!dateStr) return '';
        const date = new Date(dateStr + 'T12:00:00');
        return date.toLocaleDateString('pt-BR');
    }

    /**
     * Formats datetime string
     * @param {string} dateStr - ISO datetime string
     * @returns {string} Formatted datetime
     */
    formatDateTime(dateStr) {
        if (!dateStr) return '';
        const date = new Date(dateStr);
        return date.toLocaleString('pt-BR');
    }
}

// Create global instance
const pdfGenerator = new PDFGenerator();
