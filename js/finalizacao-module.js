/**
 * Work Completion Form Module (Formulário de Finalização de Obras)
 * Handles auto-filling from OS, photo management with location labels, and dual signatures.
 */

class FinalizacaoModule {
    constructor() {
        this.photos = []; // Array of { id, data, local }
        this.initialized = false;
    }

    init() {
        if (this.initialized) {
            this.initSignatures();
            return;
        }

        this.loadAvailableOS();
        this.setupPhotoUpload();
        this.initSignatures();
        this.initialized = true;
    }

    async loadAvailableOS() {
        // ... (remaining method stays same)
        const select = document.getElementById('selectOSFinalizacao');
        if (!select) return;

        select.innerHTML = '<option value="">Carregando...</option>';

        try {
            // Get data from dashboard or localStorage
            let osList = [];
            if (typeof dashboardModule !== 'undefined' && dashboardModule.osData.length > 0) {
                osList = dashboardModule.osData;
            } else {
                osList = JSON.parse(localStorage.getItem('ordens_servico') || '[]');
            }

            select.innerHTML = '<option value="">Selecione uma OS para vincular...</option>';

            // Sort by number descending
            osList.sort((a, b) => {
                const numA = (a.numeroOS || a['Nº OS'] || '').toString();
                const numB = (b.numeroOS || b['Nº OS'] || '').toString();
                return numB.localeCompare(numA);
            });

            osList.forEach(os => {
                const num = os.numeroOS || os['Nº OS'];
                const local = os.complemento || os['Localização'] || '';
                const opt = document.createElement('option');
                opt.value = num;
                opt.textContent = `${num} - ${local}`;
                select.appendChild(opt);
            });
        } catch (error) {
            console.error('Erro ao carregar OS para finalização:', error);
            select.innerHTML = '<option value="">Erro ao carregar</option>';
        }
    }

    async loadOSData(osNumber) {
        if (!osNumber) {
            this.clearForm();
            return;
        }

        showLoading(true, 'Buscando Dados...', 50, 'Carregando informações da OS...');
        try {
            // Find OS data
            let osList = [];
            if (typeof dashboardModule !== 'undefined' && dashboardModule.osData.length > 0) {
                osList = dashboardModule.osData;
            } else {
                osList = JSON.parse(localStorage.getItem('ordens_servico') || '[]');
            }

            const os = osList.find(o => String(o.numeroOS || o['Nº OS']) === osNumber);
            if (!os) {
                showToast('OS não encontrada', 'error');
                return;
            }

            document.getElementById('finSite').value = os.site || os['Site'] || 'Serra Sul';
            document.getElementById('finLocalidade').value = os.complemento || os['Localização'] || os['Complemento'] || '';
            document.getElementById('finEmpresa').value = os.empresaExecutora || os['Empresa'] || '';
            document.getElementById('finEscopo').value = os.descricaoEscopo || os['Escopo'] || '';

            // Map dates
            if (os.dataAbertura || os['Data Abertura']) {
                const d = new Date(os.dataAbertura || os['Data Abertura']);
                if (!isNaN(d.getTime())) {
                    const year = d.getFullYear();
                    const month = String(d.getMonth() + 1).padStart(2, '0');
                    const day = String(d.getDate()).padStart(2, '0');
                    document.getElementById('finDataInicio').value = `${year}-${month}-${day}`;
                }
            }

            // Other fields to fill manually or defaults
            document.getElementById('finNomeObra').value = os.nomeObra || os.complemento || '';
            document.getElementById('finCliente').value = os.cliente || 'Vanessa Porto';

            showToast('Dados da OS carregados com sucesso', 'success');
        } catch (error) {
            console.error('Erro ao vincular OS:', error);
            showToast('Erro ao carregar dados da OS', 'error');
        } finally {
            showLoading(false);
        }
    }

    setupPhotoUpload() {
        const input = document.getElementById('finPhotoUpload');
        if (!input) return;

        input.addEventListener('change', (e) => {
            const files = Array.from(e.target.files);
            files.forEach(file => {
                const reader = new FileReader();
                reader.onload = async (event) => {
                    const compressed = await this.compressImage(event.target.result);
                    this.addPhotoToList(compressed);
                };
                reader.readAsDataURL(file);
            });
            input.value = ''; // Reset
        });
    }

    async compressImage(dataUrl, maxWidth = 1024, quality = 0.7) {
        return new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                let width = img.width;
                let height = img.height;

                if (width > maxWidth) {
                    height = (maxWidth / width) * height;
                    width = maxWidth;
                }

                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);
                resolve(canvas.toDataURL('image/jpeg', quality));
            };
            img.src = dataUrl;
        });
    }

    addPhotoToList(dataUrl) {
        const id = Date.now() + Math.random();
        this.photos.push({ id, data: dataUrl, local: '' });
        this.renderPhotos();
    }

    removePhoto(id) {
        this.photos = this.photos.filter(p => p.id !== id);
        this.renderPhotos();
    }

    updatePhotoLocal(id, value) {
        const photo = this.photos.find(p => p.id === id);
        if (photo) photo.local = value;
    }

    renderPhotos() {
        const grid = document.getElementById('finPhotosGrid');
        if (!grid) return;

        grid.innerHTML = '';
        this.photos.forEach(photo => {
            const card = document.createElement('div');
            card.className = 'photo-card-premium';
            card.innerHTML = `
                <div class="photo-preview-wrapper">
                    <img src="${photo.data}" alt="Foto Finalização">
                    <button class="btn-remove-photo" onclick="finalizacaoModule.removePhoto(${photo.id})">×</button>
                </div>
                <div class="photo-caption">
                    <input type="text" placeholder="Local da foto (ex: Sala, Fachada)" 
                        value="${photo.local}" 
                        onchange="finalizacaoModule.updatePhotoLocal(${photo.id}, this.value)">
                </div>
            `;
            grid.appendChild(card);
        });
    }

    initSignatures() {
        if (typeof signatureHandler !== 'undefined') {
            signatureHandler.init();
        }
    }

    clearSignature(type) {
        if (typeof signatureHandler !== 'undefined') {
            const key = type === 'contratada' ? 'Fin_Contratada' : 'Fin_Fiscal';
            signatureHandler.clear(key);
        }
    }

    clearForm() {
        // Reset inputs
        const fields = ['finNomeObra', 'finCliente', 'finEscopo', 'finObservacoes'];
        fields.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = '';
        });

        // Reset readonly
        const readOnly = ['finSite', 'finLocalidade', 'finEmpresa', 'finDataInicio', 'finDataTermino'];
        readOnly.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = '';
        });

        // Reset checkboxes
        document.querySelectorAll('#moduleFinalizacao input[type="checkbox"]').forEach(cb => cb.checked = false);

        // Reset photos
        this.photos = [];
        this.renderPhotos();

        // Reset signatures
        this.clearSignature('contratada');
        this.clearSignature('fiscal');

        // Reset labels
        const nameFields = ['nomeFinContratada', 'nomeFinFiscal'];
        nameFields.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = '';
        });
    }

    async saveFinalizacao() {
        const data = this.collectData();

        if (!data.osNumber) {
            showToast('⚠️ Vincule uma OS antes de salvar', 'warning');
            return;
        }

        // Mapeamento para o Google Sheets (Cabeçalhos da Planilha)
        const sheetPayload = {
            'osNumber': data.osNumber,
            'Site': data.site,
            'Localidade': data.localidade,
            'Nome da Obra': data.nomeObra,
            'Cliente': data.cliente,
            'Empresa': data.empresa,
            'Data Início': data.dataInicio,
            'Data Término': data.dataTermino,
            'Escopo': data.escopo,
            'Acessibilidade': data.acessibilidade,
            'Guia Arquitetura': data.guiaArquitetura,
            'Sem Incidentes': data.semIncidentes,
            'Observações': data.observacoes,
            'Photos': JSON.stringify(data.photos),
            'Assinatura Contratada': data.assinaturaContratada,
            'Assinatura Fiscal': data.assinaturaFiscal,
            'Nome Contratada': data.nomeContratada,
            'Nome Fiscal': data.nomeFiscal
        };

        showLoading(true);
        try {
            const success = await googleSheetsService.saveFinalizacao(sheetPayload);
            if (success) {
                showToast('✅ Formulário de Finalização salvo com sucesso!', 'success');

                // --- AUTOMAÇÃO CRM: Atualiza status do imóvel para REFORMA FINALIZADA ---
                if (data.localidade) {
                    console.log('📡 [CRM] Atualizando status do imóvel para REFORMA FINALIZADA...');
                    await googleSheetsService.updateAddress({
                        'Complemento': data.localidade,
                        'Situação': 'REFORMA FINALIZADA'
                    });
                }
            }
        } catch (error) {
            console.error('Erro ao salvar finalização:', error);
            showToast('❌ Erro ao salvar dados', 'error');
        } finally {
            showLoading(false);
        }
    }

    collectData() {
        const data = {
            osNumber: document.getElementById('selectOSFinalizacao').value,
            site: document.getElementById('finSite').value,
            localidade: document.getElementById('finLocalidade').value,
            nomeObra: document.getElementById('finNomeObra').value,
            cliente: document.getElementById('finCliente').value,
            empresa: document.getElementById('finEmpresa').value,
            dataInicio: document.getElementById('finDataInicio').value,
            dataTermino: document.getElementById('finDataTermino').value,
            escopo: document.getElementById('finEscopo').value,
            acessibilidade: document.getElementById('finAcessibilidade').checked,
            guiaArquitetura: document.getElementById('finGuiaArquitetura').checked,
            semIncidentes: document.getElementById('finSemIncidentes').checked,
            observacoes: document.getElementById('finObservacoes').value,
            photos: this.photos.map(p => ({ data: p.data, local: p.local })),
            assinaturaContratada: typeof signatureHandler !== 'undefined' ? signatureHandler.getSignatureData('Fin_Contratada') : null,
            assinaturaFiscal: typeof signatureHandler !== 'undefined' ? signatureHandler.getSignatureData('Fin_Fiscal') : null,
            nomeContratada: document.getElementById('nomeFinContratada').value,
            nomeFiscal: document.getElementById('nomeFinFiscal').value
        };
        return data;
    }
}

// Global instance
const finalizacaoModule = new FinalizacaoModule();
