class PropertyModule {
    constructor() {
        this.addresses = [];
        this.checklists = [];
        this.osData = [];
        this.currentProperty = null;
        this.activeCategory = 'TODOS';
    }

    async init() {
        const refreshBtn = document.getElementById('refreshPropertiesBtn');
        if (refreshBtn) {
            refreshBtn.onclick = () => this.init();
        }
        await this.loadData();
        this.populatePropertySelect();
        this.renderVisualMap();
        this.updateSidebarStats();
    }


    async loadData() {
        const data = await googleSheetsService.fetchAllData();

        this.addresses = Array.isArray(data.enderecos) ? data.enderecos : [];
        this.checklists = Array.isArray(data.checklists) ? data.checklists : [];
        this.osData = Array.isArray(data.ordens_servico) ? data.ordens_servico : [];

        this.updateSidebarStats();
    }

    populatePropertySelect() {
        const select = document.getElementById('propertySelect');
        if (!select) return;

        select.innerHTML = '<option value="">Selecione um imóvel para gerenciar...</option>';

        // Ordenar endereços alfabeticamente pelo complemento
        const sorted = [...this.addresses].sort((a, b) => {
            const valA = googleSheetsService.getComplementoValue(a);
            const valB = googleSheetsService.getComplementoValue(b);
            return valA.localeCompare(valB);
        });

        sorted.forEach(addr => {
            const comp = googleSheetsService.getComplementoValue(addr);
            if (comp) {
                const option = document.createElement('option');
                option.value = comp;
                option.textContent = comp;
                select.appendChild(option);
            }
        });
    }

    renderVisualMap() {
        const grid = document.getElementById('propertyIconGrid');
        if (!grid) return;

        if (this.addresses.length === 0) {
            grid.innerHTML = `
                <div class="empty-state-diag">
                    <i class="fas fa-exclamation-triangle"></i>
                    <p>Nenhum imóvel encontrado.</p>
                    <small>Verifique os Logs (F12) ou a permissão do Google Apps Script.</small>
                    <button class="btn btn-secondary btn-small mt-10" onclick="propertyModule.init()">
                        🔄 Tentar Novamente
                    </button>
                </div>`;
            return;
        }

        // Categorias desejadas
        const categories = {
            'Apartamentos': [],
            'Casas Amec': [],
            'Imperial': [],
            'Flat': [],
            'Outros': []
        };

        // Agrupar imóveis
        this.addresses.forEach(p => {
            const modelo = (p['Modelo de Imóvel'] || p.modeloImovel || '').toString().toUpperCase();
            const comp = googleSheetsService.getComplementoValue(p).toUpperCase();
            const tipo = (p['Tipo de Imóvel'] || p.tipoImovel || '').toString().toUpperCase();

            // Lógica ajustada: O usuário disse que a maioria do que cai em "Outros" é Casa AMEC
            if (modelo.includes('FLAT') || comp.includes('FLAT') || comp.includes('COBERTURA')) {
                categories['Flat'].push(p);
            } else if (modelo.includes('IMPERIAL') || comp.includes('IMPERIAL')) {
                categories['Imperial'].push(p);
            } else if (modelo.includes('APARTAMENTO') || comp.includes('APARTAMENTO') || comp.includes('APT') || tipo.includes('APARTAMENTO')) {
                categories['Apartamentos'].push(p);
            } else {
                // Se não caiu em nenhum acima, o usuário quer que seja Casas AMEC
                categories['Casas Amec'].push(p);
            }
        });

        // Injetar Barra de Filtros no container do SIDEBAR
        const filterContainer = document.getElementById('propertyCategoryFilters');
        if (filterContainer) {
            // Gerar Barra de Filtros (Estilo Tabs para Sidebar)
            const filterBarHtml = `
                <button class="category-tab ${this.activeCategory === 'TODOS' ? 'active' : ''}" onclick="propertyModule.setCategoryFilter('TODOS')">🏡 Todos (${this.addresses.length})</button>
                ${Object.keys(categories).map(cat => {
                if (categories[cat].length === 0) return '';
                return `<button class="category-tab ${this.activeCategory === cat ? 'active' : ''}" onclick="propertyModule.setCategoryFilter('${cat}')">${cat} (${categories[cat].length})</button>`;
            }).join('')}
            `;
            filterContainer.innerHTML = filterBarHtml;
        }

        let gridHtml = '';
        for (const [catName, properties] of Object.entries(categories)) {
            // Se houver filtro ativo e não for 'TODOS', pula as outras categorias
            if (this.activeCategory !== 'TODOS' && this.activeCategory !== catName) continue;
            if (properties.length === 0) continue;

            gridHtml += `
                <div class="property-category-block">
                    <h4 class="category-title">${catName}</h4>
                    <div class="property-icon-grid-sub">
                        ${properties.map(p => this.generatePropertyIcon(p)).join('')}
                    </div>
                </div>
            `;
        }

        grid.innerHTML = gridHtml;
    }

    setCategoryFilter(cat) {
        this.activeCategory = cat;
        this.renderVisualMap();
        // showToast(`📂 Exibindo: ${cat === 'TODOS' ? 'Todas as Categorias' : cat}`, 'info');
    }

    generatePropertyIcon(p) {
        const comp = googleSheetsService.getComplementoValue(p);
        const dynamicStatus = this.getDynamicPropertyStatus(p);
        const rawStatus = dynamicStatus.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

        let colorClass = 'house-ocupado';
        if (rawStatus.includes('VAGO') || rawStatus.includes('DESOCUPADO') || rawStatus.includes('DESOCUPADA')) colorClass = 'house-vago';
        else if (rawStatus.includes('AGUARDANDO')) colorClass = 'house-aguardando';
        else if (rawStatus.includes('REFORMA')) colorClass = 'house-reforma';
        else if (rawStatus.includes('JURIDICO')) colorClass = 'house-juridico';
        else if (rawStatus.includes('AFASTADO')) colorClass = 'house-afastado';

        const activeClass = (this.currentProperty && googleSheetsService.getComplementoValue(this.currentProperty) === comp) ? 'active' : '';

        return `
            <div class="property-icon-item ${activeClass}" onclick="propertyModule.selectFromMap('${comp}')">
                <i class="fas fa-home house-icon ${colorClass}"></i>
                <span class="property-icon-name" title="${comp}">${comp}</span>
            </div>
        `;
    }

    getDynamicPropertyStatus(p) {
        if (!p) return 'OCUPADO';
        const comp = googleSheetsService.getComplementoValue(p).toUpperCase();

        // 1. Verificar se há OS ativa para este imóvel
        const activeOS = this.osData.find(os => {
            // Determina status da OS (Simplificado para evitar dependência externa)
            const statusVal = GoogleSheetsService.getVal(os, ['statusOS', 'Status', 'status']).toString().toLowerCase();
            const isFinalized = statusVal.includes('finalizada') || statusVal.includes('concluido') || (GoogleSheetsService.getVal(os, 'dataConclusao') && GoogleSheetsService.getVal(os, 'dataConclusao').toString().length > 5);

            if (isFinalized) return false;

            const osComp = (GoogleSheetsService.getVal(os, ['complemento', 'Localizacao', 'Local', 'Endereço']) || '').toString().toUpperCase();
            // Matching mais flexível
            return osComp === comp || osComp.includes(comp) || comp.includes(osComp);
        });

        if (activeOS) return 'EM REFORMA';

        // 2. Verificar se há Checklist sem OS para este imóvel
        const linkedChecklistIds = new Set();
        this.osData.forEach(os => {
            const vinculados = GoogleSheetsService.getLinkedChecklistIds(os);
            vinculados.forEach(id => linkedChecklistIds.add(id));
        });

        const pendingChecklist = this.checklists.find(ck => {
            const ckComp = (GoogleSheetsService.getVal(ck, ['complemento', 'Localizacao', 'Local', 'Endereço']) || '').toString().toUpperCase();
            if (!(ckComp === comp || ckComp.includes(comp) || comp.includes(ckComp))) return false;

            const ckId = GoogleSheetsService.normalizeId(ck.id || ck.ID || ck.numeroChecklist);
            return !linkedChecklistIds.has(ckId);
        });

        if (pendingChecklist) return 'AGUARDANDO REFORMA';

        // 3. Fallback para o status da planilha
        return (p.Status || p.status || 'OCUPADO').toString().toUpperCase();
    }

    selectFromMap(complemento) {
        const select = document.getElementById('propertySelect');
        if (select) {
            select.value = complemento;
            this.loadPropertyDetails(complemento);
        }
    }

    loadPropertyDetails(complemento) {
        if (!complemento) {
            document.getElementById('propertyDetailsContainer').classList.add('hidden');
            document.getElementById('propertyPlaceholder').classList.remove('hidden');
            this.currentProperty = null;
            this.renderVisualMap();
            return;
        }

        this.currentProperty = this.addresses.find(a => (a.Complemento || a.complemento) === complemento);

        if (!this.currentProperty) {
            showToast('❌ Imóvel não encontrado na base.', 'error');
            return;
        }

        document.getElementById('propertyDetailsContainer').classList.remove('hidden');
        document.getElementById('propertyPlaceholder').classList.add('hidden');

        this.renderBasicInfo();
        this.renderFinancialInfo();
        this.renderStatusBadge();
        this.renderTimeline();
        this.renderVisualMap(); // Atualiza destaque no mapa
    }

    renderBasicInfo() {
        const list = document.getElementById('basicInfoList');
        const p = this.currentProperty;

        const fields = [
            { label: 'Complemento', val: p.Complemento || p.complemento },
            { label: 'Endereço', val: p.Endereço || p.endereco },
            { label: 'Bairro', val: p.Bairro || p.bairro },
            { label: 'Tipo de Imóvel', val: p['Tipo de Imóvel'] || p.tipoImovel },
            { label: 'Modelo', val: p['Modelo de Imóvel'] || p.modeloImovel },
            { label: 'Nº de Quartos', val: p['nº de Quartos'] || p.quartos }
        ];

        list.innerHTML = fields.map(f => `
            <div class="info-row">
                <span class="info-label">${f.label}:</span>
                <span class="info-value">${f.val || '---'}</span>
            </div>
        `).join('');
    }

    renderFinancialInfo() {
        const list = document.getElementById('financialInfoList');
        const p = this.currentProperty;

        const formatMoeda = (val) => {
            const n = parseFloat(val) || 0;
            return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
        };

        const fields = [
            { label: 'Valor p/ m²', val: formatMoeda(p['Valor p/ m2']) },
            { label: 'Aluguel Mensal', val: formatMoeda(p['Valor do Aluguel mensal']) },
            { label: 'Data Ocupação', val: formatDateBR(p['Data de entrada contrato']) },
            { label: 'Data Entrega', val: formatDateBR(p['Data entrega residência']) }
        ];

        list.innerHTML = fields.map(f => `
            <div class="info-row">
                <span class="info-label">${f.label}:</span>
                <span class="info-value font-bold text-primary">${f.val}</span>
            </div>
        `).join('');
    }

    renderStatusBadge() {
        const container = document.getElementById('propertyStatusBadge');
        if (!container) return;

        const dynamicStatus = this.getDynamicPropertyStatus(this.currentProperty);
        const rawStatus = dynamicStatus.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

        let label = 'Desconhecido';
        let className = 'badge-neutral';

        if (rawStatus.includes('VAGO') || rawStatus.includes('DESOCUPADO') || rawStatus.includes('DESOCUPADA')) {
            label = 'Desocupado';
            className = 'badge-vago';
        } else if (rawStatus.includes('AGUARDANDO')) {
            label = 'AGUARDANDO REFORMA';
            className = 'badge-aguardando';
        } else if (rawStatus.includes('REFORMA')) {
            label = 'EM REFORMA';
            className = 'badge-reforma';
        } else if (rawStatus.includes('JURIDICO')) {
            label = 'JURÍDICO';
            className = 'badge-juridico';
        } else if (rawStatus.includes('AFASTADO')) {
            label = 'AFASTADO';
            className = 'badge-afastado';
        } else {
            label = 'OCUPADO';
            className = 'badge-ocupado';
        }

        container.innerHTML = `
            <div class="badge-row">
                <span class="property-badge ${className}">${label}</span>
                <button class="btn btn-secondary btn-small" onclick="propertyModule.enableEditing()">✏️ Editar Cadastro</button>
            </div>
        `;
    }

    renderTimeline() {
        const container = document.getElementById('propertyTimeline');
        const comp = (this.currentProperty.Complemento || this.currentProperty.complemento).toString().toLowerCase();

        // 1. Filtrar checklists e OS deste imóvel
        const myChecklists = this.checklists.filter(c => googleSheetsService.getComplementoValue(c).toLowerCase() === comp);
        const myOS = this.osData.filter(o => googleSheetsService.getComplementoValue(o).toLowerCase() === comp);

        // 2. Identificar quais checklists já têm OS
        const linkedChecklistIds = new Set();
        this.osData.forEach(os => {
            const vinculados = os.checklistVinculado || os['Checklist Vinculado'] || '';
            if (Array.isArray(vinculados)) {
                vinculados.forEach(id => linkedChecklistIds.add(id.toString()));
            } else if (typeof vinculados === 'string') {
                vinculados.split(',').forEach(id => linkedChecklistIds.add(id.trim()));
            }
        });

        // 3. Combinar e ordenar por data
        const timeline = [
            ...myChecklists.map(c => ({
                date: GoogleSheetsService.getVal(c, ['data', 'Data', 'dataRegistro', 'Data Registro', 'dataInspecao', 'timestamp']),
                type: 'checklist',
                data: c,
                isPending: !linkedChecklistIds.has((c.id || c.ID || '').toString())
            })),
            ...myOS.map(o => ({
                date: GoogleSheetsService.getVal(o, ['dataAbertura', 'Data Abertura', 'data', 'Data', 'timestamp']),
                type: 'os',
                data: o
            }))
        ].sort((a, b) => new Date(b.date) - new Date(a.date));

        if (timeline.length === 0) {
            container.innerHTML = '<p class="empty-msg">Nenhuma atividade registrada para este imóvel.</p>';
            return;
        }

        let html = '';

        // Se o evento mais recente for um checklist pendente, mostra alerta
        if (timeline[0].type === 'checklist' && timeline[0].isPending) {
            html += `
                <div class="timeline-alert warning">
                    <i class="fas fa-exclamation-triangle"></i>
                    <div>
                        <strong>Atenção:</strong> Último checklist ainda não possui Ordem de Serviço iniciada.
                        <button class="btn btn-primary btn-small d-block mt-5" onclick="dashboardModule.startOSFromChecklist('${timeline[0].data.id || timeline[0].data.ID}')">
                             🛠️ Iniciar Reforma Agora
                        </button>
                    </div>
                </div>
            `;
        }

        html += timeline.map(item => {
            const id = item.data.id || item.data.ID || item.data.numeroOS || item.data['Nº OS'] || item.data.osNumber;
            const typeLabel = item.type === 'os' ? '🛠️ OS' : '📋 Checklist';
            const actionBtn = `
                <button class="btn-timeline-print" onclick="propertyModule.printHistoricItem('${item.type}', '${id}')" title="Gerar PDF">
                    <i class="fas fa-file-pdf"></i>
                </button>`;

            return `
                <div class="timeline-item ${item.type} ${item.isPending ? 'pending' : ''}">
                    <div class="timeline-date">${formatDateBR(item.date)}</div>
                    <div class="timeline-content">
                        <div class="timeline-header">
                            <span class="timeline-type">
                                ${typeLabel}
                                ${item.isPending ? '<span class="label-pending">Pendente de OS</span>' : ''}
                            </span>
                            <div class="timeline-actions">
                                <span class="timeline-id">#${id}</span>
                                ${actionBtn}
                            </div>
                        </div>
                        <span class="timeline-desc">${item.type === 'os' ? (item.data.descricao || item.data.descricaoEscopo || 'Ordem de Serviço') : (item.data.tipoEscopo || item.data.modelo || 'Inspeção')}</span>
                        ${item.type === 'os' ? `
                            <div class="timeline-footer">
                                <span class="timeline-val">R$ ${parseFloat(item.data.valorOS || item.data.Valor || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                                ${(() => {
                        const status = (item.data.statusOS || item.data.Status || item.data['Status OS'] || 'Pendente').trim();
                        return `<span class="timeline-status-tag status-${status.toLowerCase()}">${status}</span>`;
                    })()}
                            </div>
                        ` : ''}
                    </div>
                </div>
            `;
        }).join('');

        container.innerHTML = html;
    }

    /**
     * Gera PDF de um item histórico (Checklist ou OS)
     */
    async printHistoricItem(type, id) {
        showLoading(true, `Gerando PDF do ${type === 'os' ? 'OS' : 'Checklist'}...`);
        try {
            if (type === 'checklist') {
                const checklist = this.checklists.find(c => String(c.id || c.ID) === String(id));
                if (!checklist) throw new Error('Checklist não encontrado no cache.');

                const filename = `Checklist_${id}_${checklist.complemento || 'Imovel'}.pdf`;
                await pdfGenerator.downloadPDF(checklist, filename);
            } else if (type === 'os') {
                const os = this.osData.find(o => String(o.numeroOS || o['Nº OS'] || o.osNumber) === String(id));
                if (!os) throw new Error('OS não encontrada no cache.');

                const filename = `OS_${id}_${os.complemento || 'Imovel'}.pdf`;
                await osPDFGenerator.downloadPDF(os, filename);
            }
            showToast('✅ PDF gerado com sucesso!', 'success');
        } catch (error) {
            console.error('Erro ao imprimir item histórico:', error);
            showToast('❌ Erro ao gerar PDF: ' + error.message, 'error');
        } finally {
            showLoading(false);
        }
    }

    async changeStatus(newStatus) {
        if (!this.currentProperty) return;

        showToast(`⏳ Atualizando para ${newStatus}...`, 'info');

        const payload = {
            Complemento: this.currentProperty.Complemento || this.currentProperty.complemento,
            Status: newStatus
        };

        const success = await googleSheetsService.updateAddress(payload);

        if (success) {
            this.currentProperty.Status = newStatus;
            this.renderStatusBadge();
            this.renderVisualMap(); // Atualiza a cor no mapa
            showToast('✅ Status atualizado com sucesso!', 'success');
            // Recarregar dashboard para atualizar os gráficos
            if (typeof dashboardModule !== 'undefined') dashboardModule.loadData();
        } else {
            showToast('❌ Erro ao atualizar status.', 'error');
        }
    }

    enableEditing() {
        if (!this.currentProperty) return;

        // Criar estrutura do Modal de Edição
        const modalId = 'propertyEditModal';
        let modal = document.getElementById(modalId);
        if (!modal) {
            modal = document.createElement('div');
            modal.id = modalId;
            modal.className = 'modal-premium';
            document.body.appendChild(modal);
        }

        const headers = Object.keys(this.currentProperty).filter(h => {
            const low = h.toLowerCase();
            return !['complexo', 'pipeline', 'id pipeline'].includes(low);
        });
        const formHtml = headers.map(header => {
            const val = this.currentProperty[header] || '';
            const isReadonly = header.toLowerCase() === 'complemento' ? 'readonly' : '';
            const isFullWidth = ['complemento', 'endereço', 'endereco', 'localização', 'localizacao'].includes(header.toLowerCase()) ? 'full-width' : '';

            return `
                <div class="form-group ${isFullWidth}">
                    <label>${header}</label>
                    <input type="text" data-field="${header}" value="${val}" ${isReadonly} class="input-premium" placeholder="Não informado">
                </div>
            `;
        }).join('');

        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3><span>✏️</span> Editar Identidade do Imóvel</h3>
                    <button class="btn-close" onclick="document.getElementById('${modalId}').remove()">✕</button>
                </div>
                <div class="modal-body">
                    ${formHtml}
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="document.getElementById('${modalId}').remove()">Cancelar</button>
                    <button class="btn btn-primary" onclick="propertyModule.saveEdits()">💾 Salvar Alterações</button>
                </div>
            </div>
        `;

        modal.classList.add('active');
    }

    async saveEdits() {
        const modal = document.getElementById('propertyEditModal');
        const inputs = modal.querySelectorAll('input[data-field]');
        const updatedData = {};

        inputs.forEach(input => {
            updatedData[input.dataset.field] = input.value;
        });

        showToast('⏳ Salvando alterações...', 'info');

        const success = await googleSheetsService.updateAddress(updatedData);

        if (success) {
            // Atualizar objeto local
            Object.assign(this.currentProperty, updatedData);

            // Recarregar interface
            this.loadPropertyDetails(googleSheetsService.getComplementoValue(this.currentProperty));
            this.renderVisualMap();

            showToast('✅ Informações atualizadas com sucesso!', 'success');
            modal.remove();

            // Recarregar dashboard
            if (typeof dashboardModule !== 'undefined') dashboardModule.loadData();
        } else {
            showToast('❌ Erro ao salvar alterações.', 'error');
        }
    }

    filterProperties(term) {
        const select = document.getElementById('propertySelect');
        if (!select) return;

        const normalizedTerm = term.toLowerCase().trim();
        const options = select.options;

        for (let i = 0; i < options.length; i++) {
            const opt = options[i];
            if (opt.value === "") continue;

            const text = opt.textContent.toLowerCase();
            const shouldShow = text.includes(normalizedTerm);
            opt.style.display = shouldShow ? 'block' : 'none';
        }
    }

    updateSidebarStats() {
        if (this.addresses.length === 0) return;

        const total = this.addresses.length;
        let vago = 0;
        let reforma = 0;
        let ocupado = 0;

        this.addresses.forEach(p => {
            const dynamicStatus = this.getDynamicPropertyStatus(p);
            const rawStatus = dynamicStatus.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

            if (rawStatus.includes('VAGO') || rawStatus.includes('DESOCUPADO') || rawStatus.includes('DESOCUPADA')) vago++;
            else if (rawStatus.includes('REFORMA') || rawStatus.includes('AGUARDANDO')) reforma++;
            else ocupado++;
        });

        // Update UI
        const setVal = (id, val) => {
            const el = document.getElementById(id);
            if (el) el.textContent = val;
        };

        setVal('sidebarPropTotal', total);
        setVal('sidebarPropVagos', vago);
        setVal('sidebarPropReforma', reforma);

        const ocupadoPercent = Math.round((ocupado / total) * 100);
        const barOcupados = document.getElementById('sidebarPropOcupadosBar');
        if (barOcupados) barOcupados.style.width = `${ocupadoPercent}%`;

        setVal('sidebarPropOcupadosText', `${ocupadoPercent}% Ocupado`);
    }

    async generateFullReport() {
        if (this.addresses.length === 0) {
            showToast('⚠️ Base de dados vazia.', 'error');
            return;
        }

        showLoading(true);
        try {
            console.log('📄 Gerando Relatório de Inventário...');
            const filename = `Relatorio_Inventario_${new Date().toISOString().split('T')[0]}.pdf`;

            if (typeof propertyPDFGenerator !== 'undefined') {
                await propertyPDFGenerator.downloadReport(this.addresses, filename);
                showToast('✅ Relatório de Inventário gerado!', 'success');
            } else {
                throw new Error('Gerador de PDF de Inventário não carregado');
            }
        } catch (error) {
            console.error('Erro ao gerar relatório:', error);
            showToast('❌ Erro ao gerar relatório.', 'error');
        } finally {
            showLoading(false);
        }
    }
}

const propertyModule = new PropertyModule();
