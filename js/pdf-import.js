// PDF Import Module - Extracts header data from app-generated PDFs
// Uses pdf.js (Mozilla) to parse PDF content

class PDFImporter {
    constructor() {
        this.pdfjsLib = null;
    }

    /**
     * Ensures pdf.js library is loaded
     */
    async ensureLibraryLoaded() {
        if (this.pdfjsLib) return;

        if (window.pdfjsLib) {
            this.pdfjsLib = window.pdfjsLib;
            return;
        }

        // Load pdf.js dynamically
        return new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
            script.onload = () => {
                this.pdfjsLib = window.pdfjsLib;
                this.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
                resolve();
            };
            script.onerror = () => reject(new Error('Falha ao carregar pdf.js'));
            document.head.appendChild(script);
        });
    }

    /**
     * Opens file picker and processes the selected PDF
     * @returns {Promise<Object|null>} Extracted data or null if cancelled
     */
    async selectAndParsePDF() {
        return new Promise((resolve) => {
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = '.pdf';
            input.onchange = async (e) => {
                const file = e.target.files[0];
                if (!file) {
                    resolve(null);
                    return;
                }
                try {
                    const data = await this.parsePDF(file);
                    resolve(data);
                } catch (error) {
                    console.error('Erro ao processar PDF:', error);
                    resolve(null);
                }
            };
            input.click();
        });
    }

    /**
     * Parses a PDF file and extracts header data
     * @param {File} file - PDF file to parse
     * @returns {Promise<Object>} Extracted checklist header data
     */
    async parsePDF(file) {
        await this.ensureLibraryLoaded();

        const arrayBuffer = await file.arrayBuffer();
        const pdf = await this.pdfjsLib.getDocument({ data: arrayBuffer }).promise;

        // Extract text from all pages (but we mainly need page 1 for header)
        let fullText = '';
        const maxPages = Math.min(pdf.numPages, 3); // Only first 3 pages needed for header + obs

        for (let i = 1; i <= maxPages; i++) {
            const page = await pdf.getPage(i);
            const textContent = await page.getTextContent();
            const pageText = textContent.items.map(item => item.str).join(' ');
            fullText += pageText + '\n';
        }

        console.log('📄 Texto extraído do PDF:', fullText.substring(0, 500));

        return this.extractData(fullText);
    }

    /**
     * Extracts structured data from the PDF text content
     * @param {string} text - Raw text extracted from PDF
     * @returns {Object} Structured header data
     */
    extractData(text) {
        const data = {
            numeroChecklist: '',
            complemento: '',
            modelo: '',
            tipoEscopo: '',
            dataRegistro: '',
            nomeInspetor: '',
            observacoes: ''
        };

        // Extract Nº Checklist (format: Nº CL2025xxx or similar)
        const numMatch = text.match(/Nº\s*(CL\d+)/i);
        if (numMatch) {
            data.numeroChecklist = numMatch[1];
        }

        // Extract Localização/Complemento
        const locMatch = text.match(/Localiza[çc][ãa]o:\s*([^\n]*?)(?:\s*Modelo|$)/i);
        if (locMatch) {
            data.complemento = locMatch[1].trim();
        }

        // Extract Modelo de Imóvel
        const modeloMatch = text.match(/Modelo de Im[óo]vel:\s*([^\n]*?)(?:\s*Data|$)/i);
        if (modeloMatch) {
            data.modelo = modeloMatch[1].trim();
        }

        // Extract Tipo de Escopo
        const escopoMatch = text.match(/Tipo de Escopo:\s*([^\n]*?)(?:\s*[A-Z]|$)/i);
        if (escopoMatch) {
            data.tipoEscopo = escopoMatch[1].trim();
        }

        // Extract Data Registro
        const dataMatch = text.match(/Data Registro:\s*(\d{1,2}\/\d{1,2}\/\d{4}[\s,]*\d{1,2}:\d{2}(?::\d{2})?)/i);
        if (dataMatch) {
            data.dataRegistro = dataMatch[1].trim();
        }

        // Extract observations - text between "OBSERVAÇÕES" header and "ASSINATURAS"
        const obsMatch = text.match(/OBSERVA[ÇC][ÕO]ES\s*\/?\s*COMENT[ÁA]RIOS\s*(.*?)(?:ASSINATURAS|$)/is);
        if (obsMatch) {
            const obs = obsMatch[1].trim();
            if (obs && obs !== 'Nenhuma observação registrada.') {
                data.observacoes = obs;
            }
        }

        // Extract Fiscal name - text near signature area
        const fiscalMatch = text.match(/Assinatura de Fiscal\/Vale\s*(.*?)$/im);
        if (fiscalMatch) {
            const name = fiscalMatch[1].trim().replace(/_{2,}/g, '').trim();
            if (name && name.length > 1) {
                data.nomeInspetor = name;
            }
        }
        // Try alternate location for fiscal name (above the signature label)
        if (!data.nomeInspetor) {
            const nameAbove = text.match(/([A-ZÀ-Ú][a-zà-ú]+(?:\s+[A-ZÀ-Ú][a-zà-ú]+)+)\s*Assinatura de Fiscal/i);
            if (nameAbove) {
                data.nomeInspetor = nameAbove[1].trim();
            }
        }

        return data;
    }

    /**
     * Fills the checklist form with extracted data
     * @param {Object} data - Extracted data from PDF
     */
    fillForm(data) {
        // Nº Checklist
        const numInput = document.getElementById('numeroChecklist');
        if (numInput && data.numeroChecklist) {
            numInput.value = data.numeroChecklist;
        }

        // Complemento (select dropdown)
        const compSelect = document.getElementById('complemento');
        if (compSelect && data.complemento) {
            // Try exact match first
            let found = false;
            for (const opt of compSelect.options) {
                if (opt.value === data.complemento || opt.textContent === data.complemento) {
                    opt.selected = true;
                    found = true;
                    break;
                }
            }
            // Try partial match if exact not found
            if (!found) {
                for (const opt of compSelect.options) {
                    if (opt.value && data.complemento.includes(opt.value)) {
                        opt.selected = true;
                        found = true;
                        break;
                    }
                }
            }
            // If still not found, add as new option
            if (!found && data.complemento) {
                const newOpt = document.createElement('option');
                newOpt.value = data.complemento;
                newOpt.textContent = data.complemento;
                newOpt.selected = true;
                compSelect.appendChild(newOpt);
            }
        }

        // Modelo (select dropdown)
        const modeloSelect = document.getElementById('modelo');
        if (modeloSelect && data.modelo) {
            for (const opt of modeloSelect.options) {
                if (opt.value === data.modelo || opt.textContent === data.modelo ||
                    opt.value.toUpperCase() === data.modelo.toUpperCase()) {
                    opt.selected = true;
                    break;
                }
            }
        }

        // Tipo Escopo (select dropdown)
        const escopoSelect = document.getElementById('tipoEscopo');
        if (escopoSelect && data.tipoEscopo) {
            for (const opt of escopoSelect.options) {
                if (opt.value === data.tipoEscopo ||
                    opt.value.toUpperCase() === data.tipoEscopo.toUpperCase() ||
                    opt.textContent.toUpperCase() === data.tipoEscopo.toUpperCase()) {
                    opt.selected = true;
                    break;
                }
            }
        }

        // Observações
        const obsTextarea = document.getElementById('observacoes');
        if (obsTextarea && data.observacoes) {
            obsTextarea.value = data.observacoes;
        }

        // Nome do Fiscal
        const fiscalInput = document.getElementById('nomeInspetor');
        if (fiscalInput && data.nomeInspetor) {
            fiscalInput.value = data.nomeInspetor;
        }

        // Set today's date as inspection date if not extracted
        const dataInput = document.getElementById('dataInspecao');
        if (dataInput && !dataInput.value) {
            dataInput.value = new Date().toISOString().split('T')[0];
        }
    }

    /**
     * Shows a summary of what was extracted from the PDF
     * @param {Object} data - Extracted data
     * @returns {string} Formatted summary
     */
    formatSummary(data) {
        const lines = [];
        if (data.numeroChecklist) lines.push(`📋 Nº Checklist: ${data.numeroChecklist}`);
        if (data.complemento) lines.push(`📍 Localização: ${data.complemento}`);
        if (data.modelo) lines.push(`🏠 Modelo: ${data.modelo}`);
        if (data.tipoEscopo) lines.push(`🎯 Escopo: ${data.tipoEscopo}`);
        if (data.dataRegistro) lines.push(`📅 Data: ${data.dataRegistro}`);
        if (data.nomeInspetor) lines.push(`👤 Fiscal: ${data.nomeInspetor}`);
        if (data.observacoes) lines.push(`💬 Observações: ${data.observacoes.substring(0, 50)}...`);

        if (lines.length === 0) {
            return '⚠️ Nenhum dado foi extraído do PDF. Verifique se é um PDF gerado pelo app.';
        }

        return '✅ Dados extraídos com sucesso!\n\n' + lines.join('\n') +
            '\n\n⚡ O formulário foi preenchido. Agora marque os itens do checklist e salve.';
    }
}

// Create global instance
const pdfImporter = new PDFImporter();
