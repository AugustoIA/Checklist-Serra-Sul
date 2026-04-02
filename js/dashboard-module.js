﻿// Dashboard Module - Statistics and Overview (Versão 5.0 - Inteligência de Dados Total)
if (typeof ChartDataLabels !== 'undefined') {
    Chart.register(ChartDataLabels);
}
class DashboardModule {
    constructor() {
        this.osData = [];
        this.checklistData = [];
        this.addressData = [];
        this.spendingChart = null;
        this.scopeChart = null;
        this.costPerM2Chart = null;
        this.renovationProgressChart = null;
        this.currentScopePeriod = 'mes';
        this.currentOSFilter = 'all';
        this.showAllPending = false; // Estado para recolher/expandir lista de pendências
        this.showAllRecentOS = false; // Estado para recolher/expandir lista de OS recentes
    }

    /**
     * Centralized loading state management (Skeletons vs Overlays)
     */
    showLoading(show) {
        // Global overlay only for first load
        const isFirstLoad = this.osData.length === 0;
        if (show && isFirstLoad) {
            const overlay = document.getElementById('loadingOverlay');
            if (overlay) overlay.classList.remove('hidden');
        } else if (!show) {
            const overlay = document.getElementById('loadingOverlay');
            if (overlay) overlay.classList.add('hidden');
        }

        // Dashboard Skeletons
        const skeletons = document.querySelectorAll('.skeleton-table, .dashboard-stats .loading-text');
        skeletons.forEach(sk => sk.style.display = show ? 'block' : 'none');

        appState.isLoading = show;
    }

    /**
     * Helper robusto para extrair valores (Agora centralizado no GoogleSheetsService)
     */
    getVal(obj, keys) {
        return GoogleSheetsService.getVal(obj, keys);
    }

    /**
     * Converte valores monetários/numéricos de forma robusta (BR e US)
     */
    parseValue(val) {
        if (typeof val === 'number') return val;
        if (!val || typeof val !== 'string' || val.trim() === '') return 0;

        // Remove R$, símbolos de moeda e espaços
        let clean = val.replace(/[R$\s]/g, '').trim();

        // Se o valor tem vírgula e ponto (ex: 1.234,56 ou 1,234.56)
        if (clean.includes(',') && clean.includes('.')) {
            if (clean.indexOf(',') > clean.lastIndexOf('.')) {
                // Formato BR: 1.234,56 -> remove ponto, troca vírgula
                clean = clean.replace(/\./g, '').replace(',', '.');
            } else {
                // Formato US: 1,234.56 -> remove vírgula
                clean = clean.replace(/,/g, '');
            }
        } else if (clean.includes(',')) {
            // Apenas vírgula (ex: 1234,56)
            clean = clean.replace(',', '.');
        }
        // Se tiver apenas ponto ou for puramente numérico, o parseFloat lida corretamente

        return parseFloat(clean) || 0;
    }

    /**
     * Formata IDs ou Números para evitar strings ISO feias
     */
    // Validar se um registro da planilha é real (tem ID ou Número)
    isValidRecord(item, type = 'os') {
        if (!item) return false;
        const idKeys = type === 'os'
            ? ['numeroOS', 'Nº OS', 'N° OS', 'OS', 'osNumber', 'os_number', 'numero_os']
            : ['numeroChecklist', 'Nº Checklist', 'N° Checklist', 'Checklist', 'id', 'ID', 'checklist_id'];

        const val = this.getVal(item, idKeys);

        // Se não tem número/ID, ou se o ID parece ser apenas uma data, OU se for "Q2" (erro de mapeamento da planilha de imóveis)
        if (!val || val === 'S/N' || val.toString().trim() === 'Q2') return false;

        // Se for objeto vazio (só tem protótipos ou chaves null)
        const keys = Object.keys(item).filter(k => item[k] !== null && item[k] !== '');
        return keys.length >= 2; // Pelo menos 2 campos preenchidos para ser considerado dado real
    }

    formatId(val) {
        if (!val) return 'S/N';
        const str = val.toString().trim();

        // Se parece uma data ISO ou timestamp longo (ex: 2024-05-03T...)
        if (str.includes('T') && str.includes('-') && str.length > 15) {
            const date = new Date(str);
            if (!isNaN(date.getTime())) {
                return date.toLocaleDateString('pt-BR');
            }
        }

        // Se for uma data simples YYYY-MM-DD que Google Sheets as vezes manda como ID
        if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
            const parts = str.split('-');
            return `${parts[2]}/${parts[1]}/${parts[0]}`;
        }

        return str;
    }

    init() {
        this.loadData();
        
        // Ouve passivamente por atualizações de dados de qualquer lugar do app
        if (window.AppCore) {
            window.AppCore.events.on('DATA_SYNCED', () => this.refresh());
        }
    }

    async refresh() {
        // showToast('🔄 Atualizando dados...', 'info');
        await this.loadData();
        // showToast('✅ Dados atualizados!', 'success');
    }

    async loadData() {
        this.showLoading(true);
        try {
            const data = await googleSheetsService.fetchAllData();
            this.osData = Array.isArray(data.ordens_servico) ? data.ordens_servico : [];
            this.checklistData = Array.isArray(data.checklists) ? data.checklists : [];

            // Busca endereços para amostragem
            this.addressData = await googleSheetsService.fetchAddresses();

            this.updateSyncBadge(data.isOffline ? 'offline' : 'live');

            // Atualiza timestamp de última atualização
            this.updateLastUpdateTime();
        } catch (error) {
            this.updateSyncBadge('error');
            this.osData = JSON.parse(localStorage.getItem('ordens_servico') || '[]');
            this.checklistData = JSON.parse(localStorage.getItem('checklists') || '[]');
        } finally {
            this.renderScopeChart('mes');
            this.renderWorksTable(); // NOVO: Renderiza tabela de obras
            this.showLoading(false);
            this.updateStats();
        }
    }

    updateLastUpdateTime() {
        const el = document.getElementById('lastUpdateText');
        if (el) {
            const now = new Date();
            const timeStr = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
            const dateStr = now.toLocaleDateString('pt-BR');
            el.textContent = `Última atualização: ${dateStr} às ${timeStr}`;
        }
    }

    updateStats() {
        this.updateOSStats();
        this.updateChecklistStats();
        this.updatePropertyOccupancyStats(); // NEW: Property occupancy stats
        this.updateCostByCompany();
        this.populateAddressHistorySelect();
        this.updateRecentOSList();
        this.updateSpendingChart();
        this.renderScopeChart();
        this.updateGeneralSampling();
        this.updateProgressList();
        this.updateCostPerM2Chart();
        this.updateRenovationProgressChart();
        this.initOSTrackerSelect(); // Inicializar OS Tracker
        this.updateGlobalOSCounters(); // Contadores globais de imóveis
    }

    updatePropertyOccupancyStats() {
        const addresses = this.addressData || [];
        const checklists = this.checklistData || [];
        const ordens = this.osData || [];

        // Estrutura para cada tipo de imóvel (baseado em Coluna A - Complemento)
        const tipos = {
            'Casa AMEC': { total: 0, ocupados: 0, aguardando: 0, emReforma: 0, juridico: 0, escopoReduzido: 0, reformaCompleta: 0 },
            'Imperial': { total: 0, ocupados: 0, aguardando: 0, emReforma: 0, juridico: 0, escopoReduzido: 0, reformaCompleta: 0 },
            'Flat': { total: 0, ocupados: 0, aguardando: 0, emReforma: 0, juridico: 0, escopoReduzido: 0, reformaCompleta: 0 },
            'Apartamento': { total: 0, ocupados: 0, aguardando: 0, emReforma: 0, juridico: 0, escopoReduzido: 0, reformaCompleta: 0 }
        };

        // Helpers internos
        const findField = (obj, patterns) => {
            const keys = Object.keys(obj);
            for (const pattern of patterns) {
                const key = keys.find(k => k.toLowerCase().includes(pattern.toLowerCase()));
                if (key) return (obj[key] || '').toString().toUpperCase();
            }
            return '';
        };

        const getFirstColumn = (obj) => {
            const keys = Object.keys(obj);
            if (keys.length > 0) return (obj[keys[0]] || '').toString().toUpperCase();
            return '';
        };

        // 1. Mapear Checklists Sem OS (Aguardando Reforma)
        const linkedChecklistIds = new Set();
        ordens.forEach(os => {
            const vinculados = GoogleSheetsService.getLinkedChecklistIds(os);
            vinculados.forEach(id => linkedChecklistIds.add(id));
        });

        const checklistsAguardando = checklists.filter(ck => {
            if (!this.isValidRecord(ck, 'checklist')) return false;
            return !linkedChecklistIds.has(GoogleSheetsService.normalizeId(ck.id || ck.ID));
        });

        // 2. Mapear Unidades em OS Ativas (Em Reforma)
        const activeOSs = ordens.filter(os => {
            if (!this.isValidRecord(os, 'os')) return false;
            const status = this.determineStatus(os);
            return status === 'pendente' || status === 'andamento';
        });

        // Classifica cada endereço base (Total e Jurídico fixos da base de imóveis)
        addresses.forEach(addr => {
            let tipoRaw = findField(addr, ['complemento', 'tipo', 'modelo']);
            if (!tipoRaw) tipoRaw = getFirstColumn(addr);

            const situacao = findField(addr, ['situacao', 'situação', 'status', 'ocupacao', 'ocupação']);
            const complemento = (addr.Complemento || addr.complemento || getFirstColumn(addr)).toUpperCase();

            // Determina o tipo
            let tipoKey = 'Casa AMEC';
            if (tipoRaw.includes('IMPERIAL')) tipoKey = 'Imperial';
            else if (tipoRaw.includes('FLAT')) tipoKey = 'Flat';
            else if (tipoRaw.includes('APARTAMENTO') || tipoRaw.includes('APT')) tipoKey = 'Apartamento';
            else if (tipoRaw.includes('AMEC')) tipoKey = 'Casa AMEC';

            tipos[tipoKey].total++;

            // Mapeia Jurídico (da base de imóveis)
            if (situacao.includes('JURID') || situacao.includes('LEGAL')) {
                tipos[tipoKey].juridico++;
            }
        });

        // 3. Preencher Dinamicamente Aguardando (Checklists Sem OS)
        checklistsAguardando.forEach(ck => {
            const complemento = (this.getVal(ck, ['complemento', 'Localizacao', 'Local']) || '').toUpperCase();
            const modelo = (this.getVal(ck, ['modelo', 'Modelo']) || '').toUpperCase();

            let tipoKey = 'Casa AMEC';
            if (complemento.includes('IMPERIAL')) tipoKey = 'Imperial';
            else if (complemento.includes('FLAT')) tipoKey = 'Flat';
            else if (complemento.includes('APARTAMENTO') || complemento.includes('APT')) tipoKey = 'Apartamento';
            else if (modelo.includes('IMPERIAL')) tipoKey = 'Imperial';
            else if (modelo.includes('FLAT')) tipoKey = 'Flat';
            else if (modelo.includes('APARTAMENTO')) tipoKey = 'Apartamento';

            tipos[tipoKey].aguardando++;
        });

        // 4. Preencher Dinamicamente Em Reforma (Unidades em OS Ativa)
        activeOSs.forEach(os => {
            const unitsCount = this.countImoveisInOS(os);
            const complemento = (this.getVal(os, ['complemento', 'Localizacao', 'Local']) || '').toUpperCase();

            let tipoKey = 'Casa AMEC';
            if (complemento.includes('IMPERIAL')) tipoKey = 'Imperial';
            else if (complemento.includes('FLAT')) tipoKey = 'Flat';
            else if (complemento.includes('APARTAMENTO') || complemento.includes('APT')) tipoKey = 'Apartamento';

            tipos[tipoKey].emReforma += unitsCount;
        });

        // 5. Calcular Ocupados como saldo
        Object.keys(tipos).forEach(k => {
            // Ocupado = Total - Jurídico - Aguardando - Em Reforma
            // Se o cálculo der negativo (dados inconsistentes), garantimos no mínimo 0
            tipos[k].ocupados = Math.max(0, tipos[k].total - tipos[k].juridico - tipos[k].aguardando - tipos[k].emReforma);
        });

        // Renderiza a tabela
        const container = document.getElementById('propertyStatsTable');
        if (!container) return;

        const headers = ['Tipo', 'Total', 'Taxa de Ocupação', 'Aguardando', 'Em Reforma', 'Jurídico'];

        let html = `
        <table class="property-stats-table">
            <thead>
                <tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr>
            </thead>
            <tbody>
        `;

        let grandTotal = { total: 0, ocupados: 0, aguardando: 0, emReforma: 0, juridico: 0, escopoReduzido: 0, reformaCompleta: 0 };

        Object.entries(tipos).forEach(([tipo, data]) => {
            if (data.total > 0) {
                const percOcupacao = Math.round((data.ocupados / data.total) * 100) || 0;

                html += `
                <tr>
                    <td><strong>${tipo}</strong></td>
                    <td class="text-primary">${data.total}</td>
                    <td>
                        <div class="stat-bar-container">
                            <div class="stat-bar-wrapper">
                                <div class="stat-bar-fill success" style="width: ${percOcupacao}%"></div>
                            </div>
                            <span class="stat-percent">${percOcupacao}%</span>
                            <span class="text-success" style="font-size: 0.8rem; margin-left: 5px">(${data.ocupados})</span>
                        </div>
                    </td>
                    <td class="text-warning">${data.aguardando}</td>
                    <td class="text-info">${data.emReforma}</td>
                    <td class="text-danger">${data.juridico}</td>
                </tr>`;

                grandTotal.total += data.total;
                grandTotal.ocupados += data.ocupados;
                grandTotal.aguardando += data.aguardando;
                grandTotal.emReforma += data.emReforma;
                grandTotal.juridico += data.juridico;
            }
        });

        const finalPerc = Math.round((grandTotal.ocupados / grandTotal.total) * 100) || 0;

        html += `
            <tr class="total-row">
                <td><strong>TOTAL GERAL</strong></td>
                <td class="text-primary"><strong>${grandTotal.total}</strong></td>
                <td>
                    <div class="stat-bar-container">
                        <div class="stat-bar-wrapper">
                            <div class="stat-bar-fill primary" style="width: ${finalPerc}%"></div>
                        </div>
                        <span class="stat-percent">${finalPerc}%</span>
                        <span class="text-primary" style="font-size: 0.8rem; margin-left: 5px">(${grandTotal.ocupados})</span>
                    </div>
                </td>
                <td class="text-warning"><strong>${grandTotal.aguardando}</strong></td>
                <td class="text-info"><strong>${grandTotal.emReforma}</strong></td>
                <td class="text-danger"><strong>${grandTotal.juridico}</strong></td>
            </tr>
            </tbody>
        </table>`;

        container.innerHTML = html;
    }

    // --- GRÁFICO: LÓGICA DE DETECÇÃO ABSOLUTA ---
    // --- GRÁFICO: GASTOS POR MODELO DO IMÓVEL ---
    updateSpendingChart() {
        const canvas = document.getElementById('spendingChart');
        if (!canvas) return;

        const spendingByModel = {};

        // Inicializa com zero para os modelos conhecidos
        const models = typeof MODELO_OPTIONS !== 'undefined' ? MODELO_OPTIONS.map(m => m.value) : ['MILÃO', 'VERONA', 'NÁPOLES', 'NÁPOLES PLUS', 'APARTAMENTOS', 'IMPERIAL'];
        models.forEach(m => spendingByModel[m] = 0);
        spendingByModel['OUTROS'] = 0;

        // Processar OS
        this.osData.forEach(os => {
            // Captura de Valor - Robustez Aumentada
            const rawVal = os.valorOS || os['Valor (R$)'] || os['Valor'] || os['Preço'] || os['valor'] || 0;
            const val = this.parseValue(rawVal);

            if (val <= 0) return;

            // --- LÓGICA DE UNIDADES (Checklists Vinculados) ---
            const checklistIds = GoogleSheetsService.getLinkedChecklistIds(os);

            if (checklistIds.length > 0) {
                // Distribui o valor entre as unidades vinculadas
                const valorPorUnidade = val / checklistIds.length;

                checklistIds.forEach(bhId => {
                    const idBusca = String(bhId).trim();
                    const ck = this.checklistData.find(c => {
                        const cId = c.id || c.ID || c.numeroChecklist || c['Nº Checklist'];
                        const cIdNorm = GoogleSheetsService.normalizeId(cId);
                        return cIdNorm === idBusca;
                    });

                    let model = 'OUTROS';
                    if (ck) {
                        const rawModel = (ck.modelo || ck.Modelo || ck['Local do Imóvel'] || '').toUpperCase().trim();
                        // Tenta encontrar correspondência exata ou parcial nos modelos conhecidos
                        const foundModel = models.find(m => rawModel === m || rawModel.includes(m));
                        if (foundModel) model = foundModel;
                        else {
                            // Tenta mapeamentos comuns
                            if (rawModel.includes('AMEC')) model = 'MILÃO'; // Exemplo ou 'CASA AMEC' se o usuário preferir, mas vou usar os novos modelos
                            else if (rawModel.includes('IMPERIAL')) model = 'IMPERIAL';
                            else if (rawModel.includes('APT') || rawModel.includes('APARTAMENTO')) model = 'APARTAMENTOS';
                        }
                    }
                    else {
                        // Fallback se checklist não encontrado mas ID existe: tenta usar dados da OS se disponíveis
                        const osModel = (os.modelo || os.Modelo || '').toUpperCase();
                        const foundModel = models.find(m => osModel === m || osModel.includes(m));
                        if (foundModel) model = foundModel;
                    }

                    spendingByModel[model] = (spendingByModel[model] || 0) + valorPorUnidade;
                });
            } else {
                // --- FALLBACK: Sem Checklists Vinculados ---
                // Tenta descobrir o modelo pela OS diretamente
                let model = 'OUTROS';
                const osString = JSON.stringify(os).toUpperCase();

                // Busca por Palavra-Chave nos Modelos
                const foundModel = models.find(m => osString.includes(m));
                if (foundModel) model = foundModel;
                else {
                    if (osString.includes('AMEC')) model = 'MILÃO'; // Assumption: Casa AMEC usually maps to one of the new models? Or keep as OUTROS/AMEC? 
                    // User's previous list had "Casa AMEC" but new list has specific italian names. 
                    // I will try to map "AMEC" to "MILÃO" or "VERONA" if possible, but without data dictionary it's hard.
                    // IMPORTANT: The user REPLACED "Casa AMEC" with "MILÃO/VERONA/NÁPOLES".
                    // So I should probably leave it as OUTROS if I can't be sure, OR map based on what I see in data.
                    // For now, if strictly "IMPERIAL" -> "IMPERIAL".
                    if (osString.includes('IMPERIAL')) model = 'IMPERIAL';
                    else if (osString.includes('APT') || osString.includes('APARTAMENTO')) model = 'APARTAMENTOS';
                }

                spendingByModel[model] = (spendingByModel[model] || 0) + val;
            }
        });

        // Remover chaves com valor 0 para limpar o gráfico
        Object.keys(spendingByModel).forEach(k => {
            if (spendingByModel[k] === 0) delete spendingByModel[k];
        });

        const labels = Object.keys(spendingByModel);
        if (labels.length === 0) return;

        if (this.spendingChart) this.spendingChart.destroy();

        // Criar gradiente premium
        const ctx = canvas.getContext('2d');
        const gradient = ctx.createLinearGradient(0, 0, 0, 400);
        gradient.addColorStop(0, 'rgba(0, 120, 212, 0.8)');
        gradient.addColorStop(1, 'rgba(0, 120, 212, 0.2)');

        this.spendingChart = new Chart(canvas, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Investimento R$',
                    data: Object.values(spendingByModel),
                    backgroundColor: 'rgba(0, 120, 212, 0.7)',
                    borderColor: '#0078d4',
                    borderWidth: 1,
                    borderRadius: 6,
                    maxBarThickness: 40,
                    hoverBackgroundColor: '#0078d4'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: {
                    duration: 1500,
                    easing: 'easeOutQuart'
                },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: 'rgba(255, 255, 255, 0.95)',
                        titleColor: '#323130',
                        bodyColor: '#323130',
                        borderColor: '#edebe9',
                        borderWidth: 1,
                        padding: 12,
                        cornerRadius: 8,
                        displayColors: false,
                        callbacks: {
                            label: (ctx) => ' R$ ' + ctx.raw.toLocaleString('pt-BR', { minimumFractionDigits: 2 })
                        }
                    },
                    datalabels: {
                        anchor: 'end',
                        align: 'top',
                        offset: 4,
                        color: '#323130',
                        font: {
                            weight: 'bold',
                            size: 11
                        },
                        formatter: (value) => 'R$ ' + (value >= 1000 ? Math.round(value / 1000) + 'k' : value.toLocaleString('pt-BR'))
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: {
                            display: true,
                            color: 'rgba(0, 0, 0, 0.05)',
                            drawBorder: false
                        },
                        ticks: {
                            color: '#605e5c',
                            font: { size: 10 },
                            callback: (v) => v >= 1000 ? (v / 1000) + 'k' : v
                        }
                    },
                    x: {
                        grid: { display: false },
                        ticks: {
                            color: '#605e5c',
                            font: { size: 11, weight: '600' }
                        }
                    }
                }
            }
        });
    }

    // --- PAINEL DE ACOMPANHAMENTO DE OBRAS (POR IMÓVEL) ---
    renderWorksTable() {
        const tbody = document.getElementById('worksTableBody');
        if (!tbody) return;
        tbody.innerHTML = '';

        const addresses = this.addressData || [];
        const checklists = this.checklistData || [];
        const ordens = this.osData || [];

        // Helper para buscar campo robusto
        const findField = (obj, patterns) => {
            if (!obj) return '';
            const keys = Object.keys(obj);
            for (const p of patterns) {
                const key = keys.find(k => k.toLowerCase().includes(p.toLowerCase()));
                if (key && obj[key]) return obj[key].toString().trim();
            }
            return '';
        };

        // 1. Mapear OS por complemento
        const osByComplemento = {};
        ordens.forEach(os => {
            // Tenta extrair complementos via Checklist Vinculado, complemento comma-split, ou unidadeDetails
            let comps = [];

            // Estratégia 1: unidadeDetails -> buscar complemento via checklistId
            let details = os.unidadeDetails || os['unidadeDetails'];
            if (typeof details === 'string' && details.startsWith('[')) {
                try { details = JSON.parse(details); } catch (e) { details = []; }
            }
            if (Array.isArray(details) && details.length > 0) {
                details.forEach(d => {
                    const clId = d.checklistId || d.checklist_id || '';
                    if (clId) {
                        const cl = checklists.find(c => {
                            const cId = (c.numeroChecklist || c['Nº Checklist'] || c.id || c.ID || '').toString();
                            return cId === clId.toString();
                        });
                        if (cl) {
                            const comp = (cl.complemento || cl.Complemento || cl['Complemento'] || '').toString().trim().toUpperCase();
                            if (comp) comps.push(comp);
                        }
                    }
                });
            }

            // Estratégia 2: Complemento da OS (comma-separated)
            if (comps.length === 0) {
                const comp = (os.complemento || os.Complemento || os.complementoOS || os['Complemento'] || os['Localizacao'] || '').toString().trim();
                if (comp) {
                    const parts = comp.split(',').map(s => s.trim().toUpperCase()).filter(s => s);
                    comps = parts;
                }
            }

            comps.forEach(comp => {
                if (!osByComplemento[comp]) osByComplemento[comp] = [];
                osByComplemento[comp].push(os);
            });
        });

        // 2. Mapear checklists por complemento
        const ckByComplemento = {};
        checklists.forEach(ck => {
            const comp = (ck.complemento || ck.Complemento || ck['Complemento'] || '').toString().trim().toUpperCase();
            if (!comp) return;
            if (!ckByComplemento[comp]) ckByComplemento[comp] = [];
            ckByComplemento[comp].push(ck);
        });

        // 3. Iterar por endereços e montar linhas
        const rows = [];
        addresses.forEach(addr => {
            const complemento = findField(addr, ['complemento', 'Complemento']) || (Object.values(addr)[0] || '').toString().trim();
            if (!complemento) return;
            const compKey = complemento.toUpperCase();

            // Situação do imóvel
            const situacaoRaw = findField(addr, ['situacao', 'situação', 'status', 'ocupacao', 'ocupação']).toUpperCase();
            let situacao = 'DESOCUPADO'; // Default
            if (situacaoRaw.includes('OCUPAD')) situacao = 'OCUPADO';
            else if (situacaoRaw.includes('REFORMA') || situacaoRaw.includes('ANDAMENTO')) situacao = 'EM REFORMA';
            else if (situacaoRaw.includes('AGUARD') || situacaoRaw.includes('PENDENT')) situacao = 'AGUARDANDO';
            else if (situacaoRaw.includes('JURID') || situacaoRaw.includes('LEGAL')) situacao = 'JURÍDICO';
            else if (situacaoRaw.includes('AFAST')) situacao = 'AFASTADO';

            // Modelo
            const modelo = findField(addr, ['modelo', 'tipo', 'Modelo']) || '-';

            // OS vinculada (mais recente)
            const linkedOS = osByComplemento[compKey] || [];
            let osNum = '-';
            let empresa = '-';
            let valor = 0;
            let osStatus = '';
            if (linkedOS.length > 0) {
                const latestOS = linkedOS[linkedOS.length - 1];
                osNum = latestOS.numeroOS || latestOS['Nº OS'] || '-';
                empresa = latestOS.empresaExecutora || latestOS['Empresa Executora'] || '-';
                const rawVal = this.getVal(latestOS, ['valorOS', 'Valor', 'Valor (R$)', 'valor']);
                valor = this.parseValue(rawVal);
                osStatus = this.determineStatus(latestOS);
            }
            const valFmt = valor > 0 ? valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : '-';

            // Checklist vinculado (mais recente)
            const linkedCK = ckByComplemento[compKey] || [];
            let ckNum = '-';
            let progress = 0;
            if (linkedCK.length > 0) {
                const latestCK = linkedCK[linkedCK.length - 1];
                ckNum = latestCK.numeroChecklist || latestCK['Nº Checklist'] || latestCK.id || '-';

                // Calcular progresso
                let total = 0, done = 0;
                let items = [];
                if (latestCK.Itens_JSON) {
                    try { items = JSON.parse(latestCK.Itens_JSON); } catch (e) { }
                } else if (latestCK.itens && Array.isArray(latestCK.itens)) {
                    items = latestCK.itens;
                }
                if (items.length > 0) {
                    items.forEach(cat => {
                        if (cat.itens) {
                            cat.itens.forEach(item => {
                                total++;
                                if (item.status && item.status !== '') done++;
                            });
                        }
                    });
                }
                progress = total > 0 ? Math.round((done / total) * 100) : 0;
            }

            // Situação filtro key
            let filterKey = 'desocupado';
            if (situacao === 'OCUPADO') filterKey = 'ocupado';
            else if (situacao === 'EM REFORMA') filterKey = 'reforma';
            else if (situacao === 'AGUARDANDO') filterKey = 'aguardando';
            else if (situacao === 'JURÍDICO') filterKey = 'juridico';
            else if (situacao === 'AFASTADO') filterKey = 'juridico';

            rows.push({
                complemento,
                modelo,
                situacao,
                filterKey,
                osNum,
                ckNum,
                empresa,
                valFmt,
                progress,
                osStatus
            });
        });

        // Ordenar: Em Reforma primeiro, depois Aguardando, depois o resto
        const order = { 'EM REFORMA': 0, 'AGUARDANDO': 1, 'DESOCUPADO': 2, 'OCUPADO': 3, 'JURÍDICO': 4, 'AFASTADO': 5 };
        rows.sort((a, b) => (order[a.situacao] || 9) - (order[b.situacao] || 9));

        // Salvar para filtros
        this.currentWorksRows = rows;
        this.currentWorksFilter = 'all';

        // Renderizar contadores
        this.renderWorksCounters(rows);

        // Renderizar tabela
        this.renderWorksRows(rows);
    }

    renderWorksCounters(rows) {
        const container = document.getElementById('worksCounters');
        if (!container) return;

        const counts = { total: rows.length, reforma: 0, aguardando: 0, ocupado: 0, desocupado: 0, juridico: 0 };
        rows.forEach(r => { counts[r.filterKey] = (counts[r.filterKey] || 0) + 1; });

        const badges = [
            { key: 'total', label: 'Total', icon: '📋', color: '#6366f1' },
            { key: 'reforma', label: 'Em Reforma', icon: '🔧', color: '#3b82f6' },
            { key: 'aguardando', label: 'Aguardando', icon: '⏳', color: '#f59e0b' },
            { key: 'ocupado', label: 'Ocupados', icon: '🔒', color: '#10b981' },
            { key: 'desocupado', label: 'Desocupados', icon: '🔓', color: '#ef4444' },
            { key: 'juridico', label: 'Jurídico', icon: '⚖️', color: '#6b7280' }
        ];

        container.innerHTML = badges.map(b => `
            <span style="background: ${b.color}15; color: ${b.color}; padding: 4px 12px; border-radius: 20px; font-size: 0.8rem; font-weight: 600; border: 1px solid ${b.color}30;">
                ${b.icon} ${counts[b.key] || 0} ${b.label}
            </span>
        `).join('');
    }

    renderWorksRows(rows) {
        const tbody = document.getElementById('worksTableBody');
        if (!tbody) return;

        if (rows.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8" style="text-align:center; padding:20px; color:#999;">Nenhum imóvel encontrado</td></tr>';
            return;
        }
        
        // Renderização Otimizada para evitar Reflow (Travamento visual)
        const fragment = document.createDocumentFragment();

        rows.forEach(row => {
            const tr = document.createElement('tr');

            // Situação badge
            const situacaoConfig = {
                'EM REFORMA': { class: 'status-progress', label: '🔧 Em Reforma', bg: '#dbeafe', color: '#1e40af' },
                'AGUARDANDO': { class: 'status-pending', label: '⏳ Aguardando', bg: '#fef3c7', color: '#92400e' },
                'OCUPADO': { class: 'status-done', label: '🔒 Ocupado', bg: '#d1fae5', color: '#065f46' },
                'DESOCUPADO': { class: 'status-pending', label: '🔓 Desocupado', bg: '#fee2e2', color: '#991b1b' },
                'JURÍDICO': { class: 'status-pending', label: '⚖️ Jurídico', bg: '#f3f4f6', color: '#374151' },
                'AFASTADO': { class: 'status-pending', label: '🚪 Afastado', bg: '#f3f4f6', color: '#374151' }
            };
            const sit = situacaoConfig[row.situacao] || situacaoConfig['DESOCUPADO'];
            const sitBadge = `<span style="background:${sit.bg}; color:${sit.color}; padding:3px 10px; border-radius:12px; font-size:0.75rem; font-weight:600; white-space:nowrap;">${sit.label}</span>`;

            // Progress bar
            let progColor = '#3b82f6';
            if (row.progress === 100) progColor = '#10b981';
            else if (row.progress < 20) progColor = '#ef4444';

            const progressBar = row.progress > 0 ? `
                <div class="d-flex align-items-center gap-2">
                    <div class="progress flex-grow-1" style="height: 6px;">
                        <div class="progress-bar" role="progressbar" style="width: ${row.progress}%; background-color: ${progColor};"></div>
                    </div>
                    <span class="small fw-bold">${row.progress}%</span>
                </div>
            ` : '<span style="color:#ccc; font-size:0.8rem;">—</span>';

            tr.innerHTML = `
                <td><div class="fw-bold text-dark">${row.complemento}</div></td>
                <td>${row.modelo}</td>
                <td>${sitBadge}</td>
                <td>${row.osNum}</td>
                <td><span class="badge-checklist">${row.ckNum}</span></td>
                <td>${row.empresa}</td>
                <td class="font-monospace">${row.valFmt}</td>
                <td>${progressBar}</td>
            `;
            fragment.appendChild(tr);
        });
        
        // Renderiza no próximo Frame de animação do navegador (Suave)
        requestAnimationFrame(() => {
            tbody.innerHTML = '';
            tbody.appendChild(fragment);
        });
    }

    filterWorksByStatus(status) {
        this.currentWorksFilter = status;

        // Update active button
        const container = document.querySelector('.works-filters');
        if (container) {
            container.querySelectorAll('.filter-btn').forEach(btn => {
                btn.classList.toggle('active', btn.dataset.filter === status);
            });
        }

        this.filterWorksTable();
    }

    filterWorksTable() {
        const term = (document.getElementById('worksSearch')?.value || '').toLowerCase();
        const statusFilter = this.currentWorksFilter || 'all';

        if (!this.currentWorksRows) return;

        const filtered = this.currentWorksRows.filter(row => {
            // Status filter
            if (statusFilter !== 'all' && row.filterKey !== statusFilter) return false;

            // Text search
            if (term) {
                const text = `${row.complemento} ${row.osNum} ${row.ckNum} ${row.empresa} ${row.modelo} ${row.situacao}`.toLowerCase();
                if (!text.includes(term)) return false;
            }

            return true;
        });

        this.renderWorksRows(filtered);
    }

    // --- GRÁFICO: TIPOS DE ESCOPO ---
    changeScopePeriod(period) {
        this.currentScopePeriod = period;
        document.querySelectorAll('.btn-filter').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.period === period);
        });
        this.renderScopeChart();
    }

    renderScopeChart() {
        const canvas = document.getElementById('scopeChart');
        if (!canvas) return;

        const now = new Date();
        const startOfWeek = new Date(now.setDate(now.getDate() - now.getDay()));
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const startOfYear = new Date(now.getFullYear(), 0, 1);

        const scopeData = {
            'REFORMA COMPLETA': { count: 0, value: 0 },
            'ESCOPO REDUZIDO': { count: 0, value: 0 },
            'MANUTENÇÃO': { count: 0, value: 0 }
        };

        this.osData.forEach(os => {
            const date = new Date(os.dataAbertura || os['Data Abertura'] || 0);
            if (isNaN(date.getTime())) return;

            // Filtro Temporal
            if (this.currentScopePeriod === 'mes' && date < startOfMonth) return;
            if (this.currentScopePeriod === 'ano' && date < startOfYear) return;

            // Buscar valor da OS
            const valorRaw = os.Valor || os.valorOS || os['Valor'] || os['Valor (R$)'] || 0;
            const valorTotalOS = typeof valorRaw === 'string' ? (parseFloat(valorRaw.replace(/[^\d,]/g, '').replace(',', '.')) || 0) : (parseFloat(valorRaw) || 0);

            // --- LÓGICA DE UNIDADES (Checklists Vinculados) ---
            const checklistIds = GoogleSheetsService.getLinkedChecklistIds(os);

            if (checklistIds.length > 0) {
                // Se tem checklists vinculados, distribui o valor e conta por unidade
                const valorPorUnidade = valorTotalOS / checklistIds.length;

                checklistIds.forEach(bhId => {
                    // Normaliza ID para busca
                    const idBusca = String(bhId).trim();
                    const ck = this.checklistData.find(c => {
                        const cId = c.id || c.ID || c.numeroChecklist || c['Nº Checklist'];
                        // Normaliza ID do checklist para comparação robusta
                        const cIdNorm = GoogleSheetsService.normalizeId(cId);
                        return cIdNorm === idBusca;
                    });

                    let scope = 'MANUTENÇÃO'; // Default
                    if (ck) {
                        const rawScope = (ck.tipoEscopo || ck['Tipo Escopo'] || ck.tipo_escopo || '').toUpperCase();
                        if (rawScope.includes('REFORMA') && rawScope.includes('COMPLETA')) scope = 'REFORMA COMPLETA';
                        else if (rawScope.includes('REDUZ')) scope = 'ESCOPO REDUZIDO';
                        else if (rawScope.includes('MANUT')) scope = 'MANUTENÇÃO';
                    }
                    // Se não achou checklist (ID antigo?), tenta usar o escopo da OS como fallback para essa unidade
                    else {
                        const osScope = (os.tipoEscopo || os['Tipo de Escopo'] || '').toUpperCase();
                        if (osScope.includes('REFORMA') && osScope.includes('COMPLETA')) scope = 'REFORMA COMPLETA';
                        else if (osScope.includes('REDUZ')) scope = 'ESCOPO REDUZIDO';
                        else scope = 'MANUTENÇÃO';
                    }

                    scopeData[scope].count++;
                    scopeData[scope].value += valorPorUnidade;
                });

            } else {
                // --- LÓGICA DE FALLBACK (Sem Checklists) ---
                // Usa o escopo da OS inteira como 1 unidade
                let scope = 'MANUTENÇÃO';
                const rawScope = (os.tipoEscopo || os['Tipo de Escopo'] || '').toUpperCase();

                if (rawScope.includes('REFORMA') && rawScope.includes('COMPLETA')) scope = 'REFORMA COMPLETA';
                else if (rawScope.includes('REDUZ')) scope = 'ESCOPO REDUZIDO';
                else if (rawScope.includes('MANUT')) scope = 'MANUTENÇÃO';

                scopeData[scope].count++;
                scopeData[scope].value += valorTotalOS;
            }
        });

        // Criar cards visuais premium
        const cardsContainer = document.getElementById('scopeStatsCards');
        if (cardsContainer) {
            const colors = ['#0078d4', '#ffb900', '#107c10'];
            const keys = Object.keys(scopeData);

            // Calculate total count for percentage calculation
            const totalCount = Object.values(scopeData).reduce((sum, d) => sum + d.count, 0);

            cardsContainer.innerHTML = keys.map((key, index) => {
                const { count, value } = scopeData[key];
                const valorFormatado = value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
                const percentage = totalCount > 0
                    ? Math.round((count / totalCount) * 100)
                    : 0;

                return `
                    <div class="scope-stat-card" style="border-left: 4px solid ${colors[index]}">
                        <div class="scope-card-content">
                            <div class="scope-card-title">${key}</div>
                            <div class="scope-card-count">${count} Unidades</div>
                            <div class="scope-card-value">${valorFormatado}</div>
                            <div class="scope-card-percentage">${percentage}% do total</div>
                        </div>
                    </div>
                `;
            }).join('');
        }

        // Criar labels simplificadas para o gráfico (sem informações, apenas nomes)
        const labels = Object.keys(scopeData);
        const data = Object.values(scopeData).map(d => d.count);

        if (this.scopeChart) this.scopeChart.destroy();

        this.scopeChart = new Chart(canvas, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: ['#0078d4', '#ffb900', '#107c10'],
                    borderWidth: 0,
                    hoverOffset: 10
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: { display: false }, // Remover legenda (informações estão nos cards)
                    tooltip: {
                        enabled: false // Remover tooltip (informações estão nos cards)
                    }
                },
                cutout: '70%',
                animation: false // High performance
            }
        });
    }

    // --- GRÁFICO: CUSTO POR M² ---
    updateCostPerM2Chart() {
        const canvas = document.getElementById('costPerM2Chart');
        if (!canvas) return;

        const costByProperty = {};

        this.osData.forEach(os => {
            const addr = googleSheetsService.getComplementoValue(os);
            if (!addr) return;

            const val = this.parseValue(os.valorOS || os['Valor (R$)'] || os['Valor'] || 0);
            if (val <= 0) return;

            if (!costByProperty[addr]) {
                const prop = this.addressData.find(p => googleSheetsService.getComplementoValue(p) === addr);
                let area = 0;
                if (prop) {
                    const aluguel = this.parseValue(prop['Valor do Aluguel mensal'] || 0);
                    const valorM2 = this.parseValue(prop['Valor p/ m2'] || 0);
                    if (valorM2 > 0) area = aluguel / valorM2;
                }
                costByProperty[addr] = { totalCost: 0, area: area };
            }
            costByProperty[addr].totalCost += val;
        });

        const labels = [];
        const data = [];
        Object.entries(costByProperty)
            .filter(([_, info]) => info.area > 0)
            .sort((a, b) => (b[1].totalCost / b[1].area) - (a[1].totalCost / a[1].area))
            .slice(0, 10)
            .forEach(([addr, info]) => {
                labels.push(addr);
                data.push(Math.round(info.totalCost / info.area));
            });

        if (labels.length === 0) return;

        if (this.costPerM2Chart) this.costPerM2Chart.destroy();

        const ctx = canvas.getContext('2d');
        const gradient = ctx.createLinearGradient(0, 0, 400, 0);
        gradient.addColorStop(0, 'rgba(231, 76, 60, 0.8)');
        gradient.addColorStop(1, 'rgba(231, 76, 60, 0.3)');

        this.costPerM2Chart = new Chart(canvas, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Custo R$/m²',
                    data: data,
                    backgroundColor: gradient,
                    borderColor: '#e74c3c',
                    borderWidth: 1.5,
                    borderRadius: 5
                }]
            },
            options: {
                indexAxis: 'y',
                responsive: true,
                maintainAspectRatio: false,
                animation: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => ` R$ ${ctx.raw.toLocaleString('pt-BR')}/m²`
                        }
                    },
                    datalabels: {
                        anchor: 'end',
                        align: 'right',
                        color: '#e74c3c',
                        font: { weight: 'bold', size: 10 },
                        formatter: (val) => `R$ ${val}`
                    }
                },
                scales: {
                    x: {
                        beginAtZero: true,
                        grid: { display: false },
                        ticks: { font: { size: 10 } }
                    },
                    y: {
                        grid: { display: false },
                        ticks: { font: { size: 10 } }
                    }
                }
            }
        });
    }

    // --- GRÁFICO: EVOLUÇÃO DA OBRA ---
    updateRenovationProgressChart() {
        const canvas = document.getElementById('renovationProgressChart');
        if (!canvas) return;

        const activeOS = this.osData
            .filter(os => {
                const s = this.determineStatus(os);
                return s === 'andamento';
            })
            .map(os => {
                // Ensure itensServico is an array
                let itens = os.itensServico || os['Itens_Serviço'] || [];
                if (typeof itens === 'string') {
                    try { itens = JSON.parse(itens); } catch (e) { itens = []; }
                }
                const total = itens.length;
                const concluídos = itens.filter(it => it.concluido === true || it.concluido === 'true' || it.concluido === 'SIM').length;
                const percent = total > 0 ? Math.round((concluídos / total) * 100) : 0;
                return {
                    label: `${os.numeroOS || 'OS'} - ${googleSheetsService.getComplementoValue(os)}`,
                    value: percent
                };
            })
            .sort((a, b) => b.value - a.value)
            .slice(0, 8);

        if (activeOS.length === 0) {
            return;
        }

        if (this.renovationProgressChart) this.renovationProgressChart.destroy();

        this.renovationProgressChart = new Chart(canvas, {
            type: 'bar',
            data: {
                labels: activeOS.map(o => o.label),
                datasets: [{
                    label: 'Progresso %',
                    data: activeOS.map(o => o.value),
                    backgroundColor: activeOS.map(o => {
                        if (o.value > 80) return '#107c10';
                        if (o.value > 40) return '#0078d4';
                        return '#ffb900';
                    }),
                    borderRadius: 10,
                    barThickness: 12
                }]
            },
            options: {
                indexAxis: 'y',
                responsive: true,
                maintainAspectRatio: false,
                animation: false,
                plugins: {
                    legend: { display: false },
                    datalabels: {
                        anchor: 'end',
                        align: 'right',
                        formatter: (val) => `${val}%`,
                        color: '#323130',
                        font: { weight: '600', size: 10 }
                    }
                },
                scales: {
                    x: { max: 100, beginAtZero: true, grid: { display: false } },
                    y: { grid: { display: false }, ticks: { font: { size: 10 } } }
                }
            }
        });
    }

    // --- AMOSTRAGEM GERAL DE IMÓVEIS ---
    updateGeneralSampling() {
        const stats = {
            amec: { desocupado: 0, ocupado: 0, reforma: 0, aguardando: 0, juridico: 0, afastado: 0, total: 0, lists: { DESOCUPADO: [], OCUPADO: [], REFORMA: [], AGUARDANDO: [], JURIDICO: [], AFASTADO: [] } },
            apt: { desocupado: 0, ocupado: 0, reforma: 0, aguardando: 0, juridico: 0, afastado: 0, total: 0, lists: { DESOCUPADO: [], OCUPADO: [], REFORMA: [], AGUARDANDO: [], JURIDICO: [], AFASTADO: [] } },
            imp: { desocupado: 0, ocupado: 0, reforma: 0, aguardando: 0, juridico: 0, afastado: 0, total: 0, lists: { DESOCUPADO: [], OCUPADO: [], REFORMA: [], AGUARDANDO: [], JURIDICO: [], AFASTADO: [] } },
            flat: { desocupado: 0, ocupado: 0, reforma: 0, aguardando: 0, juridico: 0, afastado: 0, total: 0, lists: { DESOCUPADO: [], OCUPADO: [], REFORMA: [], AGUARDANDO: [], JURIDICO: [], AFASTADO: [] } }
        };

        // Identificar endereços em reforma via OS (Status 'andamento' ou 'pendente')
        const emReforma = new Set();
        this.osData.forEach(os => {
            const status = this.determineStatus(os);
            if (status !== 'finalizada') {
                const addr = this.getVal(os, ['complemento', 'Localizacao', 'complementoOS', 'Localização', 'Complemento', 'Local', 'Endereço', 'Endereco']).toString().toLowerCase().trim();
                if (addr) emReforma.add(addr);
            }
        });

        this.addressData.forEach(item => {
            if (!item) return;
            const addrStr = this.getVal(item, ['Complemento', 'complemento', 'Localização', 'Localizacao', 'Local', 'Endereço', 'Endereco']).toString().toUpperCase();
            if (!addrStr) return;
            const tipoImovel = this.getVal(item, ['Tipo de Imóvel', 'tipoImovel', 'Tipo', 'Modelo']).toString().toUpperCase();

            let cat = 'amec';
            const isApt = addrStr.includes('APT') ||
                addrStr.includes('APARTAMENTO') ||
                tipoImovel.includes('APARTAMENTO') ||
                tipoImovel.includes('APT');

            if (addrStr.includes('FLAT') || tipoImovel.includes('FLAT')) {
                cat = 'flat';
            } else if (isApt) {
                cat = 'apt';
            } else if (tipoImovel.includes('IMPERIAL') || addrStr.includes('IMP')) {
                cat = 'imp';
            } else {
                cat = 'amec';
            }

            const normAddr = addrStr.toLowerCase().trim();
            const rawStatus = (item['Status da Ocupação'] || item.Status || item.status || 'OCUPADA').toString().toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

            let statusKey = 'OCUPADO';
            if (emReforma.has(normAddr)) statusKey = 'REFORMA';
            else if (rawStatus.includes('VAGO') || rawStatus.includes('DESOCUPADO') || rawStatus.includes('DESOCUPADA')) statusKey = 'DESOCUPADO';
            else if (rawStatus.includes('AGUARDANDO')) statusKey = 'AGUARDANDO';
            else if (rawStatus.includes('JURIDICO')) statusKey = 'JURIDICO';
            else if (rawStatus.includes('AFASTADO')) statusKey = 'AFASTADO';
            else statusKey = 'OCUPADO';

            // Incrementar contadores e salvar na lista
            const lowerKey = statusKey.toLowerCase() === 'aguardando' ? 'aguardando' : (statusKey === 'DESOCUPADO' ? 'desocupado' : statusKey.toLowerCase());
            stats[cat][lowerKey === 'aguardando' ? 'aguardando' : lowerKey]++;
            stats[cat].total++;
            stats[cat].lists[statusKey].push(item);
        });

        this.samplingData = stats;

        // Renderizar cards premium
        this.renderSamplingCards(stats);
    }

    renderSamplingCards(stats) {
        const container = document.getElementById('samplingContainer');
        if (!container) return;

        const categories = [
            { key: 'amec', name: 'CASAS AMEC', icon: '🏘️', color: '#0078d4' },
            { key: 'apt', name: 'APARTAMENTOS', icon: '🏢', color: '#27ae60' },
            { key: 'imp', name: 'IMPERIAL', icon: '👑', color: '#9b59b6' },
            { key: 'flat', name: 'FLATS', icon: '🏙️', color: '#e67e22' }
        ];

        const statusConfig = [
            { key: 'desocupado', label: 'Desocupado', emoji: '' },
            { key: 'ocupado', label: 'Ocupado', emoji: '' },
            { key: 'aguardando', label: 'Aguardando Reforma', emoji: '🟡' },
            { key: 'reforma', label: 'Em Reforma', emoji: '🔨' },
            { key: 'juridico', label: 'Jurídico', emoji: '⚖️' },
            { key: 'afastado', label: 'Afastado', emoji: '⛔' }
        ];

        let html = '<div class="sampling-grid-premium">';

        categories.forEach(cat => {
            const data = stats[cat.key];
            if (data.total === 0) return; // Pular categorias vazias

            html += `
                <div class="sampling-card glass-card" data-category="${cat.key}" style="border-left: 4px solid ${cat.color}">
                    <div class="card-header-premium">
                        <span class="card-icon-premium" style="color: ${cat.color}">${cat.icon}</span>
                        <h4 class="card-title-premium">${cat.name}</h4>
                    </div>
                    <div class="card-stats-grid">`;

            // Mostrar apenas estatísticas com valores > 0
            statusConfig.forEach(status => {
                const value = data[status.key];
                if (value > 0) {
                    html += `
                        <div class="stat-item-premium">
                            <span class="stat-emoji">${status.emoji}</span>
                            <div class="stat-info">
                                <span class="stat-value-premium">${value}</span>
                                <span class="stat-label-premium">${status.label}</span>
                            </div>
                        </div>`;
                }
            });

            html += `
                    </div>
                    <div class="card-total-premium" style="background: linear-gradient(135deg, ${cat.color}15, ${cat.color}05)">
                        <strong>Total:</strong> ${data.total} ${data.total === 1 ? 'imóvel' : 'imóveis'}
                    </div>
                </div>`;
        });

        html += '</div>';
        container.innerHTML = html;
    }

    showSamplingDetails(category, status) {
        if (!this.samplingData || !this.samplingData[category]) return;

        const properties = this.samplingData[category].lists[status];
        if (!properties || properties.length === 0) {
            showToast('Nenhum imóvel encontrado para este status.', 'info');
            return;
        }

        const modalId = 'samplingDetailsModal';
        if (document.getElementById(modalId)) document.getElementById(modalId).remove();

        const modal = document.createElement('div');
        modal.id = modalId;
        modal.className = 'modal-premium active';

        const categoryNames = { amec: 'Casas Amec', apt: 'Apartamentos', imp: 'Imperial', flat: 'Flats' };
        const statusNames = { DESOCUPADO: 'Desocupado', OCUPADO: 'Ocupado', REFORMA: 'Em Reforma', AGUARDANDO: 'Aguardando Reforma', JURIDICO: 'Jurídico', AFASTADO: 'Afastado' };

        const rowsHtml = properties.map(p => {
            const addr = this.getVal(p, ['Complemento', 'complemento', 'Localização', 'Localizacao', 'Local', 'Endereço', 'Endereco']) || 'Sem Nome';
            let extraInfo = '';

            if (status === 'REFORMA') {
                const os = this.osData.find(o => this.getVal(o, ['complemento', 'Localizacao', 'complementoOS', 'Localização', 'Complemento', 'Local', 'Endereço', 'Endereco']).toString().toLowerCase().trim() === addr.toLowerCase().trim() && this.determineStatus(o) !== 'finalizada');
                if (os) {
                    const inicio = formatDateBR(this.getVal(os, ['dataAbertura', 'data', 'Data'])) || '---';
                    const fim = this.getVal(os, 'dataPrevisao') ? formatDateBR(this.getVal(os, 'dataPrevisao')) : (this.getVal(os, 'dataConclusao') ? formatDateBR(this.getVal(os, 'dataConclusao')) : 'Pendente');
                    extraInfo = `<div class="sub-info">🛠️ <b>Início:</b> ${inicio} | <b>Previsão/Fim:</b> ${fim}</div>`;
                }
            }

            return `
                <div class="property-list-item">
                    <div class="item-main">
                        <span class="item-name">📍 ${addr}</span>
                        <span class="item-model">${p['Tipo de Imóvel'] || ''}</span>
                    </div>
                    ${extraInfo}
                </div>
            `;
        }).join('');

        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3><span>🏠</span> ${categoryNames[category]} - ${statusNames[status]}</h3>
                    <button class="btn-close" onclick="document.getElementById('${modalId}').remove()">✕</button>
                </div>
                <div class="modal-body max-h-400 overflow-y">
                    <div class="property-simple-list">
                        ${rowsHtml}
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="document.getElementById('${modalId}').remove()">Fechar</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);
    }

    // --- LISTA DE PROGRESSO / PROGRAMACAO ---
    updateProgressList() {
        const container = document.getElementById('progressoReformaList');
        if (!container) return;

        // Estilização para permitir barra de rolagem interna profissional
        container.style.display = 'block';
        container.style.maxHeight = '550px';
        container.style.overflowY = 'auto';
        container.style.paddingRight = '8px';
        container.style.scrollBehavior = 'smooth';

        let html = '';

        const linkedChecklistIds = new Set();
        this.osData.forEach(os => {
            const vinculados = GoogleSheetsService.getLinkedChecklistIds(os);
            vinculados.forEach(id => linkedChecklistIds.add(id));
        });

        const allPending = this.checklistData
            .filter(ck => {
                if (!this.isValidRecord(ck, 'checklist')) return false;
                return !linkedChecklistIds.has(GoogleSheetsService.normalizeId(ck.id || ck.ID));
            })
            .sort((a, b) => new Date(b.dataRegistro || b.dataInspecao) - new Date(a.dataRegistro || a.dataInspecao));

        // Para a barra de rolagem, mostramos uma quantidade maior (ex: 30) ou todos
        const pendingChecklists = allPending.slice(0, 30);

        if (pendingChecklists.length === 0) {
            container.innerHTML = '<div style="padding: 40px; text-align: center; color: #94a3b8; font-family: Inter, sans-serif;">Nenhum checklist pendente.</div>';
            return;
        }
        
        const fragment = document.createDocumentFragment();

        const headerDiv = document.createElement('div');
        headerDiv.innerHTML = `
            <div style="margin-bottom: 20px; display: flex; align-items: center; justify-content: space-between; padding: 10px 5px; position: sticky; top: 0; background: #f0f4f8; z-index: 10; border-bottom: 1px solid #e2e8f0;">
                <h4 style="margin: 0; font-size: 14px; color: #1e293b; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">Pendências de Checklist</h4>
                <span style="background: #e2e8f0; color: #475569; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 800;">${allPending.length} ITENS</span>
            </div>`;
        fragment.appendChild(headerDiv.firstElementChild);

        pendingChecklists.forEach(ck => {
            const rawNumber = this.getVal(ck, ['numeroChecklist', 'Nº Checklist', 'N° Checklist', 'Checklist', 'id', 'ID']);
            const number = this.formatId(rawNumber);
            const local = this.getVal(ck, ['complemento', 'Complemento', 'Localizacao', 'Localização', 'Local', 'Endereço', 'Endereco']) || 'Sem local';
            const data = this.getVal(ck, ['dataRegistro', 'Data Registro', 'dataInspecao', 'Data Inspeção', 'Data']);
            const modelo = this.getVal(ck, ['modelo', 'Modelo']) || '-';
            const escopo = this.getVal(ck, ['tipoEscopo', 'Tipo Escopo']) || '-';
            const ckId = ck.id || ck.ID;

            const cardDiv = document.createElement('div');
            cardDiv.innerHTML = `
            <div class="ck-card" data-id="${ckId}">
                <div class="ck-card-top">
                    <div class="ck-icon-wrap"><i class="fas fa-clipboard-list"></i></div>
                    <div class="ck-top-info">
                        <div class="ck-number">CL: ${number}</div>
                        <div class="ck-location"><i class="fas fa-map-marker-alt"></i> ${local}</div>
                    </div>
                    <div class="ck-status-badge">Aguardando OS</div>
                </div>
                <div class="ck-card-meta">
                    <div class="ck-meta-item"><i class="fas fa-calendar-alt"></i> <span>${formatDateBR(data)}</span></div>
                    <div class="ck-meta-item"><i class="fas fa-home"></i> <span>${modelo}</span></div>
                    <div class="ck-meta-item"><i class="fas fa-tools"></i> <span>${escopo}</span></div>
                </div>
                <div class="ck-card-actions">
                    <button class="ck-btn ck-btn-delete" onclick="dashboardModule.deleteChecklist('${ckId}', '${number}')"><i class="fas fa-trash-alt"></i> Excluir</button>
                    <button class="ck-btn ck-btn-edit" onclick="dashboardModule.editChecklist('${ckId}')"><i class="fas fa-edit"></i> Editar</button>
                    <button class="ck-btn ck-btn-os" onclick="dashboardModule.startOSFromChecklist('${ckId}')"><i class="fas fa-bolt"></i> Gerar OS</button>
                </div>
            </div>`;
            fragment.appendChild(cardDiv.firstElementChild);
        });

        requestAnimationFrame(() => {
            container.innerHTML = '';
            container.appendChild(fragment);
        });
    }

    // Editar Checklist: Transiciona para o formulário de checklist
    async editChecklist(id) {
        let checklist = this.checklistData.find(ck => (ck.id || ck.ID) === id);
        if (!checklist) {
            showToast('❌ Checklist não encontrado', 'error');
            return;
        }

        try {
            showLoading(true, 'Carregando versão completa...');

            // Tenta buscar a versão COMPLETA (com fotos) no IndexedDB
            if (window.dbService) {
                try {
                    // Tenta múltiplos IDs possíveis para garantir que encontre (Normalizado, Original, etc)
                    const normalizedId = typeof GoogleSheetsService !== 'undefined' ? GoogleSheetsService.normalizeId(id) : id;
                    const idsToTry = [...new Set([id, normalizedId])];

                    let fullRecord = null;
                    for (const tryId of idsToTry) {
                        if (!tryId) continue;
                        fullRecord = await window.dbService.get('photos', tryId);
                        if (fullRecord && fullRecord.data) {
                            console.log(`📦 Versão completa recuperada do IndexedDB (ID: ${tryId})`);
                            checklist = fullRecord.data;
                            break;
                        }
                    }

                    if (!fullRecord) {
                        console.warn('ℹ️ Registro completo não encontrado no IDB. Usando dados básicos do cache.');
                    }
                } catch (dbErr) {
                    console.warn('⚠️ Erro ao buscar no IndexedDB, usando versão do cache:', dbErr);
                }
            }

            // Garante que o módulo de checklist seja ativado antes de carregar
            await switchModule('checklist');

            // Função global no app.js que vai preencher o formulário
            if (typeof loadChecklistToForm === 'function') {
                // Pequeno delay para garantir que o DOM renderizou após o switchModule
                setTimeout(() => {
                    loadChecklistToForm(checklist);
                    showToast('✏️ Editando checklist: ' + (checklist.numeroChecklist || checklist['Nº Checklist'] || id), 'info');
                }, 50);
            } else {
                console.error('Função loadChecklistToForm não encontrada');
                showToast('❌ Erro: Função de carga não disponível', 'error');
            }
        } catch (err) {
            console.error('Erro ao editar checklist:', err);
            showToast('❌ Erro ao abrir editor', 'error');
        } finally {
            showLoading(false);
        }
    }

    // Excluir Checklist
    async deleteChecklist(id, number) {
        const confirmResult = confirm(`⚠️ Deseja realmente excluir o Checklist ${number}?\nEsta ação não pode ser desfeita.`);
        if (!confirmResult) return;

        showLoading(true, 'Excluindo registro...');
        try {
            const success = await googleSheetsService.deleteRecord('checklist', id);
            if (success) {
                showToast(`✅ Checklist ${number} excluído com sucesso!`, 'success');
                // Recarregar dados para atualizar o dashboard
                await this.loadData();
            } else {
                showToast('❌ Falha ao excluir registro', 'error');
            }
        } catch (error) {
            console.error('Erro ao excluir checklist:', error);
            showToast('❌ Erro na comunicação com o servidor', 'error');
        } finally {
            showLoading(false);
        }
    }

    // Navegar para o módulo de OS e carregar a OS selecionada
    async editOS(osNumber) {
        if (!osNumber || osNumber === 'S/N') return;

        const targetId = GoogleSheetsService.normalizeId(osNumber);
        console.log(`🔍 Edit OS: Buscando por ID normalizado: "${targetId}" (Original: "${osNumber}")`);

        // Tenta encontrar a OS nos dados já carregados
        let os = this.osData.find(o => {
            const num = (o.numeroOS || o['Nº OS'] || '').toString();
            return GoogleSheetsService.normalizeId(num) === targetId;
        });

        // Se não encontrou (ex: cache limpo), tenta carregar
        if (!os && this.osData.length === 0) {
            showLoading(true);
            await this.loadData();
            showLoading(false);
            os = this.osData.find(o => {
                const num = (o.numeroOS || o['Nº OS'] || '').toString().trim();
                return num === osNumber.toString().trim();
            });
        }

        if (os && typeof osModule !== 'undefined') {
            try {
                await switchModule('os');
                console.log('🔄 Dashboard -> OS: Carregando dados...');
                await osModule.loadOSData(os);

                // Backup check: se o formulário não preencheu, tenta de novo após delay curto
                setTimeout(() => {
                    const numField = document.getElementById('numeroOS');
                    if (numField && !numField.value) {
                        console.warn('⚠️ Formulário OS parece vazio, tentando recarga forçada...');
                        osModule.loadOSData(os);
                    }
                }, 800);
            } catch (err) {
                console.error('❌ Erro na transição para edição de OS:', err);
                showToast('Falha ao abrir formulário de edição', 'error');
            }
        } else {
            // Fallback: Busca manual se não encontrou o objeto
            await switchModule('os');
            const searchInput = document.getElementById('searchInputOS');
            if (searchInput) {
                searchInput.value = osNumber;
                osModule.searchOS();
            }
        }
    }
    startOSFromChecklist(checklistId) {
        if (typeof switchModule !== 'function') return;

        console.log('🚀 Iniciando OS a partir do checklist:', checklistId);

        // Vai para o módulo de OS
        switchModule('os');

        // Espera o módulo carregar e seleciona o checklist
        setTimeout(async () => {
            if (typeof osModule === 'undefined') {
                showToast('❌ Módulo OS não carregado', 'error');
                return;
            }

            // Garante que os checklists estão carregados no módulo OS
            await osModule.loadChecklists(true);

            // Container com os checkboxes customizados
            const container = document.getElementById('checklistOptionsContainer');
            if (!container) {
                console.error('Container de checklists não encontrado');
                showToast('❌ Widget de checklists não encontrado', 'error');
                return;
            }

            // Primeiro, desmarca todos
            const allCheckboxes = container.querySelectorAll('input[type="checkbox"]');
            allCheckboxes.forEach(cb => cb.checked = false);

            // Busca o checkbox do checklist específico
            let found = false;
            allCheckboxes.forEach(cb => {
                if (cb.value === checklistId || cb.value === checklistId.toString()) {
                    cb.checked = true;
                    found = true;
                    console.log('✅ Checklist selecionado:', checklistId);
                }
            });

            if (!found) {
                console.warn('⚠️ Checklist não encontrado no widget:', checklistId);
                showToast(`⚠️ Checklist ${checklistId} não encontrado`, 'warning');
                return;
            }

            // Chama a função que preenche os campos da OS com os dados do checklist
            osModule.updateSelectedChecklists();

            // Abre o dropdown para o usuário ver que foi selecionado
            const wrapper = document.getElementById('checklistWrapper');
            if (wrapper) {
                wrapper.classList.add('open');
                setTimeout(() => wrapper.classList.remove('open'), 2000);
            }

            showToast(`✅ OS iniciada com dados do Checklist ${checklistId}`, 'success');

        }, 800); // Aumentado para garantir carregamento
    }

    // --- HISTÓRICO POR ENDEREÇO ---
    populateAddressHistorySelect() {
        const select = document.getElementById('searchAddressHistory');
        if (!select) return;

        // Debug: verificar dados disponíveis
        console.log('📋 Checklists disponíveis:', this.checklistData.length);

        // Busca ampliada por colunas de endereço
        const addresses = [...new Set(this.checklistData.map(ck => {
            const addr = ck.Complemento || ck.complemento || ck.Localizacao || ck['Localização'] || ck['Local'] || ck['Endereço'] || '';
            return addr;
        }).filter(a => a))].sort();

        console.log('📍 Endereços encontrados:', addresses);

        const currentValue = select.value;
        select.innerHTML = '<option value="">Selecione um endereço para ver o histórico...</option>';
        addresses.forEach(addr => {
            const opt = document.createElement('option');
            opt.value = addr;
            opt.textContent = addr;
            select.appendChild(opt);
        });
        select.value = currentValue;

        // Feedback visual se não houver endereços
        if (addresses.length === 0) {
            console.warn('⚠️ Nenhum endereço encontrado nos checklists');
        }
    }

    // Histórico Premium com Timeline Visual
    searchHistoryByAddress() {
        const addr = document.getElementById('searchAddressHistory').value;
        const container = document.getElementById('historyPremiumContainer');

        if (!addr) {
            showToast('Selecione um endereço', 'info');
            return;
        }

        // Filtrar checklists do endereço
        const history = this.checklistData.filter(ck => {
            const ckAddr = ck.Complemento || ck.complemento || ck.Localizacao || ck['Localização'] || '';
            return ckAddr === addr;
        }).sort((a, b) => {
            const dateA = new Date(a.dataRegistro || a['Data Registro'] || a.data || 0);
            const dateB = new Date(b.dataRegistro || b['Data Registro'] || b.data || 0);
            return dateB - dateA;
        });

        if (history.length === 0) {
            showToast('Nenhum checklist encontrado para este endereço', 'info');
            container.classList.add('hidden');
            return;
        }

        // Armazenar histórico atual para filtros
        this.currentHistory = history;
        this.currentAddress = addr;

        // Renderizar histórico premium
        this.renderHistoryPremium(history, addr);
        container.classList.remove('hidden');
        document.getElementById('historyFilters').classList.remove('hidden');
    }

    renderHistoryPremium(checklists, address) {
        // Renderizar alertas inteligentes
        document.getElementById('historyAlerts').innerHTML = this.generateSmartAlerts(checklists, address);

        // Renderizar estatísticas
        document.getElementById('propertyStats').innerHTML = this.renderPropertyStats(checklists);

        // Renderizar timeline
        document.getElementById('historyTimeline').innerHTML = this.renderChecklistTimeline(checklists, address);

        // Adicionar event listeners para os botões (solução robusta)
        this.attachTimelineEventListeners();
    }

    attachTimelineEventListeners() {
        const timeline = document.getElementById('historyTimeline');
        if (!timeline) return;

        // Event delegation para todos os botões
        timeline.addEventListener('click', (e) => {
            const target = e.target.closest('button');
            if (!target) return;

            // Botão Ver Detalhes
            if (target.textContent.includes('Ver Detalhes')) {
                const checklistId = target.closest('.timeline-item')?.dataset.id;
                if (checklistId) this.viewChecklistDetails(checklistId);
            }

            // Botão PDF
            if (target.textContent.includes('PDF')) {
                const checklistId = target.closest('.timeline-item')?.dataset.id;
                if (checklistId) this.generateHistoryPDF(checklistId);
            }

            // Botão Comparar
            if (target.textContent.includes('Comparar')) {
                const item = target.closest('.timeline-item');
                const nextItem = item?.nextElementSibling;
                if (item && nextItem) {
                    this.compareChecklists(item.dataset.id, nextItem.dataset.id);
                }
            }
        });
    }

    // Gerar alertas inteligentes
    generateSmartAlerts(checklists, address) {
        const alerts = [];
        const stats = this.calculatePropertyStats(checklists);

        // Alerta: Tempo desde última inspeção
        if (stats.daysSinceLastInspection > 180) {
            alerts.push({
                type: 'warning',
                icon: '⏰',
                message: `Faz ${stats.daysSinceLastInspection} dias desde a última inspeção`,
                action: null
            });
        } else if (stats.daysSinceLastInspection <= 30) {
            alerts.push({
                type: 'success',
                icon: '✅',
                message: `Inspeção recente (${stats.daysSinceLastInspection} dias atrás)`,
                action: null
            });
        }

        // Alerta: Problemas recorrentes
        if (stats.recurringProblems.length > 0) {
            const topProblem = stats.recurringProblems[0];
            alerts.push({
                type: 'critical',
                icon: '🔧',
                message: `"${topProblem[0]}" detectado ${topProblem[1]}x - Requer atenção!`,
                action: null
            });
        }

        // Alerta: Imóvel sem problemas
        if (stats.conformityRate === 100 && stats.totalInspections >= 3) {
            alerts.push({
                type: 'success',
                icon: '🎉',
                message: `Excelente! Imóvel sem problemas em ${stats.totalInspections} inspeções consecutivas!`,
                action: null
            });
        }

        if (alerts.length === 0) return '';

        return `
            <div class="smart-alerts">
                ${alerts.map(alert => `
                    <div class="alert alert-${alert.type}">
                        <span class="alert-icon">${alert.icon}</span>
                        <span class="alert-message">${alert.message}</span>
                    </div>
                `).join('')}
            </div>
        `;
    }

    // Calcular estatísticas do imóvel
    calculatePropertyStats(checklists) {
        const totalInspections = checklists.length;

        // Calcular problemas (simplificado - você pode ajustar conforme seus dados)
        const totalProblems = checklists.reduce((sum, c) => {
            const escopo = c.tipoEscopo || c['Tipo Escopo'] || '';
            // Considerar "Reforma" ou "Manutenção" como tendo problemas
            return sum + (escopo.includes('Reforma') || escopo.includes('Manutenção') ? 1 : 0);
        }, 0);

        const approvedCount = totalInspections - totalProblems;
        const conformityRate = totalInspections > 0 ? Math.round((approvedCount / totalInspections) * 100) : 0;

        const lastInspection = new Date(Math.max(...checklists.map(c => {
            const dateStr = c.dataRegistro || c['Data Registro'] || c.data || c.Data || '';
            const date = new Date(dateStr);
            return isNaN(date.getTime()) ? 0 : date.getTime();
        })));
        const daysSinceLastInspection = isNaN(lastInspection.getTime()) || lastInspection.getTime() === 0 ? 0 : Math.floor((new Date() - lastInspection) / (1000 * 60 * 60 * 24));

        // Identificar problemas recorrentes (simplificado)
        const problemCounts = {};
        checklists.forEach(c => {
            const escopo = c.tipoEscopo || c['Tipo Escopo'] || '';
            if (escopo && escopo !== 'Vistoria') {
                problemCounts[escopo] = (problemCounts[escopo] || 0) + 1;
            }
        });

        const recurringProblems = Object.entries(problemCounts)
            .filter(([_, count]) => count >= 2)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5);

        return {
            totalInspections,
            conformityRate,
            totalProblems,
            daysSinceLastInspection,
            recurringProblems
        };
    }

    // Renderizar estatísticas
    renderPropertyStats(checklists) {
        const stats = this.calculatePropertyStats(checklists);

        return `
            <div class="property-stats-premium">
                <div class="stat-card">
                    <div class="stat-icon">📋</div>
                    <div class="stat-content">
                        <span class="stat-value">${stats.totalInspections}</span>
                        <span class="stat-label">Inspeções Realizadas</span>
                    </div>
                </div>
                
                <div class="stat-card">
                    <div class="stat-icon">✅</div>
                    <div class="stat-content">
                        <span class="stat-value">${stats.conformityRate}%</span>
                        <span class="stat-label">Taxa de Conformidade</span>
                    </div>
                </div>
                
                <div class="stat-card">
                    <div class="stat-icon">🔧</div>
                    <div class="stat-content">
                        <span class="stat-value">${stats.totalProblems}</span>
                        <span class="stat-label">Problemas Detectados</span>
                    </div>
                </div>
                
                <div class="stat-card">
                    <div class="stat-icon">📅</div>
                    <div class="stat-content">
                        <span class="stat-value">${stats.daysSinceLastInspection}</span>
                        <span class="stat-label">Dias desde última inspeção</span>
                    </div>
                </div>
            </div>
        `;
    }

    // Renderizar timeline visual
    renderChecklistTimeline(checklists, address) {
        let html = `
            <div class="timeline-header">
                <h4>📍 ${address}</h4>
                <div class="timeline-stats-mini">
                    <span>📋 ${checklists.length} inspeções</span>
                    <span>📅 Última: ${formatDateBR(checklists[0].dataRegistro)}</span>
                </div>
            </div>
            <div class="timeline-container">`;

        checklists.forEach((checklist, index) => {
            const age = this.getChecklistAge(checklist.dataRegistro || checklist['Data Registro'] || checklist.data);
            const status = this.getChecklistStatus(checklist);
            const icon = this.getStatusIcon(status);

            html += `
                <div class="timeline-item ${age}" data-id="${checklist.id}">
                    <div class="timeline-marker ${status}">
                        ${icon}
                    </div>
                    <div class="timeline-content glass-card">
                        <div class="timeline-date">${formatDateBR(checklist.dataRegistro)}</div>
                        <div class="timeline-info">
                            <span class="timeline-number">#${checklist.numeroChecklist || checklist['Nº Checklist'] || checklist.id}</span>
                            <span class="timeline-model">${checklist.modelo || checklist['Modelo'] || '-'}</span>
                            <span class="timeline-scope">${checklist.tipoEscopo || checklist['Tipo Escopo'] || '-'}</span>
                        </div>
                        <div class="timeline-inspector">
                            👤 ${checklist.nomeInspetor || checklist['Nome Inspetor'] || 'N/I'}
                        </div>
                        <div class="timeline-actions">
                            <button class="btn btn-primary btn-small" onclick="dashboardModule.viewChecklistDetails('${checklist.id}')">
                                👁️ Ver Detalhes
                            </button>
                            <button class="btn btn-success btn-small" onclick="dashboardModule.generateHistoryPDF('${checklist.id}')">
                                📄 PDF
                            </button>
                            ${index < checklists.length - 1 ?
                    `<button class="btn btn-secondary btn-small" onclick="dashboardModule.compareChecklists('${checklist.id}', '${checklists[index + 1].id}')">
                                    🔄 Comparar
                                </button>` : ''}
                        </div>
                    </div>
                </div>`;
        });

        html += '</div>';
        return html;
    }

    // Funções auxiliares
    getChecklistAge(date) {
        const days = Math.floor((new Date() - new Date(date)) / (1000 * 60 * 60 * 24));
        if (days <= 30) return 'recent';
        if (days <= 180) return 'medium';
        return 'old';
    }

    getChecklistStatus(checklist) {
        const escopo = checklist.tipoEscopo || checklist['Tipo Escopo'] || '';
        if (escopo === 'Vistoria' || escopo === 'Entrega') return 'approved';
        if (escopo.includes('Manutenção')) return 'warning';
        if (escopo.includes('Reforma')) return 'critical';
        return 'approved';
    }

    getStatusIcon(status) {
        const icons = {
            approved: '✅',
            warning: '⚠️',
            critical: '🔧'
        };
        return icons[status] || '📋';
    }

    // Filtrar histórico
    filterHistory() {
        if (!this.currentHistory) return;

        const periodFilter = document.getElementById('periodFilter').value;
        const statusFilter = document.getElementById('statusFilter').value;

        let filtered = [...this.currentHistory];

        // Filtro por período
        if (periodFilter !== 'all') {
            const days = parseInt(periodFilter);
            const cutoffDate = new Date();
            cutoffDate.setDate(cutoffDate.getDate() - days);

            filtered = filtered.filter(c => new Date(c.dataRegistro) >= cutoffDate);
        }

        // Filtro por status
        if (statusFilter !== 'all') {
            filtered = filtered.filter(c => this.getChecklistStatus(c) === statusFilter);
        }

        // Re-renderizar timeline
        document.getElementById('historyTimeline').innerHTML = this.renderChecklistTimeline(filtered, this.currentAddress);

        if (filtered.length === 0) {
            document.getElementById('historyTimeline').innerHTML = '<p class="empty-msg">Nenhum checklist encontrado com estes filtros.</p>';
        }
    }

    // Resetar filtros
    resetHistoryFilters() {
        document.getElementById('periodFilter').value = 'all';
        document.getElementById('statusFilter').value = 'all';
        this.filterHistory();
    }

    // Comparar checklists (placeholder)
    compareChecklists(id1, id2) {
        showToast('Funcionalidade de comparação em desenvolvimento', 'info');
        // TODO: Implementar modal de comparação
    }

    viewChecklistDetails(id) {
        const checklist = this.checklistData.find(ck => ck.id === id);
        if (!checklist) return;

        // Formata as informações para o usuário
        let info = `📋 DETALHES DO CHECKLIST\n\n`;
        info += `Nº Checklist: ${checklist.numeroChecklist || checklist['Nº Checklist'] || checklist.id}\n`;
        info += `Data: ${formatDateBR(checklist.dataRegistro || checklist['Data Registro'])}\n`;
        info += `Endereço: ${checklist.complemento || checklist.Localizacao || ''}\n`;
        info += `Modelo: ${checklist.modelo || ''}\n`;
        info += `Escopo: ${checklist.tipoEscopo || ''}\n`;
        info += `Fiscal: ${checklist.nomeInspetor || ''}\n\n`;

        if (checklist.observacoes) {
            info += `📝 OBSERVAÇÕES:\n${checklist.observacoes}\n`;
        }

        showModal(`📋 Detalhes do Checklist`, info, 'info');
    }

    async generateHistoryPDF(id) {
        const checklist = this.checklistData.find(ck => ck.id === id);
        if (!checklist) return;

        showLoading(true);
        try {
            const filename = `Historico_Checklist_${checklist.id}.pdf`;
            await pdfGenerator.downloadPDF(checklist, filename);
            showToast('✅ PDF gerado com sucesso!', 'success');
        } catch (error) {
            console.error('Erro ao gerar PDF histórico:', error);
            showToast('❌ Erro ao gerar PDF', 'error');
        } finally {
            showLoading(false);
        }
    }

    // --- APOIO DASHBOARD ---
    updateOSStats() {
        let p = 0, a = 0, f = 0, v = 0;
        this.osData.forEach(os => {
            if (!this.isValidRecord(os, 'os')) return;
            const s = this.determineStatus(os);

            if (s === 'finalizada') f++;
            else if (s === 'andamento') a++;
            else p++; // Pendente is the default fallback
            const raw = this.getVal(os, ['Valor', 'valorOS', 'Valor (R$)', 'valor']);
            const val = this.parseValue(raw);
            v += val;
        });

        // Obter valores anteriores do localStorage para calcular tendências
        const prevStats = JSON.parse(localStorage.getItem('prevDashboardStats') || '{}');
        const currentStats = { pendentes: p, andamento: a, finalizadas: f, valor: v };

        // Atualizar valores instantaneamente (Alta Performance)
        const set = (id, val) => { const e = document.getElementById(id); if (e) e.textContent = val; };
        set('osPendentes', p);
        set('osAndamento', a);
        set('osFinalizadas', f);
        const vEl = document.getElementById('valorTotal');
        if (vEl) vEl.textContent = 'R$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: 2 });

        // Atualizar barras de progresso
        const total = p + a + f;
        if (total > 0) {
            this.updateProgressBar('progressPendentes', (p / total) * 100);
            this.updateProgressBar('progressAndamento', (a / total) * 100);
            this.updateProgressBar('progressFinalizadas', (f / total) * 100);
        }

        // Calcular e mostrar tendências
        this.updateTrend('trendPendentes', p, prevStats.pendentes || 0, 'OS');
        this.updateTrend('trendAndamento', a, prevStats.andamento || 0, 'OS');
        this.updateTrend('trendFinalizadas', f, prevStats.finalizadas || 0, 'OS');
        this.updateTrend('trendValor', v, prevStats.valor || 0, 'valor');

        // Salvar stats atuais para próxima comparação
        localStorage.setItem('prevDashboardStats', JSON.stringify(currentStats));
    }

    // ============================================
    // CONTADORES GLOBAIS DE IMÓVEIS
    // ============================================

    /**
     * Conta quantos imóveis uma OS cobre, usando 3 estratégias:
     * 1. unidadeDetails.length
     * 2. Checklist Vinculado.split(',').length
     * 3. Complemento.split(',').length
     */
    countImoveisInOS(os) {
        // Estratégia 1: unidadeDetails
        let details = os.unidadeDetails || os['unidadeDetails'];
        if (typeof details === 'string' && details.startsWith('[')) {
            try { details = JSON.parse(details); } catch (e) { details = []; }
        }
        if (Array.isArray(details) && details.length > 0) {
            return details.length;
        }

        // Estratégia 2: Checklist Vinculado
        const clLinked = this.getVal(os, ['checklistVinculado', 'Checklist Vinculado', 'checklist_id']) || '';
        const clIds = typeof clLinked === 'string' ? clLinked.split(',').map(s => s.trim()).filter(s => s) : [];
        if (clIds.length > 1) {
            return clIds.length;
        }

        // Estratégia 3: Complemento comma-separated
        const comp = this.getVal(os, ['complemento', 'complementoOS', 'Complemento', 'Localizacao', 'Local']) || '';
        const parts = typeof comp === 'string' ? comp.split(',').map(s => s.trim()).filter(s => s) : [];
        if (parts.length > 1) {
            return parts.length;
        }

        return 1; // Mínimo 1 imóvel por OS
    }

    updateGlobalOSCounters() {
        const checklists = this.checklistData || [];
        const ordens = this.osData || [];

        let emReformaCount = 0;
        let concluidaCount = 0;

        // SET de IDs de checklists que estÃ£o vinculados a alguma OS
        // Armazena versÃµes normalizadas (sem CK-) e originais
        const osLinkedIds = new Set();

        console.log('ðŸ“Š === DEBUG AGUARDANDO REFORMA (ROBUST IDs) ===');

        ordens.forEach(os => {
            if (!this.isValidRecord(os, 'os')) return;
            const status = this.determineStatus(os);
            const imovelCount = this.countImoveisInOS(os);
            const osNum = this.getVal(os, ['numeroOS', 'NÂº OS', 'NÂ° OS', 'OS', 'id', 'ID']) || 'S/N';

            // Coletar IDs dos checklists vinculados a esta OS
            const clLinked = this.getVal(os, ['checklistVinculado', 'Checklist Vinculado', 'checklist_id']) || '';

            // Debug: ver o que estÃ¡ vindo no campo
            if (clLinked) console.log('📊 OS ' + osNum + ' linked raw: "' + clLinked + '"');

            const clIds = typeof clLinked === 'string' ? clLinked.split(',').map(s => s.trim()).filter(s => s) : [];

            clIds.forEach(id => {
                const idStr = id.toString();
                osLinkedIds.add(idStr); // Adiciona exato
                if (idStr.startsWith('CK-')) {
                    osLinkedIds.add(idStr.replace(/^CK-/, '')); // Adiciona sem CK-
                }
            });

            if (status === 'finalizada') {
                concluidaCount += imovelCount;
            } else {
                // pendente OU andamento = Em Reforma
                emReformaCount += imovelCount;
            }
        });

        console.log('ðŸ“Š IDs normalizados na OS:', [...osLinkedIds]);

        // Aguardando Reforma: checklists cujo ID NÃƒO estÃ¡ vinculado a nenhuma OS
        let aguardandoCount = 0;

        checklists.forEach((ck, index) => {
            // Tenta obter ID de vÃ¡rias formas
            const idsToCheck = [];

            // 1. Campos diretos (case insensitive search no objeto)
            const keys = Object.keys(ck);
            ['id', 'checklist_id', 'timestamp'].forEach(pattern => {
                const key = keys.find(k => k.toLowerCase() === pattern);
                if (key && ck[key]) idsToCheck.push(ck[key].toString());
            });

            // 2. Via getVal (formatado)
            const formattedId = this.getVal(ck, ['numeroChecklist', 'Nº Checklist']);
            if (formattedId) idsToCheck.push(formattedId.toString());

            let isLinked = false;
            let matchedId = '';

            for (const id of idsToCheck) {
                if (osLinkedIds.has(id)) {
                    isLinked = true;
                    matchedId = id;
                    break;
                }
            }

            const comp = this.getVal(ck, ['complemento', 'Complemento', 'Localizacao', 'Local']) || 'Sem Local';
            const logId = formattedId || idsToCheck[0] || '???';

            // Log apenas dos primeiros 5 para debug ou se achar match
            if (index < 5 || isLinked) {
                console.log('📊 Checklist ' + logId + ' (' + comp + ') candidates=[' + idsToCheck.join(', ') + '] -> Linked? ' + isLinked + (matchedId ? ' (Match: ' + matchedId + ')' : ''));
            }

            // Se NÃƒO estÃ¡ vinculado, conta como Aguardando
            if (!isLinked && idsToCheck.length > 0) {
                aguardandoCount++;
            }
        });

        console.log('ðŸ“Š Contadores Finais:', { aguardando: aguardandoCount, emReforma: emReformaCount, concluida: concluidaCount });

        // Atualizar DOM instantaneamente
        const set = (id, val) => { const e = document.getElementById(id); if (e) e.textContent = val; };
        set('globalAguardando', aguardandoCount);
        set('globalEmReforma', emReformaCount);
        set('globalConcluida', concluidaCount);
    }

    animateValue(elementId, start, end, duration) {
        const element = document.getElementById(elementId);
        if (!element) return;

        const range = end - start;
        const startTime = performance.now();

        const animate = (currentTime) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);

            const current = start + (range * progress);
            element.textContent = Math.round(current);

            if (progress < 1) {
                requestAnimationFrame(animate);
            } else {
                element.textContent = end;
                element.setAttribute('data-target', end);
            }
        };

        requestAnimationFrame(animate);
    }

    // Animar valores monetários (otimizado)
    animateValueCurrency(elementId, start, end, duration) {
        const element = document.getElementById(elementId);
        if (!element) return;

        const range = end - start;
        const startTime = performance.now();

        const animate = (currentTime) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);

            const current = start + (range * progress);
            element.textContent = 'R$ ' + current.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

            if (progress < 1) {
                requestAnimationFrame(animate);
            } else {
                element.textContent = 'R$ ' + end.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                element.setAttribute('data-target', end);
            }
        };

        requestAnimationFrame(animate);
    }

    // Atualizar barra de progresso
    updateProgressBar(elementId, percentage) {
        const element = document.getElementById(elementId);
        if (!element) return;

        setTimeout(() => {
            element.style.width = percentage + '%';
        }, 200);
    }

    // Calcular e mostrar tendência
    updateTrend(elementId, current, previous, type) {
        const element = document.getElementById(elementId);
        if (!element || previous === 0) return;

        const diff = current - previous;
        if (diff === 0) {
            element.textContent = '';
            return;
        }

        const arrow = diff > 0 ? '↑' : '↓';
        const className = diff > 0 ? 'trend-up' : 'trend-down';
        const text = type === 'valor'
            ? `${arrow} R$ ${Math.abs(diff).toLocaleString('pt-BR', { minimumFractionDigits: 2 })} vs. anterior`
            : `${arrow} ${Math.abs(diff)} vs. anterior`;

        element.textContent = text;
        element.className = 'card-trend ' + className;
    }

    determineStatus(os) {
        // Busca status em colunas específicas com getVal (Prioriza statusOS que é o campo novo)
        const statusVal = this.getVal(os, ['statusOS', 'Status', 'status']).toString().toLowerCase();

        if (statusVal.includes('finalizada') || statusVal.includes('concluido') || (this.getVal(os, 'dataConclusao') && this.getVal(os, 'dataConclusao').toString().length > 5)) {
            return 'finalizada';
        }

        if (statusVal.includes('andamento') || statusVal.includes('execucao')) {
            return 'andamento';
        }

        return 'pendente';
    }

    updateChecklistStats() {
        const checklists = this.checklistData; // Use class property for consistency
        const set = (id, txt) => { const e = document.getElementById(id); if (e) e.textContent = txt; };

        const now = new Date();
        const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const startOfYear = new Date(now.getFullYear(), 0, 1);

        let hoje = 0;
        let mes = 0;
        let ano = 0;

        checklists.forEach(ck => {
            if (!this.isValidRecord(ck, 'checklist')) return;
            const dateStr = ck.dataRegistro || ck['Data Registro'] || ck.dataInspecao || '';
            const date = new Date(dateStr);
            if (!isNaN(date.getTime())) {
                if (date >= startOfDay) hoje++;
                if (date >= startOfMonth) mes++;
                if (date >= startOfYear) ano++;
            }
        });

        set('checklistsHoje', hoje);
        set('checklistsMes', mes);
        set('checklistsAno', ano);

        // --- Lógica Sem OS Vinculada (Sincronizada com updateProgressList) ---
        const linkedChecklistIds = new Set();
        this.osData.forEach(os => {
            const vinculados = GoogleSheetsService.getLinkedChecklistIds(os);
            vinculados.forEach(id => linkedChecklistIds.add(id));
        });

        // Filtrar checklists que NÃO estão no conjunto de vinculados
        // Importante: usar normalizeId para garantir o match
        const semOS = checklists.filter(ck => {
            const id = GoogleSheetsService.normalizeId(ck.id || ck.ID || '');
            return id && !linkedChecklistIds.has(id);
        }).length;

        set('checklistsSemOS', semOS);
    }

    updateCostByCompany() {
        const costs = {};
        this.osData.forEach(os => {
            if (!this.isValidRecord(os, 'os')) return;

            // Tenta pegar a empresa executora
            let empresa = this.getVal(os, ['empresaExecutora', 'Empresa Executora', 'Empresa', 'Prestador', 'empreiteira']) || 'Não Informada';
            empresa = empresa.toString().trim();
            if (empresa.length === 0 || empresa === '-') empresa = 'Não Informada';

            // Captura de Valor - Robustez Aumentada via helper
            const raw = this.getVal(os, ['valorOS', 'Valor', 'Valor (R$)', 'valor', 'Preço']) || 0;
            const val = this.parseValue(raw);

            if (!costs[empresa]) costs[empresa] = { c: 0, t: 0 };
            costs[empresa].c++;
            costs[empresa].t += val;
        });

        const tbody = document.querySelector('#custoImovelTable tbody');
        if (tbody) {
            tbody.innerHTML = Object.entries(costs)
                .sort((a, b) => b[1].t - a[1].t)
                .map(([empresa, d]) => `
                <tr>
                    <td><strong>${empresa}</strong></td>
                    <td class="text-center">${d.c}</td>
                    <td class="text-success font-bold">R$ ${d.t.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                </tr>
            `).join('');
        }
    }

    filterOSList(status) {
        this.currentOSFilter = status;

        // Atualizar classes dos botões
        const buttons = document.querySelectorAll('.os-filters-premium .filter-btn');
        buttons.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.filter === status);
        });

        this.updateRecentOSList();
    }

    updateRecentOSList() {
        const container = document.getElementById('recentOSList');
        if (!container) return;

        // Filtrar OS baseado no status selecionado
        let filtered = [...this.osData];
        if (this.currentOSFilter !== 'all') {
            filtered = filtered.filter(os => this.determineStatus(os) === this.currentOSFilter);
        }

        // Aumentar para as últimas 20 OS do filtro
        const allRecent = filtered.slice(-20).reverse();
        const recent = this.showAllRecentOS ? allRecent : allRecent.slice(0, 5);

        if (recent.length === 0) {
            container.innerHTML = `<p class="empty-msg">Nenhuma OS encontrada com o status ${this.currentOSFilter}.</p>`;
            return;
        }
        
        const fragment = document.createDocumentFragment();

        recent.forEach(os => {
            const osNumberRaw = this.getVal(os, ['numeroOS', 'Nº OS', 'N° OS', 'OS', 'id', 'ID']) || 'S/N';
            // Para exibição mantemos original, mas para ID de link usamos normalizado
            const osNumberDisplay = osNumberRaw.toString().startsWith('#') ? osNumberRaw : `# ${osNumberRaw}`;

            const valorRaw = this.getVal(os, ['Valor', 'valorOS', 'Valor (R$)', 'valor']) || 0;
            const valorFormatado = typeof valorRaw === 'number'
                ? valorRaw.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
                : valorRaw;

            const local = this.getVal(os, ['complemento', 'complementoOS', 'Complemento', 'Localizacao', 'Localização', 'Local', 'Endereço', 'Endereco']);

            // Resolve Model Display
            let modelo = 'N/I';
            let details = os.unidadeDetails || os['unidadeDetails'];
            if (typeof details === 'string' && details.startsWith('[')) {
                try { details = JSON.parse(details); } catch (e) { details = []; }
            }

            if (Array.isArray(details) && details.length > 0) {
                const uniqueModels = [...new Set(details.map(d => d.modelo).filter(m => m))];
                if (uniqueModels.length === 1) modelo = uniqueModels[0];
                else if (uniqueModels.length > 1) modelo = 'Múltiplos / Vários';
            } else {
                modelo = this.getVal(os, ['modeloOS', 'modelo', 'Modelo', 'Modelo de Imóvel', 'Tipo']) || 'N/I';
            }

            const cardDiv = document.createElement('div');
            cardDiv.innerHTML = `
            <div class="os-item status-${this.determineStatus(os)} clickable-card" 
                 onclick="dashboardModule.editOS('${osNumberRaw}')"
                 title="Clique para editar a OS ${osNumberRaw}">
                <div class="os-item-header">
                    <span class="os-number">${osNumberDisplay}</span>
                    <span class="os-value">${valorFormatado}</span>
                </div>
                <div class="os-item-body">
                    <span class="os-loc">📍 ${local || 'Sem local'}</span>
                    <span class="os-model">🏠 ${modelo}</span>
                </div>
            </div>
        `;
            fragment.appendChild(cardDiv.firstElementChild);
        });

        // Botão de "Ver Mais / Ver Menos" para OS
        if (allRecent.length > 5) {
            const btnDiv = document.createElement('div');
            btnDiv.innerHTML = `
            <div style="text-align: center; margin-top: 20px; width: 100%;">
                <button onclick="dashboardModule.toggleRecentOSList()" 
                        style="background: #f8fafc; border: 1px solid #e2e8f0; color: #64748b; padding: 10px 24px; border-radius: 12px; font-size: 13px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; transition: all 0.2s ease; box-shadow: 0 4px 6px rgba(0,0,0,0.02);">
                    ${this.showAllRecentOS ? '<i class="fas fa-chevron-up"></i> Ver Menos' : '<i class="fas fa-chevron-down"></i> Ver Mais (' + (allRecent.length - 5) + ')'}
                </button>
            </div>`;
            fragment.appendChild(btnDiv.firstElementChild);
        }
        
        requestAnimationFrame(() => {
            container.innerHTML = '';
            container.appendChild(fragment);
        });
    }

    toggleRecentOSList() {
        this.showAllRecentOS = !this.showAllRecentOS;
        this.updateRecentOSList();

        // Se recolheu, volta o scroll para o topo da seção
        if (!this.showAllRecentOS) {
            const el = document.getElementById('recentOSList');
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }

    showLoading(s) {
        const l = document.querySelector('.dashboard-loader');
        if (l) l.style.display = s ? 'flex' : 'none';
    }

    updateSyncBadge(s) {
        const b = document.getElementById('connectionStatus');
        if (b) {
            b.className = `connection-status ${s ? 'online' : 'offline'}`;
            b.querySelector('span').textContent = s ? 'Online' : 'Offline';
        }
    }

    filterHistoryAddresses(term) {
        const select = document.getElementById('searchAddressHistory');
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

    // ============================================
    // OS TRACKER - ACOMPANHAMENTO MULTI-IMÓVEL
    // ============================================

    initOSTrackerSelect() {
        const select = document.getElementById('osTrackerSelect');
        if (!select) return;

        // Limpar e popular
        select.innerHTML = '<option value="">Selecione uma OS...</option>';

        // Ordenar OS da mais recente para a mais antiga
        const sortedOS = [...this.osData].sort((a, b) => {
            const idA = parseInt(this.getVal(a, ['numeroOS', 'Nº OS', 'N° OS', 'OS', 'id', 'ID']) || 0);
            const idB = parseInt(this.getVal(b, ['numeroOS', 'Nº OS', 'N° OS', 'OS', 'id', 'ID']) || 0);
            return idB - idA;
        });

        sortedOS.forEach(os => {
            if (!this.isValidRecord(os, 'os')) return;

            const osNumber = this.getVal(os, ['numeroOS', 'Nº OS', 'N° OS', 'OS', 'id', 'ID']) || 'S/N';
            const complemento = this.getVal(os, ['complemento', 'complementoOS', 'Complemento', 'Localizacao', 'Local']) || '';
            const status = (this.getVal(os, ['statusOS', 'status', 'Status', 'situacao']) || '').toLowerCase();

            // Verifica se tem múltiplos imóveis via unidadeDetails ou complemento
            let details = os.unidadeDetails || os['unidadeDetails'];
            if (typeof details === 'string' && details.startsWith('[')) {
                try { details = JSON.parse(details); } catch (e) { details = []; }
            }

            let imovelCount = 1;
            if (Array.isArray(details) && details.length > 0) {
                imovelCount = details.length;
            } else {
                const imoveis = typeof complemento === 'string'
                    ? complemento.split(',').map(s => s.trim()).filter(s => s)
                    : (Array.isArray(complemento) ? complemento : []);
                if (imoveis.length > 1) {
                    imovelCount = imoveis.length;
                } else {
                    // Fallback: contar checklists vinculados
                    const clLinked = this.getVal(os, ['checklistVinculado', 'Checklist Vinculado', 'checklist_id']) || '';
                    const clIds = typeof clLinked === 'string' ? clLinked.split(',').map(s => s.trim()).filter(s => s) : [];
                    imovelCount = clIds.length > 1 ? clIds.length : 1;
                }
            }

            const statusEmoji = status.includes('finalizada') ? '✅' : (status.includes('andamento') ? '🔧' : '📋');
            const countLabel = imovelCount > 1 ? ` (${imovelCount} imóveis)` : '';

            // Adiciona opção
            select.appendChild(new Option(`${statusEmoji} OS ${osNumber} - ${complemento || 'Sem Local'}${countLabel}`, osNumber));
        });
    }

    loadOSTracker(osNumber) {
        const grid = document.getElementById('osTrackerGrid');
        const summary = document.getElementById('osTrackerSummary');

        if (!osNumber) {
            grid.innerHTML = `
                <div class="os-tracker-empty">
                    <i class="fas fa-house-chimney-window"></i>
                    <p>Selecione uma OS para ver os imóveis em reforma</p>
                </div>
            `;
            summary.classList.add('hidden');
            return;
        }

        // Encontrar a OS
        const os = this.osData.find(o => {
            const num = this.getVal(o, ['numeroOS', 'Nº OS', 'N° OS', 'OS', 'id', 'ID']);
            return num && num.toString() === osNumber.toString();
        });

        if (!os) {
            grid.innerHTML = '<p class="empty-msg">OS não encontrada.</p>';
            return;
        }

        // DEBUG: Mostra todos os campos disponíveis na OS
        console.log('🔍 OS encontrada - Campos disponíveis:', Object.keys(os));
        console.log('🔍 OS dados completos:', os);

        // Obter imóveis da OS via múltiplas estratégias
        // Estratégia 1: unidadeDetails com checklistId -> buscar complemento do checklist
        let details = os.unidadeDetails || os['unidadeDetails'];
        if (typeof details === 'string' && details.startsWith('[')) {
            try { details = JSON.parse(details); } catch (e) { details = []; }
        }
        if (!Array.isArray(details)) details = [];

        let imoveis = [];

        if (details.length > 0) {
            // Buscar o complemento de cada checklist referenciado no unidadeDetails
            details.forEach(d => {
                const clId = d.checklistId || d.checklist_id || '';
                if (clId) {
                    const cl = this.checklistData.find(c => {
                        const cId = this.getVal(c, ['numeroChecklist', 'Nº Checklist', 'id', 'ID']) || '';
                        return cId.toString() === clId.toString();
                    });
                    if (cl) {
                        const comp = this.getVal(cl, ['complemento', 'Complemento', 'Localizacao', 'Local']) || '';
                        if (comp) imoveis.push(comp.toString().trim());
                    }
                }
            });
            console.log('🏠 Imóveis via unidadeDetails checklistId:', imoveis);
        }

        // Estratégia 2: Complemento da OS (comma-separated)
        if (imoveis.length === 0) {
            const complemento = this.getVal(os, ['complemento', 'complementoOS', 'Complemento', 'Localizacao', 'Local']) || '';
            imoveis = typeof complemento === 'string'
                ? complemento.split(',').map(s => s.trim()).filter(s => s)
                : (Array.isArray(complemento) ? complemento : []);
            console.log('🏠 Imóveis via complemento split:', imoveis, 'raw:', complemento);
        }

        // Estratégia 3: Checklist Vinculado (pegar complementos dos checklists linkados)
        if (imoveis.length === 0) {
            const clLinked = this.getVal(os, ['checklistVinculado', 'Checklist Vinculado', 'checklist_id']) || '';
            const clIds = typeof clLinked === 'string' ? clLinked.split(',').map(s => s.trim()).filter(s => s) : [];
            clIds.forEach(id => {
                const cl = this.checklistData.find(c => {
                    const cId = this.getVal(c, ['numeroChecklist', 'Nº Checklist', 'id', 'ID']) || '';
                    return cId.toString() === id.toString();
                });
                if (cl) {
                    const comp = this.getVal(cl, ['complemento', 'Complemento', 'Localizacao', 'Local']) || '';
                    if (comp) imoveis.push(comp.toString().trim());
                }
            });
            console.log('🏠 Imóveis via Checklist Vinculado:', imoveis);
        }

        // Obter itens de serviço da OS (PROGRESSO REAL DA OBRA)
        let itensServico = this.getVal(os, ['itensServico', 'Itens_Serviço', 'Itens de Serviço', 'itens_servico', 'ItensServico']) || [];
        console.log('🔍 Itens_Serviço bruto:', itensServico, 'Tipo:', typeof itensServico);

        if (typeof itensServico === 'string') {
            try { itensServico = JSON.parse(itensServico); } catch (e) {
                console.error('❌ Erro ao parsear itensServico:', e);
                itensServico = [];
            }
        }
        if (!Array.isArray(itensServico)) itensServico = [];

        console.log('🔍 Itens_Serviço após parse:', itensServico.length, 'itens');

        // Data de abertura da OS
        const dataAberturaRaw = this.getVal(os, ['dataAbertura', 'Data Abertura', 'data_abertura', 'Data']);
        const dataAbertura = dataAberturaRaw ? new Date(dataAberturaRaw) : null;
        const diasEmObra = dataAbertura && !isNaN(dataAbertura.getTime())
            ? Math.ceil((new Date() - dataAbertura) / (1000 * 60 * 60 * 24))
            : 0;

        // Se não tem imóveis específicos, mostra a OS como um todo
        if (imoveis.length === 0) {
            // Calcula progresso geral da OS
            const totalItens = itensServico.length;
            // Verifica concluido: boolean true ou string 'true'
            const itensConcluidos = itensServico.filter(i => i && (i.concluido === true || i.concluido === 'true')).length;
            const progress = totalItens > 0 ? Math.round((itensConcluidos / totalItens) * 100) : 0;

            console.log('📊 OS Tracker Debug:', { osNumber, totalItens, itensConcluidos, progress, itensServico });

            const houseData = [{
                casa: 'OS Completa',
                progress,
                totalItens,
                itensConcluidos,
                diasEmObra,
                dataUltimoUpdate: dataAbertura
            }];

            // Atualizar resumo
            summary.classList.remove('hidden');
            document.getElementById('osSummaryCasas').textContent = 1;
            document.getElementById('osSummaryProgress').textContent = progress + '%';
            document.getElementById('osSummaryConcluidas').textContent = progress >= 100 ? 1 : 0;
            document.getElementById('osSummaryDias').textContent = diasEmObra;

            grid.innerHTML = houseData.map(h => this.renderHouseCard(h, osNumber)).join('');
            return;
        }

        // Calcular progresso por imóvel baseado nos itens de serviço
        const houseData = imoveis.map(imovel => {
            // Filtrar itens que pertencem a este imóvel
            const imovelItens = itensServico.filter(item => {
                if (item.propertyName && item.propertyName === imovel) return true;
                if (item.propertyId && item.propertyId.toString().includes(imovel)) return true;
                if (item.descricao && item.descricao.toLowerCase().includes(imovel.toLowerCase())) return true;
                return false;
            });

            // Se não encontrou itens específicos, divide igualmente
            const itensParaImovel = imovelItens.length > 0 ? imovelItens : [];
            const divisor = imovelItens.length > 0 ? 1 : imoveis.length;

            const totalItens = Math.ceil(itensParaImovel.length / divisor);
            const itensConcluidos = itensParaImovel.filter(i => i && (i.concluido === true || i.concluido === 'true')).length;
            const itensImovelConcluidos = imovelItens.length > 0
                ? itensConcluidos
                : Math.ceil(itensConcluidos / divisor);

            const progress = totalItens > 0 ? Math.round((itensImovelConcluidos / totalItens) * 100) : 0;

            return {
                casa: imovel,
                progress: Math.min(progress, 100),
                totalItens,
                itensConcluidos: itensImovelConcluidos,
                diasEmObra,
                dataUltimoUpdate: dataAbertura,
                checklistCount: imovelItens.length > 0 ? 1 : Math.ceil(itensServico.length / imoveis.length)
            };
        });

        // Atualizar resumo
        summary.classList.remove('hidden');
        document.getElementById('osSummaryCasas').textContent = imoveis.length;

        const avgProgress = houseData.reduce((sum, h) => sum + h.progress, 0) / houseData.length;
        document.getElementById('osSummaryProgress').textContent = Math.round(avgProgress) + '%';

        const concluidas = houseData.filter(h => h.progress >= 100).length;
        document.getElementById('osSummaryConcluidas').textContent = concluidas;

        document.getElementById('osSummaryDias').textContent = diasEmObra;

        // Renderizar cards
        grid.innerHTML = houseData.map(h => this.renderHouseCard(h, osNumber)).join('');
    }

    // Método para forçar recarga dos dados e atualizar o painel
    async refreshOSTracker() {
        const select = document.getElementById('osTrackerSelect');
        const currentOS = select ? select.value : '';

        showLoading(true);
        showToast('🔄 Atualizando dados...', 'info');

        try {
            // Força recarga dos dados do servidor
            await googleSheetsService.fetchAllData(true);

            // Recarrega dados no dashboard
            await this.loadData(true);

            // Reinicializa o seletor de OS
            this.initOSTrackerSelect();

            // Se tinha uma OS selecionada, recarrega ela
            if (currentOS && select) {
                select.value = currentOS;
                this.loadOSTracker(currentOS);
            }

            showToast('✅ Dados atualizados!', 'success');
        } catch (error) {
            console.error('Erro ao atualizar OS Tracker:', error);
            showToast('❌ Erro ao atualizar dados', 'error');
        } finally {
            showLoading(false);
        }
    }

    renderHouseCard(houseData, osNumber) {
        const statusClass = houseData.progress >= 100 ? 'completed' : (houseData.progress >= 50 ? 'in-progress' : 'starting');
        const statusLabel = houseData.progress >= 100 ? 'Concluída' : (houseData.progress >= 50 ? 'Em Progresso' : 'Iniciando');
        const progressClass = this.getProgressClass(houseData.progress);

        // Mini sparkline (últimos 7 dias de evolução)
        const sparkline = this.getSparklineHTML(houseData.progressHistory);

        const lastChecklistDate = houseData.dataUltimoChecklist
            ? houseData.dataUltimoChecklist.toLocaleDateString('pt-BR')
            : 'N/D';

        return `
            <div class="house-card ${statusClass}" onclick="dashboardModule.openHouseDetail('${houseData.casa}', '${osNumber}')">
                <div class="house-card-header">
                    <div class="house-name">
                        <i class="fas fa-home"></i>
                        ${houseData.casa}
                    </div>
                    <span class="house-badge ${statusClass}">${statusLabel}</span>
                </div>

                <div class="house-progress">
                    <div class="progress-info">
                        <span class="progress-percent">${houseData.progress}%</span>
                        <span class="progress-items">${houseData.itensConcluidos}/${houseData.totalItens} itens</span>
                    </div>
                    <div class="house-progress-bar">
                        <div class="house-progress-fill ${progressClass}" style="width: ${houseData.progress}%"></div>
                    </div>
                </div>

                <div class="house-stats">
                    <div class="house-stat">
                        <i class="fas fa-calendar"></i>
                        ${lastChecklistDate}
                    </div>
                    <div class="house-stat">
                        <i class="fas fa-clock"></i>
                        ${houseData.diasEmObra} dias
                    </div>
                    <div class="house-stat">
                        <i class="fas fa-clipboard-check"></i>
                        ${houseData.checklistCount} check(s)
                    </div>
                </div>

                <div class="house-sparkline" title="Evolução últimos registros">
                    ${sparkline}
                </div>
            </div>
        `;
    }

    getProgressClass(progress) {
        if (progress >= 75) return 'high';
        if (progress >= 40) return 'medium';
        return '';
    }

    getSparklineHTML(progressHistory) {
        if (!progressHistory || progressHistory.length === 0) {
            // Valores placeholder
            return Array(7).fill(0).map((_, i) =>
                `<div class="sparkline-bar" style="height: 5px"></div>`
            ).join('');
        }

        const maxProgress = Math.max(...progressHistory.map(h => h.progress), 1);

        // Preencher até 7 barras
        const bars = [];
        for (let i = 0; i < 7; i++) {
            const idx = progressHistory.length - 7 + i;
            if (idx >= 0 && idx < progressHistory.length) {
                const h = progressHistory[idx];
                const height = Math.max(5, (h.progress / 100) * 30);
                const isLast = i === 6 || idx === progressHistory.length - 1;
                bars.push(`<div class="sparkline-bar ${isLast ? 'active' : ''}" style="height: ${height}px" title="${h.progress}%"></div>`);
            } else {
                bars.push(`<div class="sparkline-bar" style="height: 5px"></div>`);
            }
        }

        return bars.join('');
    }

    openHouseDetail(casa, osNumber) {
        // Criar modal se não existir
        let modal = document.getElementById('houseDetailModal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'houseDetailModal';
            modal.className = 'house-detail-modal';
            modal.innerHTML = `
                <div class="house-detail-content">
                    <div class="house-detail-header">
                        <h3 id="houseDetailTitle">Detalhes da Casa</h3>
                        <button class="btn-close-modal" onclick="dashboardModule.closeHouseDetail()">&times;</button>
                    </div>
                    <div class="house-detail-body" id="houseDetailBody">
                        <!-- Conteúdo dinâmico -->
                    </div>
                </div>
            `;
            document.body.appendChild(modal);
        }

        document.getElementById('houseDetailTitle').textContent = `🏠 ${casa}`;

        // 1. Buscar OS vinculada (Prioridade por Número)
        let osLinked = null;
        if (osNumber) {
            osLinked = this.osData.find(o => {
                const num = this.getVal(o, ['numeroOS', 'Nº OS', 'N° OS', 'OS', 'id', 'ID']);
                return num && String(num).trim() === String(osNumber).trim();
            });
        }

        // Fallback: Tenta achar OS pelo nome da casa (se não for Múltiplos ou se osNumber falhou)
        if (!osLinked) {
            osLinked = this.osData.find(o => {
                const osLocal = this.getVal(o, ['complemento', 'complementoOS', 'Complemento', 'Localizacao', 'Local']);
                return osLocal && String(osLocal).toLowerCase() === String(casa).toLowerCase();
            });
        }

        // 2. Buscar Checklists (Prioridade por Vínculo da OS)
        let casaChecklists = [];

        if (osLinked) {
            const linkedIds = GoogleSheetsService.getLinkedChecklistIds(osLinked);
            if (linkedIds.length > 0) {
                // Busca por ID (Normalizado)
                casaChecklists = this.checklistData.filter(ck => {
                    const cId = this.getVal(ck, ['id', 'ID', 'numeroChecklist', 'Nº Checklist']);
                    const normId = GoogleSheetsService.normalizeId(cId);
                    return linkedIds.includes(normId);
                });
            }
        }

        // Fallback: Busca por Nome (Legado ou Sem OS)
        if (casaChecklists.length === 0) {
            casaChecklists = this.checklistData.filter(ck => {
                const ckLocal = this.getVal(ck, ['complemento', 'Complemento', 'Localizacao', 'Local', 'complementoOS']);
                return ckLocal && ckLocal.toString().toLowerCase().includes(casa.toLowerCase());
            });
        }

        // Ordenar por data (mais recente primeiro)
        casaChecklists.sort((a, b) => {
            const dateRawA = this.getVal(a, ['Data Inspeção', 'Data Registro', 'dataInspecao', 'data', 'Data']);
            const dateRawB = this.getVal(b, ['Data Inspeção', 'Data Registro', 'dataInspecao', 'data', 'Data']);
            const dateA = dateRawA ? new Date(dateRawA) : new Date(0);
            const dateB = dateRawB ? new Date(dateRawB) : new Date(0);
            return dateB - dateA;
        });

        // 3. Renderizar HTML
        let osProgressHtml = '';
        if (osLinked) {
            const itensServicoRaw = this.getVal(osLinked, ['itensServico', 'Itens_Serviço', 'Itens de Serviço', 'itens_servico']) || [];
            let itensServico = [];
            try { itensServico = typeof itensServicoRaw === 'string' ? JSON.parse(itensServicoRaw) : itensServicoRaw; } catch (e) { itensServico = []; }

            if (Array.isArray(itensServico) && itensServico.length > 0) {
                const totalOS = itensServico.length;
                const concluidosOS = itensServico.filter(i => i && (i.concluido === true || i.concluido === 'true')).length;
                const progressOS = Math.round((concluidosOS / totalOS) * 100);
                const statusOS = progressOS >= 100 ? 'CONCLUÍDA' : (progressOS > 0 ? 'EM ANDAMENTO' : 'INICIANDO');
                const statusColor = progressOS >= 100 ? 'var(--success-color)' : (progressOS > 0 ? 'var(--primary-color)' : 'var(--warning-color)');

                osProgressHtml = `
                    <div style="background: #fff; padding: 1.25rem; border-radius: 12px; margin-bottom: 1.5rem; box-shadow: 0 4px 6px rgba(0,0,0,0.05); border: 1px solid #e2e8f0;">
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
                            <h4 style="margin: 0; color: var(--text-primary); display: flex; align-items: center; gap: 0.5rem;">
                                🛠️ Andamento da Reforma
                            </h4>
                            <span style="background: ${statusColor}15; color: ${statusColor}; padding: 4px 12px; border-radius: 20px; font-size: 0.75rem; font-weight: 700;">
                                ${statusOS}
                            </span>
                        </div>
                        
                        <div style="display: flex; align-items: flex-end; justify-content: space-between; margin-bottom: 0.5rem;">
                            <span style="font-size: 2rem; font-weight: 700; color: ${statusColor}; line-height: 1;">${progressOS}%</span>
                            <span style="color: var(--text-secondary); font-size: 0.9rem;">${concluidosOS}/${totalOS} etapas concluídas</span>
                        </div>

                        <div style="height: 10px; background: #e2e8f0; border-radius: 50px; overflow: hidden;">
                            <div style="width: ${progressOS}%; height: 100%; background: ${statusColor}; border-radius: 50px; transition: width 1s ease;"></div>
                        </div>
                        
                        <div style="margin-top: 1rem; padding-top: 1rem; border-top: 1px solid #f1f5f9; font-size: 0.85rem; color: var(--text-secondary);">
                            <p style="margin: 0;"><strong>OSVinculada:</strong> #${this.getVal(osLinked, ['numeroOS', 'Nº OS']) || 'S/N'}</p>
                        </div>
                    </div>
                    `;
            }
        }

        const body = document.getElementById('houseDetailBody');
        body.innerHTML = `
                ${osProgressHtml}

                <div style="margin-bottom: 1rem;">
                    <strong>Dados Gerais:</strong> ${osNumber ? `OS #${osNumber}` : 'Sem OS direta'} | <strong>Checklists:</strong> ${casaChecklists.length}
                </div>

                <div style="background: #f8fafc; padding: 1rem; border-radius: 8px; border-left: 4px solid var(--info-color); margin-bottom: 1.5rem;">
                    <p style="margin: 0; font-size: 0.9rem; color: var(--text-secondary);">
                        <strong>💡 Nota:</strong> A porcentagem abaixo refere-se à <em>nota de inspeção</em> (itens conformes no momento da vistoria), não ao progresso da obra.
                    </p>
                </div>

                <h4 style="margin-bottom: 0.75rem; color: var(--primary-color);">📋 Histórico de Inspeções (Checklists)</h4>

                ${casaChecklists.length === 0 ? '<p>Nenhum checklist encontrado.</p>' : ''}

                ${casaChecklists.map(ck => {
            const ckId = this.getVal(ck, ['id', 'ID', 'numeroChecklist']) || 'S/N';
            const ckDateRaw = this.getVal(ck, ['Data Inspeção', 'Data Registro', 'dataInspecao', 'data', 'Data']);
            const ckDate = ckDateRaw ? new Date(ckDateRaw) : null;
            const dateStr = (ckDate && !isNaN(ckDate.getTime())) ? ckDate.toLocaleDateString('pt-BR') : 'Data N/D';

            // Tenta obter o nome da unidade específica
            const ckLocal = this.getVal(ck, ['complemento', 'Complemento', 'Localizacao', 'Local']) || 'Unidade sem nome';

            // Extrair progresso
            const itensRaw = ck.Itens_JSON || ck.itens || ck.items || '[]';
            let itens = [];
            try {
                const parsed = typeof itensRaw === 'string' ? JSON.parse(itensRaw) : itensRaw;
                itens = Array.isArray(parsed) ? parsed : (typeof parsed === 'object' && parsed !== null ? Object.values(parsed) : []);
            } catch (e) { itens = []; }

            const total = itens.length;
            const concluidos = total > 0 ? itens.filter(i => i && (i.value === true || i.value === 'Conforme' || i.checked === true || i.checked === 'true')).length : 0;
            const progress = total > 0 ? Math.round((concluidos / total) * 100) : 0;

            return `
                        <div style="background: #fff; padding: 1rem; border-radius: 8px; margin-bottom: 0.75rem; border: 1px solid #e2e8f0; border-left: 3px solid ${progress >= 75 ? 'var(--success-color)' : (progress >= 40 ? 'var(--warning-color)' : 'var(--danger-color)')};">
                            <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
                                <strong>#${ckId}</strong>
                                <span style="color: var(--text-secondary); font-size: 0.85rem;">${dateStr}</span>
                            </div>
                            <div style="margin-bottom: 0.5rem; font-weight: 600; color: var(--primary-color);">
                                📍 ${ckLocal}
                            </div>
                            <div style="display: flex; align-items: center; gap: 0.5rem;">
                                <div style="flex: 1; height: 6px; background: #e2e8f0; border-radius: 50px; overflow: hidden;">
                                    <div style="width: ${progress}%; height: 100%; background: ${progress >= 75 ? 'var(--success-color)' : (progress >= 40 ? 'var(--warning-color)' : 'var(--danger-color)')}; border-radius: 50px;"></div>
                                </div>
                                <span style="font-weight: 600; font-size: 0.85rem;">${progress}%</span>
                            </div>
                            <div style="margin-top: 0.5rem; font-size: 0.8rem; color: var(--text-secondary);">
                                Nota de Inspeção: ${concluidos}/${total} itens conformes
                            </div>
                        </div>
                    `;
        }).join('')}
            `;

        modal.classList.add('active');
    }

    closeHouseDetail() {
        const modal = document.getElementById('houseDetailModal');
        if (modal) modal.classList.remove('active');
    }

    refreshOSTracker() {
        const select = document.getElementById('osTrackerSelect');
        if (select && select.value) {
            this.loadOSTracker(select.value);
        }
        showToast('🔄 Dados atualizados!', 'success');
    }
}

const dashboardModule = new DashboardModule();
window.dashboardModule = dashboardModule; // Expor globalmente para botões HTML
