// OS (Ordem de Serviço) PDF Generator

class OSPDFGenerator {
    constructor() {
        this.jsPDF = window.jspdf?.jsPDF;
    }

    async generatePDF(data) {
        if (!this.jsPDF) {
            throw new Error('jsPDF não carregado');
        }

        const doc = new this.jsPDF({
            unit: 'mm',
            format: 'a4',
            putOnlyUsedFonts: true
        });

        // Set Metadata if possible
        const filename = data.filename || `OS_${data.numeroOS || 'S-N'}.pdf`;
        if (doc.setProperties) {
            doc.setProperties({
                title: filename.replace('.pdf', ''),
                subject: 'Ordem de Serviço - Serra Sul',
                author: 'Serra Sul System',
                creator: 'jsPDF'
            });
        }

        // HELPER: Resolve Model Display
        const getModelDisplay = (data) => {
            if (data.modeloOS) return data.modeloOS; // Legacy fallback

            // Try to get from unit details
            let details = data.unidadeDetails;
            if (typeof details === 'string') {
                try { details = JSON.parse(details); } catch (e) { details = []; }
            }

            if (Array.isArray(details) && details.length > 0) {
                const uniqueModels = [...new Set(details.map(d => d.modelo).filter(m => m))];
                if (uniqueModels.length === 1) return uniqueModels[0];
                if (uniqueModels.length > 1) return 'Múltiplos / Vários';
            }

            return 'N/I';
        };

        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        const margin = 15;
        let yPos = margin;

        // Colors
        const primaryColor = [26, 90, 138];
        const headerBg = [230, 240, 250];
        const successColor = [46, 204, 113];
        const warningColor = [241, 196, 15];

        // Robust parsing for remote data strings
        const parseSafely = (val, defaultValue = []) => {
            if (!val) return defaultValue;
            if (typeof val === 'string' && (val.trim().startsWith('[') || val.trim().startsWith('{'))) {
                try { return JSON.parse(val); } catch (e) { return defaultValue; }
            }
            return val;
        };

        const getVal = (fields) => {
            const keys = Object.keys(data);
            const normalize = (s) => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, '');

            for (let f of fields) {
                // 1. Exact match
                if (data[f] !== undefined && data[f] !== null && String(data[f]).trim() !== '') return data[f];

                // 2. Normalized match (Accents, Spaces, Underscores, Parentheses)
                const target = normalize(f);
                for (let k of keys) {
                    if (normalize(k) === target && data[k] !== undefined && data[k] !== null && String(data[k]).trim() !== '') {
                        return data[k];
                    }
                }
            }
            return '-';
        };

        data.checklistVinculado = parseSafely(data.checklistVinculado || data['Checklist Vinculado'] || data.checklist);
        data.itensServico = parseSafely(data.itensServico || data['Itens de Serviço'] || data.itens || data['Itens_Serviço'] || data['itens_servico']);
        data.unidadeDetails = parseSafely(data.unidadeDetails || data['Detalhes Unidade'] || data['Modelo']);
        data.episNecessarios = parseSafely(data.episNecessarios || data['EPIs'] || data['EPIs Necessários']);

        const valAbertura = getVal(['dataAbertura', 'Data Abertura', 'Data de Abertura', 'data_abertura', 'Data', 'data', 'timestamp']);
        const valPrazo = getVal(['prazoEstimado', 'Prazo', 'Prazo Estimado', 'Prazo_Estimado', 'prazo', 'deadline', 'Prazo_de_Entrega', 'Prazo de Entrega', 'Prazo_de_Execucao']);
        const rawValor = getVal(['valorOS', 'Valor', 'Valor OS', 'valor', 'Valor_OS', 'Valor (R$)']);
        const valValor = rawValor !== '-' ? (String(rawValor).includes('R$') ? rawValor : `R$ ${rawValor}`) : '-';
        const valConclusao = getVal(['dataConclusao', 'Conclusão', 'Data Conclusão', 'Data_Conclusao', 'Data de Conclusão', 'Data Conclusão']);
        const valComplemento = getVal(['complemento', 'Complemento', 'local', 'Endereço', 'Endereço Completo', 'Localização', 'Localizacao']);
        const valChecklist = getVal(['checklistDisplay', 'checklistVinculado', 'Checklist Vinculado', 'Checklist', 'checklist', 'id_checklist']);
        const valEmpresa = getVal(['empresaExecutora', 'Empresa Executora', 'Executante', 'empresa', 'Empresa_Executora', 'Empresa']);
        const numOS = getVal(['numeroOS', 'N\xBA OS', 'osNumber', 'id', 'ID', 'Id_OS']);

        console.log('--- DEBUG PDF GERATOR ---');
        console.log('valAbertura BRUTO:', valAbertura);
        console.log('Todas as chaves do data:', Object.keys(data));
        console.log('Data completa enviada para PDF:', data);
        
        // ===== HEADER =====
        const logoSize = 20;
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
                doc.addImage(logoData, 'PNG', margin, yPos, w, h);
            }
        } catch (e) {
            console.warn('Erro ao adicionar logo:', e);
        }

        // Title
        doc.setFontSize(16);
        doc.setTextColor(...primaryColor);
        doc.setFont('helvetica', 'bold');
        doc.text('ORDEM DE SERVIÇO', pageWidth / 2, yPos + 6, { align: 'center' });

        doc.setFontSize(14);
        doc.text(`N\xBA ${numOS}`, pageWidth / 2, yPos + 13, { align: 'center' });

        // Empresa Executora em Destaque
        doc.setFontSize(10);
        doc.setTextColor(100, 100, 100);
        doc.text(`Executado por: ${valEmpresa === '-' ? 'Empresa n\xE3o informada' : valEmpresa}`, pageWidth / 2, yPos + 20, { align: 'center' });

        doc.setFontSize(8);
        doc.setTextColor(...primaryColor);
        doc.text('Serra Sul - Contrato ACG', pageWidth / 2, yPos + 26, { align: 'center' });

        yPos += 35;

        // ===== DADOS DA OS =====
        doc.setFillColor(...primaryColor);
        doc.roundedRect(margin, yPos, pageWidth - 2 * margin, 7, 2, 2, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.text('DADOS DA ORDEM DE SERVIÇO', margin + 5, yPos + 5);
        yPos += 10;

        const locText = Array.isArray(valComplemento) ? valComplemento.join(', ') : String(valComplemento);
        const locLines = doc.splitTextToSize(locText, pageWidth - 2 * margin - 25);
        const clText = Array.isArray(valChecklist) ? valChecklist.join(', ') : String(valChecklist);
        const clLines = doc.splitTextToSize(clText, pageWidth - 2 * margin - 25);

        const totalHeight = Math.max(28, 12 + (locLines.length * 5) + (clLines.length * 5));

        doc.setFillColor(...headerBg);
        doc.roundedRect(margin, yPos, pageWidth - 2 * margin, totalHeight, 2, 2, 'F');

        doc.setTextColor(0, 0, 0);
        doc.setFontSize(9);
        const col1 = margin + 5;
        const col2 = pageWidth / 2;

        // ===== LOCALIZAÇÃO E CHECKLISTS (LÓGICA MULTI-LOCAIS) =====
        const vinculados = this.resolveChecklistData(data.checklistVinculado, data.unidadeDetails);
        const isMulti = vinculados.length > 1;

        if (isMulti) {
            // --- MODO MULTI-LOCAIS: TABELA DETALHADA ---
            // LINHA 1: Data Abertura
            doc.setFont('helvetica', 'bold');
            doc.text('Data Abertura:', col1, yPos + 6);
            doc.setFont('helvetica', 'normal');
            doc.text(this.formatPremiumDate(valAbertura), col1 + 28, yPos + 6);
            
            yPos += 7;

            // LINHA 2: Valor
            doc.setFont('helvetica', 'bold');
            doc.text('Valor:', col1, yPos + 6);
            doc.setFont('helvetica', 'normal');
            doc.text(valValor, col1 + 12, yPos + 6);

            yPos += 7;

            // LINHA 3: Prazo
            doc.setFont('helvetica', 'bold');
            doc.text('Prazo:', col1, yPos + 6);
            doc.setFont('helvetica', 'normal');
            doc.text(this.formatPremiumDate(valPrazo), col1 + 12, yPos + 6);

            yPos += 7;

            // LINHA 4: Conclusão
            doc.setFont('helvetica', 'bold');
            doc.text('Conclusão:', col1, yPos + 6);
            doc.setFont('helvetica', 'normal');
            doc.text(this.formatPremiumDate(valConclusao), col1 + 22, yPos + 6);

            // Tabela de Imóveis
            yPos += 15;
            doc.setFontSize(9);
            doc.setTextColor(...primaryColor);
            doc.setFont('helvetica', 'bold');
            doc.text('IMÓVEIS / CHECKLISTS VINCULADOS:', margin, yPos);
            yPos += 5;

            // Cabeçalho da Tabela
            const tblY = yPos;
            doc.setFillColor(240, 240, 240);
            doc.rect(margin, tblY, pageWidth - 2 * margin, 8, 'F');
            doc.setTextColor(0, 0, 0);
            doc.setFontSize(8);

            const colID = margin + 2;
            const colEnd = margin + 28;
            const colMod = margin + 115;
            const colEsc = margin + 155;

            doc.text('Nº CHECKLIST', colID, tblY + 5);
            doc.text('ENDEREÇO / LOCALIZAÇÃO', colEnd, tblY + 5);
            doc.text('MODELO', colMod, tblY + 5);
            doc.text('ESCOPO', colEsc, tblY + 5);

            const displayModel = getModelDisplay(data);

            yPos += 8;

            // Linhas da Tabela
            doc.setFont('helvetica', 'normal');
            vinculados.forEach((item, index) => {
                const rowH = 7;
                if (index % 2 === 0) {
                    doc.setFillColor(252, 252, 252);
                    doc.rect(margin, yPos, pageWidth - 2 * margin, rowH, 'F');
                }

                doc.text(String(item.id), colID, yPos + 5);

                // Truncate address if too long
                const safeAddress = item.local.length > 50 ? item.local.substring(0, 47) + '...' : item.local;
                doc.text(safeAddress, colEnd, yPos + 5);

                doc.text(item.modelo || '-', colMod, yPos + 5);
                doc.text(item.escopo || '-', colEsc, yPos + 5);

                yPos += rowH;
            });

            yPos += 5; // Margem inferior

        } else {
            // --- MODO SIMPLE (COMPATIBILIDADE) ---
            doc.setFont('helvetica', 'bold');
            doc.text('Data Abertura:', col1, yPos + 6);
            doc.setFont('helvetica', 'normal');
            doc.text(this.formatPremiumDate(valAbertura), col1 + 28, yPos + 6);

            doc.setFont('helvetica', 'bold');
            doc.text('Prazo:', col2, yPos + 6);
            doc.setFont('helvetica', 'normal');
            doc.text(this.formatPremiumDate(valPrazo), col2 + 15, yPos + 6);

            doc.setFont('helvetica', 'bold');
            doc.text('Valor:', col1, yPos + 13);
            doc.setFont('helvetica', 'normal');
            doc.text(String(valValor), col1 + 12, yPos + 13);

            doc.setFont('helvetica', 'bold');
            doc.text('Conclusão:', col2, yPos + 13);
            doc.setFont('helvetica', 'normal');
            doc.text(this.formatPremiumDate(valConclusao), col2 + 20, yPos + 13);

            doc.setFont('helvetica', 'bold');
            doc.text('Localização:', col1, yPos + 20);
            doc.setFont('helvetica', 'normal');
            doc.text(locLines, col1 + 20, yPos + 20);

            const nextRowY = yPos + 20 + (locLines.length * 5);
            doc.setFont('helvetica', 'bold');
            doc.text('Checklist:', col1, nextRowY);
            doc.setFont('helvetica', 'normal');

            // USE RESOLVED DISPLAY ID
            const displayId = (vinculados && vinculados[0]) ? vinculados[0].id : clLines;
            doc.text(String(displayId), col1 + 20, nextRowY);

            yPos += totalHeight + 7;
        }

        // ===== SEGURANÇA DO TRABALHO =====
        doc.setFillColor(...primaryColor);
        doc.roundedRect(margin, yPos, pageWidth - 2 * margin, 7, 2, 2, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.text('SEGURANÇA DO TRABALHO', margin + 5, yPos + 5);
        yPos += 10;

        doc.setTextColor(0, 0, 0);
        doc.setFontSize(8);

        // EPIs
        doc.setFont('helvetica', 'bold');
        doc.text('EPIs Necessários:', margin, yPos + 4);
        doc.setFont('helvetica', 'normal');

        const episSelected = getVal(['episNecessarios', 'EPIs', 'EPIs Necessários', 'epis_necessarios']);
        const trabalhoAlturaVal = getVal(['trabalhoAltura', 'Trabalho em Altura', 'trabalho_altura']);
        const observacoesSegurancaVal = getVal(['observacoesSeguranca', 'Observações Segurança', 'obs_seguranca', 'observacoes_seguranca']);

        const episText = Array.isArray(episSelected)
            ? (episSelected.length > 0
                ? episSelected.map(epi => {
                    const found = EPI_OPTIONS.find(e => e.id === epi);
                    return found ? found.text : epi;
                }).join(', ')
                : 'Nenhum especificado')
            : (String(episSelected) !== '-' ? String(episSelected) : 'Nenhum especificado');

        const episLines = doc.splitTextToSize(episText, pageWidth - 2 * margin - 40);
        doc.text(episLines, margin + 35, yPos + 4);
        yPos += (episLines.length * 4) + 4;

        // Trabalho em Altura
        doc.setFont('helvetica', 'bold');
        doc.text('Trabalho em Altura:', margin, yPos + 4);
        doc.setFont('helvetica', 'normal');
        const alturaText = ALTURA_OPTIONS.find(a => a.id === trabalhoAlturaVal)?.text || 'Não especificado';
        doc.text(alturaText, margin + 40, yPos + 4);
        yPos += 8;

        if (observacoesSegurancaVal && observacoesSegurancaVal !== '-') {
            doc.setFont('helvetica', 'italic');
            const obsSegLines = doc.splitTextToSize('Obs: ' + observacoesSegurancaVal, pageWidth - 2 * margin);
            doc.text(obsSegLines, margin, yPos + 4);
            yPos += (obsSegLines.length * 4) + 4;
        }

        yPos += 3;

        // ===== ESCOPO DOS SERVIÇOS =====
        // ===== ESCOPO DOS SERVIÇOS =====
        // Check if we need a new page for the HEADER
        if (yPos > pageHeight - 40) {
            doc.addPage();
            yPos = margin;
        }

        // Header
        doc.setFillColor(...primaryColor);
        doc.roundedRect(margin, yPos, pageWidth - 2 * margin, 7, 2, 2, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.text('ESCOPO DOS SERVIÇOS', margin + 5, yPos + 5);
        yPos += 10;

        doc.setTextColor(0, 0, 0);
        doc.setFontSize(9);
        doc.setFont('helvetica', 'normal');

        const escopoText = getVal(['descricao', 'descricaoEscopo', 'Escopo', 'Escopo dos Serviços', 'Descrição do Escopo', 'descricao_escopo', 'escopo_servico', 'Descricao']) || 'Não especificado';
        // Split text into lines that fit width
        const escopoLines = doc.splitTextToSize(escopoText, pageWidth - 2 * margin - 10);

        // Calculate dynamic height needed
        const lineHeight = 5;
        const padding = 5;

        // Render lines with pagination
        let currentLine = 0;

        while (currentLine < escopoLines.length) {
            const availableHeight = pageHeight - yPos - margin;
            // Ensure at least enough space for a few lines, otherwise break page
            if (availableHeight < 30) {
                doc.addPage();
                yPos = margin;
                // Don't continue, simpler to just let loop run again with full page
                continue;
            }

            const linesThatFit = Math.floor((availableHeight - padding) / lineHeight);

            const linesToPrint = escopoLines.slice(currentLine, currentLine + linesThatFit);

            // If strictly 0 lines fit (should be caught by availableHeight check, but safety)
            if (linesToPrint.length === 0) {
                doc.addPage();
                yPos = margin;
                continue;
            }

            const blockHeight = (linesToPrint.length * lineHeight) + padding;

            // Draw background/border for this chunk
            doc.setDrawColor(200, 200, 200);
            doc.roundedRect(margin, yPos, pageWidth - 2 * margin, blockHeight, 2, 2, 'S');

            // Print text
            doc.text(linesToPrint, margin + 5, yPos + 5);

            yPos += blockHeight + 5; // Add some spacing
            currentLine += linesToPrint.length;

            // If we have more lines, add a page immediately for next chunk
            if (currentLine < escopoLines.length) {
                doc.addPage();
                yPos = margin;
            }
        }

        // ===== ITENS DE SERVIÇO =====
        if (data.itensServico && data.itensServico.length > 0) {
            if (yPos > pageHeight - 50) {
                doc.addPage();
                yPos = margin;
            }

            doc.setFillColor(...primaryColor);
            doc.roundedRect(margin, yPos, pageWidth - 2 * margin, 7, 2, 2, 'F');
            doc.setTextColor(255, 255, 255);
            doc.setFont('helvetica', 'bold');
            doc.text('ITENS DE SERVIÇO', margin + 5, yPos + 5);
            yPos += 10;

            // Table header
            doc.setFontSize(8);
            doc.setTextColor(0, 0, 0);
            doc.setFont('helvetica', 'bold');
            doc.text('#', margin + 2, yPos + 4);
            doc.text('Descrição', margin + 10, yPos + 4);
            doc.text('Qtd', margin + 100, yPos + 4);
            doc.text('Un', margin + 115, yPos + 4);
            doc.text('Resp.', margin + 130, yPos + 4);
            doc.text('OK', margin + 165, yPos + 4);
            yPos += 6;

            doc.setFont('helvetica', 'normal');
            data.itensServico.forEach((item, index) => {
                if (yPos > pageHeight - 20) {
                    doc.addPage();
                    yPos = margin;
                }

                const bgColor = index % 2 === 0 ? [250, 250, 250] : [255, 255, 255];
                doc.setFillColor(...bgColor);
                doc.rect(margin, yPos - 2, pageWidth - 2 * margin, 6, 'F');

                doc.text(String(index + 1), margin + 2, yPos + 2);
                doc.text(item.descricao?.substring(0, 45) || '-', margin + 10, yPos + 2);
                doc.text(String(item.quantidade || '-'), margin + 100, yPos + 2);
                doc.text(item.unidade || '-', margin + 115, yPos + 2);
                doc.text(item.responsavel?.substring(0, 15) || '-', margin + 130, yPos + 2);

                if (item.concluido) {
                    doc.setFillColor(...successColor);
                    doc.circle(margin + 168, yPos, 2, 'F');
                } else {
                    doc.setDrawColor(150, 150, 150);
                    doc.circle(margin + 168, yPos, 2, 'S');
                }

                yPos += 6;
            });

            yPos += 5;
        }

        // ===== VERIFICAÇÃO DE EXECUÇÃO =====
        if (yPos > pageHeight - 40) {
            doc.addPage();
            yPos = margin;
        }

        doc.setFillColor(...primaryColor);
        doc.roundedRect(margin, yPos, pageWidth - 2 * margin, 7, 2, 2, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.text('VERIFICAÇÃO DE EXECUÇÃO', margin + 5, yPos + 5);
        yPos += 12;

        doc.setTextColor(0, 0, 0);
        doc.setFontSize(9);

        const verificacoes = [
            { label: 'Executado conforme programado?', value: getVal(['executadoConforme', 'Executado Conforme', 'executado_conforme', 'Executado conforme programado?']) },
            { label: 'Planejamento de acordo?', value: getVal(['planejamentoOK', 'Planejamento OK', 'planejamento_ok', 'Planejamento de acordo?']) },
            { label: 'Limpeza/5S realizada?', value: getVal(['limpeza5S', 'Limpeza 5S', 'limpeza_5s', 'Limpeza/5S realizada?']) }
        ];

        verificacoes.forEach(v => {
            doc.setFont('helvetica', 'bold');
            doc.text(v.label, margin, yPos);
            doc.setFont('helvetica', 'normal');

            const valueText = v.value ? v.value.toUpperCase() : 'NÃO INFORMADO';
            const valueColor = v.value === 'sim' ? successColor : v.value === 'nao' ? [231, 76, 60] : [100, 100, 100];
            doc.setTextColor(...valueColor);
            doc.text(valueText, margin + 65, yPos);
            doc.setTextColor(0, 0, 0);

            yPos += 6;
        });

        yPos += 5;

        // ===== OBSERVAÇÕES TÉCNICAS =====
        if (data.observacoesTecnicas || data.nomeExecutantes) {
            if (yPos > pageHeight - 40) {
                doc.addPage();
                yPos = margin;
            }

            doc.setFillColor(...primaryColor);
            doc.roundedRect(margin, yPos, pageWidth - 2 * margin, 7, 2, 2, 'F');
            doc.setTextColor(255, 255, 255);
            doc.setFont('helvetica', 'bold');
            doc.text('OBSERVAÇÕES TÉCNICAS', margin + 5, yPos + 5);
            yPos += 10;

            doc.setTextColor(0, 0, 0);
            doc.setFontSize(9);

            if (data.nomeExecutantes) {
                doc.setFont('helvetica', 'bold');
                doc.text('Executantes:', margin, yPos + 4);
                doc.setFont('helvetica', 'normal');
                doc.text(data.nomeExecutantes, margin + 27, yPos + 4);
                yPos += 7;
            }

            if (data.observacoesTecnicas) {
                doc.setFont('helvetica', 'normal');
                const obsLines = doc.splitTextToSize(data.observacoesTecnicas, pageWidth - 2 * margin);
                doc.text(obsLines, margin, yPos + 4);
                yPos += (obsLines.length * 5) + 5;
            }
        }

        // ===== ASSINATURAS =====
        if (yPos > pageHeight - 55) {
            doc.addPage();
            yPos = margin;
        }

        doc.setFillColor(...primaryColor);
        doc.roundedRect(margin, yPos, pageWidth - 2 * margin, 7, 2, 2, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.text('ASSINATURAS', margin + 5, yPos + 5);
        yPos += 12;

        const sigWidth = (pageWidth - 2 * margin - 10) / 2;
        const sigHeight = 35;

        // Solicitante
        doc.setDrawColor(150, 150, 150);
        doc.roundedRect(margin, yPos, sigWidth, sigHeight, 2, 2, 'S');

        const sigSolicitante = data.assinaturaSolicitante || data['Assinatura Solicitante'];
        if (sigSolicitante) {
            try {
                // Determine image width (smaller than box) to center it
                const imgW = sigWidth * 0.8;
                const imgH = sigHeight * 0.5;
                const center1 = margin + (sigWidth / 2);
                const imgX = center1 - (imgW / 2);
                doc.addImage(sigSolicitante, 'PNG', imgX, yPos + 5, imgW, imgH);
            } catch (e) {
                console.warn('Erro ao inserir assinatura solicitante PDF:', e);
            }
        }

        // Signature line + Name + Label INSIDE the box - CENTERED
        const center1 = margin + (sigWidth / 2);
        const lineWidth1 = sigWidth * 0.6;
        doc.setDrawColor(0, 0, 0);
        doc.line(center1 - lineWidth1 / 2, yPos + sigHeight - 12, center1 + lineWidth1 / 2, yPos + sigHeight - 12);
        doc.setTextColor(0, 0, 0);
        doc.setFontSize(8);
        doc.setFont('helvetica', 'bold');
        doc.text(data.nomeSolicitante || data['Nome Solicitante'] || '', center1, yPos + sigHeight - 7, { align: 'center' });
        doc.setFontSize(7);
        doc.setFont('helvetica', 'normal');
        doc.text('Fiscal/Vale', center1, yPos + sigHeight - 3, { align: 'center' });

        // Executante
        const sig2X = margin + sigWidth + 10;
        doc.roundedRect(sig2X, yPos, sigWidth, sigHeight, 2, 2, 'S');
        const center2 = sig2X + (sigWidth / 2);

        const sigExecutante = data.assinaturaExecutante || data['Assinatura Executante'];
        if (sigExecutante) {
            try {
                const imgW = sigWidth * 0.8;
                const imgH = sigHeight * 0.5;
                const imgX = center2 - (imgW / 2);
                doc.addImage(sigExecutante, 'PNG', imgX, yPos + 5, imgW, imgH);
            } catch (e) {
                console.warn('Erro ao inserir assinatura executante PDF:', e);
            }
        }

        // Signature line + Name + Label INSIDE the box - CENTERED
        const lineWidth2 = sigWidth * 0.6;
        doc.setDrawColor(0, 0, 0);
        doc.line(center2 - lineWidth2 / 2, yPos + sigHeight - 12, center2 + lineWidth2 / 2, yPos + sigHeight - 12);
        doc.setTextColor(0, 0, 0);
        doc.setFontSize(8);
        doc.setFont('helvetica', 'bold');
        doc.text(data.nomeExecutante || data['Nome Executante'] || '', center2, yPos + sigHeight - 7, { align: 'center' });
        doc.setFontSize(7);
        doc.setFont('helvetica', 'normal');
        doc.text('Executante', center2, yPos + sigHeight - 3, { align: 'center' });

        // ===== FOOTER =====
        yPos = pageHeight - 15;
        doc.setDrawColor(200, 200, 200);
        doc.line(margin, yPos, pageWidth - margin, yPos);

        doc.setFontSize(7);
        doc.text('Serra Sul - Segurança, Produtividade e Bem Estar', pageWidth / 2, yPos + 5, { align: 'center' });
        doc.text(`Gerado em: ${new Date().toLocaleString('pt-BR')}`, pageWidth / 2, yPos + 9, { align: 'center' });

        return doc;
    }

    async downloadPDF(data, filename) {
        if (!filename) filename = `OS_${data.numeroOS || 'S-N'}.pdf`;
        data.filename = filename; // Pass to generator for metadata
        
        console.log('osPDFGenerator: Iniciando download com filename:', filename);
        var doc = await this.generatePDF(data);
        console.log('osPDFGenerator: Salvando com doc.save:', filename);
        doc.save(filename);
    }

    formatDate(dateStr) {
        if (!dateStr) return '';
        const date = new Date(dateStr + 'T12:00:00');
        return date.toLocaleDateString('pt-BR');
    }

    // Helper to fetch details for checklist IDs
    resolveChecklistData(checklistData, unidadeDetailsRaw = []) {
        if (!checklistData) return [];

        // Parse unidadeDetails if string
        let unidadeDetails = unidadeDetailsRaw;
        if (typeof unidadeDetailsRaw === 'string' && unidadeDetailsRaw.startsWith('[')) {
            try { unidadeDetails = JSON.parse(unidadeDetailsRaw); } catch (e) { unidadeDetails = []; }
        }

        // Normalize to array of IDs
        let ids = [];
        if (Array.isArray(checklistData)) {
            ids = checklistData;
        } else if (typeof checklistData === 'string') {
            ids = checklistData.split(',').map(s => s.trim());
        }

        if (ids.length === 0) return [];

        // Try to find full data in global service
        const allChecklists = typeof googleSheetsService !== 'undefined'
            ? googleSheetsService.getSavedChecklists()
            : [];

        return ids.map(id => {
            // Robust finding logic: Trim strings and compare loosely
            const found = allChecklists.find(ck => {
                const ckId = ck.id || ck.ID || ck.numeroChecklist || ck['Nº Checklist'];
                return ckId && String(ckId).trim() === String(id).trim();
            });

            // NOVO: Busca detalhes específicos se existirem
            const specific = Array.isArray(unidadeDetails)
                ? unidadeDetails.find(d => String(d.checklistId).trim() === String(id).trim())
                : null;

            // Robust field extraction
            let local = '-';
            let modelo = specific?.modelo || '-';
            let escopo = specific?.escopo || '-';

            if (found) {
                // Return DISPLAY ID if available
                id = found.numeroChecklist || found['Nº Checklist'] || id;

                // Try GoogleSheetsService helper if available, else manual
                if (typeof GoogleSheetsService !== 'undefined') {
                    local = GoogleSheetsService.getVal(found, ['complemento', 'Localizacao', 'Localização', 'Endereco', 'Endereço', 'local', 'Local']) || '-';

                    if (!specific || !specific.modelo || specific.modelo === '-') {
                        modelo = GoogleSheetsService.getVal(found, ['modelo', 'Modelo', 'Tipo', 'tipo_imovel']) || '-';
                    }
                    if (!specific || !specific.escopo || specific.escopo === '-') {
                        escopo = GoogleSheetsService.getVal(found, ['tipoEscopo', 'Tipo de Escopo', 'Escopo']) || '-';
                    }
                } else {
                    local = found.complemento || found.Localizacao || found['Localização'] || '-';
                    if (!specific || !specific.modelo) modelo = found.modelo || found.Modelo || '-';
                    if (!specific || !specific.escopo) escopo = found.tipoEscopo || found['Tipo de Escopo'] || '-';
                }
            }

            // Simplificação de nomes de escopo para caber na tabela
            if (escopo.includes('REFORMA COMPLETA')) escopo = 'Ref. Completa';
            if (escopo.includes('ESCOPO REDUZIDO')) escopo = 'Esc. Reduzido';
            if (escopo.includes('MANUTENÇÃO')) escopo = 'Manutenção';

            return { id, local, modelo, escopo };
        });
    }

    formatPremiumDate(dateStr) {
        if (!dateStr || dateStr === '-') return '-';
        const str = String(dateStr).trim();
        if (!str) return '-';
        try {
            const months = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

            // 1. DD/MM/YYYY or DD/MM/YYYY HH:MM:SS
            if (str.includes('/')) {
                const parts = str.split(' ')[0].split('/');
                if (parts.length === 3) {
                    let day = parts[0], month = parts[1], year = parts[2];
                    if (year.length === 2) year = '20' + year;
                    return `${parseInt(day, 10)} de ${months[parseInt(month, 10) - 1]} de ${year}`;
                }
                return str;
            }

            // 2. YYYY-MM-DD (input type=date format)
            if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
                const [year, month, day] = str.split('-');
                return `${parseInt(day, 10)} de ${months[parseInt(month, 10) - 1]} de ${year}`;
            }

            // 3. ISO strings or other parseable dates
            const date = new Date(str);
            if (!isNaN(date.getTime())) {
                return `${date.getDate()} de ${months[date.getMonth()]} de ${date.getFullYear()}`;
            }

            return str;
        } catch (e) {
            console.warn('Erro ao formatar data pro PDF:', dateStr, e);
            return String(dateStr);
        }
    }
}

// Create global instance
const osPDFGenerator = new OSPDFGenerator();
