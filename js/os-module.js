// OS (Ordem de Serviço) Module Logic

class OSModule {
    constructor() {
        console.log('🚀 OSModule class initialized');
        this.currentOS = null;
        this.itensServico = [];
        this.signatures = {};
        this.signaturePads = {}; // Fix for TypeError: Cannot read properties of undefined
        this.itemCounter = 0;
        this.isEditMode = false;
    }

    // Initialize the OS module
    init() {
        this.renderForm();
        this.setupEventListeners();
        this.loadAddresses();
        this.loadModels(); // Added to populate model select
        this.loadChecklists();
        this.setDefaultValues();
        this.initSignatures();
    }

    // Load available models from the main checklist select
    loadModels() {
        const osSelect = document.getElementById('modeloOS');
        const ckSelect = document.getElementById('modelo');
        if (osSelect && ckSelect) {
            osSelect.innerHTML = ckSelect.innerHTML;
        }
    }

    // Set default values
    setDefaultValues() {
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('dataAbertura').value = today;

        // Generate OS number (will be updated when saving)
        this.generateNewOSNumber();
    }

    // Generate new OS number
    async generateNewOSNumber() {
        try {
            if (typeof appState !== 'undefined' && appState.isTestMode) {
                const newNumber = generateOSNumber(0);
                document.getElementById('numeroOS').value = newNumber;
                return newNumber;
            }

            const { yearMonth } = OS_CONFIG.getCurrentYearMonth();
            const lastNumber = localStorage.getItem('lastOSNumber_' + yearMonth) || 0;
            const nextSequential = parseInt(lastNumber);

            const newNumber = generateOSNumber(nextSequential);
            document.getElementById('numeroOS').value = newNumber;

            return newNumber;
        } catch (error) {
            console.error('Erro ao gerar número da OS:', error);
            const fallbackNumber = generateOSNumber(Date.now() % 1000);
            document.getElementById('numeroOS').value = fallbackNumber;
            return fallbackNumber;
        }
    }

    // Increment OS number only in production
    incrementOSNumber() {
        if (typeof appState !== 'undefined' && appState.isTestMode) return;

        const { yearMonth } = OS_CONFIG.getCurrentYearMonth();
        const lastNumber = localStorage.getItem('lastOSNumber_' + yearMonth) || 0;
        localStorage.setItem('lastOSNumber_' + yearMonth, parseInt(lastNumber) + 1);
        this.generateNewOSNumber();
    }

    // New: Sync OS number with Google Sheets
    async syncOSNumber() {
        try {
            console.log('🔄 Sincronizando numeração de OS...');
            const data = await googleSheetsService.fetchAllData();
            if (data && data.ordens_servico) {
                const { yearMonth } = OS_CONFIG.getCurrentYearMonth();
                let maxNumber = 0;

                data.ordens_servico.forEach(os => {
                    const id = String(os['Nº OS'] || os.numeroOS || '');
                    if (id.startsWith(yearMonth)) {
                        const numPart = id.substring(6); // Pega o XXX após YYYYMM
                        const num = parseInt(numPart);
                        if (!isNaN(num) && num > maxNumber) {
                            maxNumber = num;
                        }
                    }
                });

                const currentLocal = parseInt(localStorage.getItem('lastOSNumber_' + yearMonth) || 0);
                if (maxNumber > currentLocal) {
                    console.log(`📈 Atualizando contador de OS: ${currentLocal} -> ${maxNumber}`);
                    localStorage.setItem('lastOSNumber_' + yearMonth, maxNumber);
                    this.generateNewOSNumber();
                }
            }
        } catch (e) {
            console.error('Erro ao sincronizar numeração de OS:', e);
        }
    }

    // Load addresses (same as checklist)
    // Load all addresses for selects
    async loadAddresses(force = false) {
        const select = document.getElementById('complementoOS');
        if (!select) return;

        try {
            const select = document.getElementById('localizacaoOS');
            if (!select) return;

            // Se force for false e já temos itens no select, não recarrega (exceto se vazio)
            if (!force && select.options.length > 2) {
                console.log('⚡ Utilizando endereços já carregados no OS Module');
                return;
            }

            console.log('📡 OS: Carregando endereços...');
            const addresses = await googleSheetsService.fetchAddresses();
            select.innerHTML = '<option value="">Selecione o endereço...</option>';

            if (!addresses || addresses.length === 0) {
                select.innerHTML += '<option value="" disabled>Nenhum endereço encontrado</option>';
                return;
            }

            addresses.forEach(addr => {
                const option = document.createElement('option');
                const val = googleSheetsService.getComplementoValue(addr);
                if (val) {
                    option.value = val;
                    option.textContent = val;
                    select.appendChild(option);
                }
            });
        } catch (error) {
            console.error('Erro ao carregar endereços na OS:', error);
            const select = document.getElementById('localizacaoOS'); // Re-get in catch block
            if (select) select.innerHTML = '<option value="">Erro ao carregar</option>';
        }
    }

    // Load checklists for linking
    async loadChecklists(force = false) {
        const select = document.getElementById('checklistVinculado'); // Hidden select
        const container = document.getElementById('checklistOptionsContainer'); // Custom widget container

        try {
            // Se force for false e já temos dados no dashboard/cache, aproveita
            const data = await googleSheetsService.fetchAllData(force); // Fetch with force parameter
            const savedChecklists = googleSheetsService.getSavedChecklists();

            // If not forced and we already have options, and data is available, skip re-rendering
            if (!force && select && select.options.length > 0 && savedChecklists.length > 0) {
                console.log('📡 OS: Usando checklists já carregados');
                return;
            }

            if (select) select.innerHTML = '';
            if (container) container.innerHTML = '';

            if (savedChecklists.length === 0) {
                if (container) container.innerHTML = '<div style="padding:10px; text-align:center; color:#94a3b8;">Nenhum checklist disponível ainda</div>';
                return;
            }

            // --- ROBUST FILTERING: Source of Truth ---
            // 1. Get all existing OS records
            const allOS = data.ordens_servico || [];

            // 2. Build a Set of ALL checklist IDs that are already linked to ANY OS
            const linkedChecklistIDs = new Set();

            allOS.forEach(os => {
                // Skip if this is the OS currently being edited (we want to show its own checklists)
                const editingOSVal = document.getElementById('numeroOS')?.value;
                const currentOSVal = (os.numeroOS || os['Nº OS'] || '').toString();

                if (this.isEditMode && editingOSVal && currentOSVal === editingOSVal) {
                    return; // Don't blacklist checklists from the current OS
                }

                // Extract linked IDs from this OS robustly
                const vinculados = GoogleSheetsService.getLinkedChecklistIds(os);
                vinculados.forEach(id => linkedChecklistIDs.add(id));
            });

            console.log('🔒 Checklists já vinculados (Blacklist):', linkedChecklistIDs);

            savedChecklists.forEach(ck => {
                const id = ck.id || ck.ID || ck.numeroChecklist || ck['Nº Checklist'] || ck.checklistId;
                const idNorm = GoogleSheetsService.normalizeId(id);

                // FILTERING LOGIC: Check against the Source of Truth Blacklist using Normalized IDs
                if (idNorm && linkedChecklistIDs.has(idNorm)) {
                    // It is already linked to another OS. Skip it.
                    return;
                }

                const displayId = ck.numeroChecklist || ck['Nº Checklist'] || id || 'S/N';
                const modelo = ck.modelo || ck.Modelo || ck['Modelo'] || ck['Local do Imóvel'] || 'N/I';
                const complemento = ck.complemento || ck.Localizacao || ck['Complemento'] || 'Sem local';
                const displayText = `${displayId} | ${modelo} - ${complemento}`;

                // Populate hidden select
                if (select) {
                    const option = document.createElement('option');
                    option.value = id;
                    option.textContent = displayText;
                    select.appendChild(option);
                }

                // Populate custom widget
                if (container) {
                    const label = document.createElement('label');
                    label.className = 'multi-select-option';
                    label.innerHTML = `
                        <input type="checkbox" value="${id}" onchange="osModule.updateSelectedChecklists()">
                        <span>${displayText}</span>
                    `;
                    container.appendChild(label);
                }
            });

        } catch (error) {
            console.error('Erro ao carregar checklists:', error);
            if (container) container.innerHTML = '<div style="padding:10px; text-align:center; color:#ef4444;">Erro ao carregar</div>';
        }
    }
    // --- CUSTOM CHECKLIST WIDGET METHODS ---
    toggleChecklistDropdown() {
        const wrapper = document.getElementById('checklistWrapper');
        const dropdown = document.getElementById('checklistDropdown');
        const trigger = wrapper ? wrapper.querySelector('.multi-select-trigger') : null;
        if (wrapper && dropdown && trigger) {
            const isOpening = !dropdown.classList.contains('active');
            wrapper.classList.toggle('open');
            dropdown.classList.toggle('active');

            if (isOpening) {
                // Position dropdown as fixed to guarantee visibility over everything
                const rect = trigger.getBoundingClientRect();
                const viewportH = window.innerHeight;
                const spaceBelow = viewportH - rect.bottom;
                const maxH = Math.min(Math.max(spaceBelow - 10, 200), 500);

                dropdown.style.position = 'fixed';
                dropdown.style.top = rect.bottom + 'px';
                dropdown.style.left = rect.left + 'px';
                dropdown.style.width = rect.width + 'px';
                dropdown.style.maxHeight = maxH + 'px';
                dropdown.style.zIndex = '99999';

                // Focus search input
                const searchInput = dropdown.querySelector('input[type="text"]');
                if (searchInput) setTimeout(function() { searchInput.focus(); }, 50);

                // Close when clicking outside
                const closeHandler = function(e) {
                    if (!wrapper.contains(e.target) && !dropdown.contains(e.target)) {
                        wrapper.classList.remove('open');
                        dropdown.classList.remove('active');
                        dropdown.style.position = '';
                        dropdown.style.top = '';
                        dropdown.style.left = '';
                        dropdown.style.width = '';
                        dropdown.style.maxHeight = '';
                        document.removeEventListener('click', closeHandler);
                    }
                };
                setTimeout(function() { document.addEventListener('click', closeHandler); }, 0);

                // Reposition on scroll
                const scrollHandler = function() {
                    if (!dropdown.classList.contains('active')) {
                        window.removeEventListener('scroll', scrollHandler, true);
                        return;
                    }
                    const newRect = trigger.getBoundingClientRect();
                    dropdown.style.top = newRect.bottom + 'px';
                    dropdown.style.left = newRect.left + 'px';
                    dropdown.style.width = newRect.width + 'px';
                };
                window.addEventListener('scroll', scrollHandler, true);
            } else {
                // Reset styles when closing
                dropdown.style.position = '';
                dropdown.style.top = '';
                dropdown.style.left = '';
                dropdown.style.width = '';
                dropdown.style.maxHeight = '';
            }
        }
    }

    filterChecklistOptions(term) {
        const options = document.querySelectorAll('.multi-select-option');
        const lowerTerm = term.toLowerCase();
        options.forEach(opt => {
            const text = opt.querySelector('span').textContent.toLowerCase();
            opt.style.display = text.includes(lowerTerm) ? 'flex' : 'none';
        });
    }

    updateSelectedChecklists(skipAutoFill = false) {
        const container = document.getElementById('checklistOptionsContainer');
        const checkboxes = container.querySelectorAll('input[type="checkbox"]:checked');
        const label = document.getElementById('checklistSelectedLabel');
        const hiddenSelect = document.getElementById('checklistVinculado');

        const count = checkboxes.length;
        const savedChecklists = googleSheetsService.getSavedChecklists();

        // Update Label
        if (count === 0) {
            label.textContent = '🔍 Vincular Checklists...';
            label.style.color = '#475569';
        } else {
            label.textContent = `${count} selecionado(s)`;
            label.style.color = 'var(--primary-color)';
            label.style.fontWeight = '600';
        }

        // NOVO: Renderizar Resumo na Barra Lateral
        this.renderSelectedChecklistsSidebar(Array.from(checkboxes).map(cb => {
            const id = cb.value;
            const ck = savedChecklists.find(c => (c.id || c.ID || c.numeroChecklist).toString() === id);
            return ck;
        }).filter(ck => ck));

        // Sync with hidden select for form submission
        if (hiddenSelect) {
            Array.from(hiddenSelect.options).forEach(opt => {
                opt.selected = Array.from(checkboxes).some(cb => cb.value === opt.value);
            });
        }

        // Se estamos apenas carregando dados existentes, não queremos sobrescrever o que já está na tela
        if (skipAutoFill) return;

        // Trigger Import Logic
        const selectedIds = Array.from(checkboxes).map(cb => cb.value);
        const selectedChecklists = savedChecklists.filter(ck => {
            const id = (ck.id || ck.ID).toString();
            return selectedIds.includes(id);
        });

        if (selectedChecklists.length > 0) {
            // Update model and location based on the LAST selected
            const lastChecklist = selectedChecklists[selectedChecklists.length - 1];

            // Update Location (Multi-select support)
            const locationField = document.getElementById('complementoOS');
            if (locationField) {
                // Collect unique locations from all selected checklists
                const uniqueLocations = [...new Set(selectedChecklists.map(ck => googleSheetsService.getComplementoValue(ck)).filter(l => l))];

                if (uniqueLocations.length > 1) {
                    // Múltiplos locais detectados
                    const multiLabel = `Múltiplos Locais (${uniqueLocations.length} unidades)`;

                    // Verifica se já existe a opção, senão cria
                    let multiOpt = Array.from(locationField.options).find(opt => opt.value === multiLabel);
                    if (!multiOpt) {
                        multiOpt = document.createElement('option');
                        multiOpt.value = multiLabel;
                        multiOpt.textContent = multiLabel;
                        locationField.insertBefore(multiOpt, locationField.firstChild); // Coloca no topo
                    }
                    locationField.value = multiLabel;

                } else if (uniqueLocations.length === 1) {
                    // Apenas um local
                    const loc = uniqueLocations[0];
                    let optionExists = Array.from(locationField.options).some(opt => opt.value === loc);
                    if (!optionExists) {
                        const newOpt = document.createElement('option');
                        newOpt.value = loc;
                        newOpt.textContent = loc;
                        locationField.appendChild(newOpt);
                    }
                    locationField.value = loc;
                }
            }

            // Update Model (Keep logic for last selected or consensus?)
            // For now, keep last selected to avoid conflicts, or maybe disable if mixed
            const modelField = document.getElementById('modeloOS');
            // lastChecklist já foi definido acima
            const modelValue = lastChecklist.modelo || lastChecklist.Modelo;
            if (modelField && modelValue) {
                let optionExists = Array.from(modelField.options).some(opt => opt.value === modelValue);
                if (!optionExists) {
                    const newOpt = document.createElement('option');
                    newOpt.value = modelValue;
                    newOpt.textContent = modelValue;
                    modelField.appendChild(newOpt);
                }
                modelField.value = modelValue;
            }

            // Import Items (Só faz se não estivermos no carregamento inicial)
            this.importChecklistItems(selectedChecklists);

            // NOVO: Renderiza detalhes por unidade
            this.renderUnitDetails(selectedChecklists);
        } else {
            // Se nenhum checklist selecionado, esconde
            const container = document.getElementById('unitDetailsContainer');
            if (container) container.classList.add('hidden');
        }
    }

    // Renderiza a barra lateral de checklists selecionados (layout lado a lado)
    renderSelectedChecklistsSidebar(checklists) {
        const sidebar = document.getElementById('selectedChecklistsSidebar');
        if (!sidebar) return;

        if (!checklists || checklists.length === 0) {
            sidebar.innerHTML = `
                <div class="sidebar-empty-state">
                    <i class="fas fa-clipboard-list"></i>
                    <p>Nenhum checklist selecionado</p>
                </div>`;
            return;
        }

        let html = '<div class="selected-items-list">';
        checklists.forEach(ck => {
            const id = ck.id || ck.ID || 'S/N';
            const comp = googleSheetsService.getComplementoValue(ck) || 'Sem Localização';
            const model = ck.modelo || ck.Modelo || 'Mão de Obra';

            html += `
                <div class="selected-ck-item">
                    <div class="ck-item-info">
                        <span class="ck-item-id">#${id}</span>
                        <div class="ck-item-text">
                            <span class="ck-item-loc">${comp}</span>
                            <span class="ck-item-mod">${model}</span>
                        </div>
                    </div>
                    <button type="button" class="btn-remove-ck" onclick="osModule.uncheckById('${id}')" title="Desvincular">
                        <i class="fas fa-times"></i>
                    </button>
                </div>`;
        });
        html += '</div>';
        sidebar.innerHTML = html;
    }

    // Desmarca um checklist pelo ID
    uncheckById(id) {
        const container = document.getElementById('checklistOptionsContainer');
        if (!container) return;

        const cb = container.querySelector(`input[type="checkbox"][value="${id}"]`);
        if (cb) {
            cb.checked = false;
            // Disparar evento de mudança manualmente para atualizar toda a lógica
            this.updateSelectedChecklists();
        }
    }

    // Renderiza cards para detalhes individuais de cada casa (Multi-locais)
    renderUnitDetails(checklists) {
        const container = document.getElementById('unitDetailsContainer');
        const list = document.getElementById('unitDetailsList');
        if (!container || !list) return;

        if (checklists.length <= 1) {
            container.classList.add('hidden');
            list.innerHTML = '';
            return;
        }

        container.classList.remove('hidden');

        // Carrega opções de modelo (Agora definido em os-data.js ou hardcoded se não disponível)
        const modelOptions = (typeof MODELO_OPTIONS !== 'undefined' ? MODELO_OPTIONS : [
            { value: 'MILÃO', text: '🏛️ MILÃO' },
            { value: 'VERONA', text: '🏘️ VERONA' },
            { value: 'NÁPOLES', text: '🏡 NÁPOLES' },
            { value: 'NÁPOLES PLUS', text: '🏡➕ NÁPOLES PLUS' },
            { value: 'APARTAMENTOS', text: '🏢 APARTAMENTOS' },
            { value: 'IMPERIAL', text: '👑 IMPERIAL' }
        ]).map(opt => `<option value="${opt.value}">${opt.text}</option>`).join('');

        // Carrega opções de escopo
        const escopoOptions = `
            <option value="REFORMA COMPLETA">🏗️ Reforma Completa</option>
            <option value="ESCOPO REDUZIDO">🔨 Escopo Reduzido</option>
            <option value="MANUTENÇÃO">🛠️ Manutenção</option>
        `;

        list.innerHTML = checklists.map(ck => {
            const id = ck.id || ck.ID;
            const addr = googleSheetsService.getComplementoValue(ck);
            const currentModel = ck.modelo || ck.Modelo || '';
            const currentEscopo = ck.tipoEscopo || ck['Tipo Escopo'] || 'REFORMA COMPLETA';

            return `
                <div class="unit-detail-card glass-card" data-checklist-id="${id}">
                    <div class="unit-detail-header">
                        <strong>📍 ${addr}</strong>
                        <span class="unit-badge">CL: ${ck.numeroChecklist || id}</span>
                    </div>
                    <div class="unit-detail-fields">
                        <div class="os-field">
                            <label>Modelo Específico</label>
                            <select class="unit-model-select" data-checklist-id="${id}">
                                ${modelOptions}
                            </select>
                        </div>
                        <div class="os-field">
                            <label>Escopo Específico</label>
                            <select class="unit-escopo-select" data-checklist-id="${id}">
                                ${escopoOptions}
                            </select>
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        // Aplica os valores iniciais (vindos do checklist original ou do Tipo de Imóvel)
        // Buscar dados de endereços para lookup de Tipo de Imóvel
        const addressData = typeof dashboardModule !== 'undefined' && dashboardModule.addressData
            ? dashboardModule.addressData
            : JSON.parse(localStorage.getItem('enderecos') || '[]');

        checklists.forEach(ck => {
            const id = ck.id || ck.ID;
            const modelEl = list.querySelector(`.unit-model-select[data-checklist-id="${id}"]`);
            const escopoEl = list.querySelector(`.unit-escopo-select[data-checklist-id="${id}"]`);

            // Buscar Tipo de Imóvel através do endereço vinculado
            const complemento = googleSheetsService.getComplementoValue(ck);
            const addressInfo = addressData.find(a => googleSheetsService.getComplementoValue(a) === complemento);
            const tipoImovel = addressInfo ? (addressInfo['Tipo de Imóvel'] || addressInfo.tipoImovel || '') : '';
            const tipoUpper = tipoImovel.toString().toUpperCase();

            // Auto-preencher Modelo Específico com base no Tipo de Imóvel
            if (modelEl) {
                let autoModel = ck.modelo || ck.Modelo || '';
                if (!autoModel && tipoImovel) {
                    // Mapeia Tipo de Imóvel para opção do select de Modelo
                    if (tipoUpper.includes('APARTAMENTO') || tipoUpper.includes('APT')) {
                        autoModel = 'Apartamento';
                    } else if (tipoUpper.includes('FLAT')) {
                        autoModel = 'Flat';
                    } else if (tipoUpper.includes('IMPERIAL')) {
                        autoModel = 'Imperial';
                    } else if (tipoUpper.includes('AMEC') || tipoUpper.includes('CASA')) {
                        autoModel = 'Casa AMEC';
                    } else if (tipoUpper.includes('COBERTURA')) {
                        autoModel = 'Flat';
                    } else {
                        autoModel = 'Outros';
                    }
                }
                modelEl.value = autoModel;
            }

            // Mantém a lógica do Escopo (pode ser customizada depois se necessário)
            if (escopoEl) escopoEl.value = ck.tipoEscopo || ck['Tipo Escopo'] || 'REFORMA COMPLETA';
        });
    }

    // Search for an existing OS
    async searchOS() {
        const searchTerm = document.getElementById('searchInputOS').value.trim();
        if (!searchTerm) {
            showToast('Digite o número da OS para buscar', 'info');
            return;
        }

        // Limpa estado anterior antes da busca
        this.clearForm(false);
        this.isEditMode = false;

        showLoading(true);
        console.log(`🔎 OS: Buscando por "${searchTerm}"...`);

        try {
            // Primeiro, garante que temos dados frescos
            if (typeof dashboardModule !== 'undefined') {
                await dashboardModule.loadData();
            } else {
                await googleSheetsService.fetchAllData();
            }

            const osList = typeof dashboardModule !== 'undefined' ? dashboardModule.osData : JSON.parse(localStorage.getItem('ordens_servico') || '[]');
            const normalizedSearch = GoogleSheetsService.normalizeId(searchTerm);

            // Busca robusta com normalização agressiva
            const os = osList.find(o => {
                const num = GoogleSheetsService.getVal(o, ['numeroOS', 'Nº OS', 'N° OS', 'OS', 'osNumber', 'os_number', 'numero_os']);
                return GoogleSheetsService.normalizeId(num) === normalizedSearch;
            });

            if (os) {
                console.log('✅ OS Encontrada:', os);
                await this.loadOSData(os);
                showToast(`✅ OS ${searchTerm} encontrada!`, 'success');
            } else {
                console.warn('❌ OS não encontrada. Lista disponível:', osList.map(o => o.numeroOS || o['Nº OS']));
                showToast('❌ OS não encontrada. Verifique o número.', 'error');
                // Garante que o número pesquisado volte para o campo se não encontrar, para o usuário ver o que digitou
                document.getElementById('searchInputOS').value = searchTerm;
            }
        } catch (error) {
            console.error('Erro na busca:', error);
            showToast('Erro ao buscar OS', 'error');
        } finally {
            showLoading(false);
        }
    }

    // Load OS data into the form
    async loadOSData(os) {
        if (!os) return;

        try {
            // Verificar se a OS está finalizada e pedir confirmação
            const status = GoogleSheetsService.getVal(os, ['statusOS', 'status', 'Status', 'situacao']).toString().toLowerCase();
            const isFinalized = status.includes('finalizada') || status.includes('concluida');

            if (isFinalized) {
                const confirmed = await this.showEditFinalizedConfirmation(os);
                if (!confirmed) {
                    showToast('❌ Edição cancelada.', 'info');
                    return;
                }
            }

            console.log('📂 OS: Carregando dados para formulário...', os);
            // Importante: clearForm(false) reseta isEditMode para false
            this.clearForm(false, true);
            this.isEditMode = true;

            // Recarregar listas apenas se necessário (cache local)
            await this.loadAddresses(false);
            await this.loadChecklists(false);

            // Mostrar indicador de edição
            const resEl = document.getElementById('searchResultOS');
            if (resEl) resEl.classList.remove('hidden');

            const labelEl = document.getElementById('editingOSLabel');
            if (labelEl) labelEl.textContent = GoogleSheetsService.getVal(os, ['numeroOS', 'Nº OS', 'N° OS', 'OS', 'osNumber']);

            const btnSave = document.getElementById('btnSidebarSave');
            if (btnSave) {
                btnSave.innerHTML = '<i class="fas fa-save"></i> <span>Atualizar OS</span>';
            }

            // Preencher campos básicos com suporte a criação de opções dinâmicas
            const setVal = (id, val) => {
                const el = document.getElementById(id);
                if (!el) return;

                // Se for um select e a opção não existe, cria ela para não vir em branco (especialmente endereço e modelo)
                if (el.tagName === 'SELECT' && val && !Array.from(el.options).some(o => o.value === val)) {
                    const opt = document.createElement('option');
                    opt.value = val;
                    opt.textContent = val;
                    el.appendChild(opt);
                }

                el.value = val || '';
            };

            const numeroOSField = document.getElementById('numeroOS');
            if (numeroOSField) {
                numeroOSField.value = GoogleSheetsService.getVal(os, ['numeroOS', 'Nº OS', 'N° OS', 'OS', 'osNumber']);
                numeroOSField.readOnly = true;
            }
            const dataAbertRaw = GoogleSheetsService.getVal(os, ['dataAbertura', 'Data Abertura', 'Data de Abertura', 'data', 'Data', 'timestamp']);
            if (dataAbertRaw) {
                let formattedDate = '';
                
                // 1. Tenta converter para Date (suporta ISO e timestamps)
                const d = new Date(dataAbertRaw);
                if (!isNaN(d.getTime())) {
                    const year = d.getFullYear();
                    const month = String(d.getMonth() + 1).padStart(2, '0');
                    const day = String(d.getDate()).padStart(2, '0');
                    formattedDate = `${year}-${month}-${day}`;
                } 
                
                // 2. Se falhar ou for string BR (DD/MM/YYYY), tenta parsing manual
                if (!formattedDate || formattedDate.startsWith('NaN')) {
                    const dateStr = String(dataAbertRaw).trim();
                    if (dateStr.includes('/')) {
                        const parts = dateStr.split(' ')[0].split('/');
                        if (parts.length === 3) {
                            let day = parts[0].padStart(2, '0');
                            let month = parts[1].padStart(2, '0');
                            let year = parts[2];
                            if (year.length === 2) year = '20' + year; // Fix 2-digit year
                            formattedDate = `${year}-${month}-${day}`;
                        }
                    }
                }
                
                if (formattedDate && !formattedDate.includes('NaN')) {
                    setVal('dataAbertura', formattedDate);
                    console.log('📅 Data de Abertura carregada:', formattedDate, '(bruto:', dataAbertRaw, ')');
                } else {
                    console.warn('⚠️ Não foi possível interpretar Data de Abertura:', dataAbertRaw);
                }
            }
            const complementoVal = GoogleSheetsService.getVal(os, ['complemento', 'complementoOS', 'Complemento', 'Localizacao', 'Localização', 'Local', 'Endereço', 'Endereco']);
            const complementoArray = typeof complementoVal === 'string' ? complementoVal.split(',').map(s => s.trim()) : (Array.isArray(complementoVal) ? complementoVal : []);
            const complementoSelect = document.getElementById('complementoOS');
            if (complementoSelect) {
                complementoArray.forEach(val => {
                    if (val && !Array.from(complementoSelect.options).some(o => o.value === val)) {
                        const opt = document.createElement('option');
                        opt.value = val;
                        opt.textContent = val;
                        complementoSelect.appendChild(opt);
                    }
                });
                Array.from(complementoSelect.options).forEach(opt => {
                    opt.selected = complementoArray.includes(opt.value);
                });
            }

            const checklistSelect = document.getElementById('checklistVinculado');
            const checklistsVal = GoogleSheetsService.getVal(os, ['checklistVinculado', 'Checklist Vinculado', 'checklist_id', 'id_checklist']);
            const checklistsArray = Array.isArray(checklistsVal) ? checklistsVal : (typeof checklistsVal === 'string' ? checklistsVal.split(',').map(s => s.trim()) : []);

            // === CRITICAL FIX: Inject missing options for existing checklists ===
            // This ensures that even if a checklist is filtered out (e.g. "completed" or "linked"), 
            // it still appears in the edit form so validation doesn't fail.
            if (checklistSelect) {
                checklistsArray.forEach(ckId => {
                    if (!ckId) return;

                    // Check if option exists in hidden select
                    let optExists = Array.from(checklistSelect.options).some(o => o.value === ckId);
                    if (!optExists) {
                        const opt = document.createElement('option');
                        opt.value = ckId;
                        opt.textContent = `${ckId} (Vinculado)`; // Fallback text
                        checklistSelect.appendChild(opt);
                    }

                    // Check if exists in custom widget
                    const checklistContainer = document.getElementById('checklistOptionsContainer');
                    if (checklistContainer) {
                        const widgetCheckbox = checklistContainer.querySelector(`input[value="${ckId}"]`);
                        if (!widgetCheckbox) {
                            // Inject into widget so user can see/uncheck it
                            const label = document.createElement('label');
                            label.className = 'multi-select-option';
                            label.innerHTML = `
                                <input type="checkbox" value="${ckId}" checked>
                                <span>${ckId} (Original)</span>
                            `;
                            checklistContainer.appendChild(label);
                        }
                    }
                });
            }
            // ===================================================================

            // Sync hidden select
            if (checklistSelect) {
                Array.from(checklistSelect.options).forEach(opt => {
                    opt.selected = checklistsArray.includes(opt.value);
                });
            }

            // Sync Custom Widget Checkboxes
            const checklistContainer = document.getElementById('checklistOptionsContainer');
            if (checklistContainer) {
                const checkboxes = checklistContainer.querySelectorAll('input[type="checkbox"]');
                checkboxes.forEach(cb => {
                    // Tenta encontrar por ID (value) ou pelo número do checklist (contido no texto ao lado)
                    const optText = cb.nextElementSibling ? cb.nextElementSibling.textContent.split('|')[0].trim() : '';
                    cb.checked = checklistsArray.includes(cb.value) || checklistsArray.includes(optText);
                });
                // Update label text and UI state
                this.updateSelectedChecklists(true);
            }

            // Prazo Estimado (Uso de getVal para robustez)
            const prazoVal = GoogleSheetsService.getVal(os, ['prazoEstimado', 'Prazo Estimado', 'Prazo', 'Data Entrega', 'Data de Entrega', 'Previsão']);
            if (prazoVal) {
                const dateStr = prazoVal.toString();
                // Tenta converter DD/MM/YYYY para YYYY-MM-DD para o input type="date"
                if (dateStr.includes('/')) {
                    const parts = dateStr.split(' ')[0].split('/');
                    if (parts.length === 3) setVal('prazoEstimado', `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`);
                } else {
                    const d = new Date(dateStr);
                    if (!isNaN(d.getTime())) setVal('prazoEstimado', d.toISOString().split('T')[0]);
                }
            }

            setVal('valorOS', GoogleSheetsService.getVal(os, ['valorOS', 'Valor', 'Valor (R$)', 'valor', 'preco']));
            setVal('empresaExecutora', GoogleSheetsService.getVal(os, ['empresaExecutora', 'Empresa', 'Empresa Executora', 'empresa']));
            setVal('modeloOS', GoogleSheetsService.getVal(os, ['modeloOS', 'modelo', 'Modelo', 'Modelo de Imóvel', 'modeloImovel']));
            setVal('tipoEscopo', GoogleSheetsService.getVal(os, ['tipoEscopo', 'Tipo de Escopo', 'tipoEscopo', 'Escopo', 'tipo_escopo']));

            // Status flexível
            const loadedStatus = GoogleSheetsService.getVal(os, ['statusOS', 'status', 'Status', 'situacao']).toString().toLowerCase();
            if (loadedStatus.includes('pendente')) setVal('statusOS', 'pendente');
            else if (loadedStatus.includes('andamento') || loadedStatus.includes('execucao')) setVal('statusOS', 'andamento');
            else if (loadedStatus.includes('finalizada') || loadedStatus.includes('concluida')) setVal('statusOS', 'finalizada');

            // Segurança (EPIs)
            const episVal = os.episNecessarios || os['EPIs Necessários'] || '';
            const episArray = typeof episVal === 'string' ? episVal.split(',').map(s => s.trim().toLowerCase()) : (Array.isArray(episVal) ? episVal : []);
            document.querySelectorAll('input[name="epi"]').forEach(cb => {
                const labelText = cb.nextElementSibling?.textContent.trim().toLowerCase();
                const checkboxValue = cb.value.toLowerCase();

                cb.checked = episArray.some(val =>
                    val === checkboxValue ||
                    val === labelText ||
                    labelText.includes(val) ||
                    val.includes(labelText)
                );
            });

            // Trabalho em Altura (agora suporta múltipla seleção via checkboxes)
            const alturaVal = os.trabalhoAltura || os['Trabalho Altura'] || '';
            const alturaArray = typeof alturaVal === 'string' ? alturaVal.split(',').map(s => s.trim().toLowerCase()) : (Array.isArray(alturaVal) ? alturaVal : []);
            document.querySelectorAll('input[name="trabalhoAltura"]').forEach(cb => {
                cb.checked = alturaArray.some(val =>
                    val === cb.value.toLowerCase() ||
                    (cb.nextElementSibling && val === cb.nextElementSibling.textContent.trim().toLowerCase())
                );
            });

            setVal('observacoesSeguranca', GoogleSheetsService.getVal(os, ['observacoesSeguranca', 'Obs. Segurança', 'seguranca_obs']));
            setVal('descricaoEscopo', GoogleSheetsService.getVal(os, ['descricaoEscopo', 'Escopo', 'descricao_escopo']));

            // Itens de Serviço
            const itensVal = GoogleSheetsService.getVal(os, ['itensServico', 'Itens_Serviço', 'Itens de Serviço', 'itens_servico']);
            const container = document.getElementById('itensServicoContainer');
            container.innerHTML = '';
            this.itemCounter = 0;

            try {
                let items = [];
                if (Array.isArray(itensVal)) {
                    items = itensVal;
                } else if (typeof itensVal === 'string' && itensVal.trim().startsWith('[')) {
                    items = JSON.parse(itensVal);
                }

                if (items.length > 0) {
                    items.forEach(item => {
                        // Garante compatibilidade com formatos antigos
                        if (typeof item === 'string') {
                            this.addItemServico({ descricao: item, quantidade: 1, unidade: 'un', concluido: false });
                        } else {
                            const isConcluido = item.concluido === true || item.concluido === 'true';
                            this.addItemServico({
                                descricao: item.descricao,
                                quantidade: item.quantidade,
                                unidade: item.unidade,
                                responsavel: item.responsavel,
                                concluido: isConcluido,
                                propertyId: item.propertyId,
                                checklistNum: item.checklistNum,
                                propertyName: item.propertyName // RESTAURA O NOME DA CASA
                            });
                            // Força a atualização visual do checkbox após inserção
                            if (isConcluido) {
                                const lastItem = document.getElementById(`item-${this.itemCounter}`);
                                if (lastItem) {
                                    const cb = lastItem.querySelector('.item-concluido');
                                    if (cb) cb.checked = true;
                                }
                            }
                        }
                    });
                } else if (typeof itensVal === 'string' && itensVal.includes('(')) {
                    // Legado: "Pintura (50 m2); Elétrica (1 un)"
                    itensVal.split(';').forEach(p => {
                        const match = p.match(/(.*)\s\((.*)\s(.*)\)/);
                        if (match) {
                            this.addItemServico({
                                descricao: match[1].trim(),
                                quantidade: match[2].trim(),
                                unidade: match[3].trim(),
                                propertyName: item.propertyName // RESTAURA O NOME DA CASA
                            });
                        }
                    });
                }

                // NOVO: Restaura os seletores individuais se houver dados de unidadeDetail
                let unidadeDetails = os.unidadeDetails || os['unidadeDetails'] || [];
                if (typeof unidadeDetails === 'string' && unidadeDetails.startsWith('[')) {
                    try { unidadeDetails = JSON.parse(unidadeDetails); } catch (e) { unidadeDetails = []; }
                }

                if (unidadeDetails && unidadeDetails.length > 0) {
                    setTimeout(() => {
                        const list = document.getElementById('unitDetailsList');
                        if (list) {
                            unidadeDetails.forEach(detail => {
                                const m = list.querySelector(`.unit-model-select[data-checklist-id="${detail.checklistId}"]`);
                                const e = list.querySelector(`.unit-escopo-select[data-checklist-id="${detail.checklistId}"]`);
                                if (m && detail.modelo) m.value = detail.modelo;
                                if (e && detail.escopo) e.value = detail.escopo;
                            });
                        }
                    }, 500); // Aguarda renderUnitDetails terminar
                }
            } catch (e) {
                console.warn('Erro ao processar itens de serviço:', e);
            }

            // Verificação
            const setRadio = (name, val) => {
                const radio = document.querySelector(`input[name="${name}"][value="${(val || '').toString().toLowerCase()}"]`);
                if (radio) radio.checked = true;
            };

            setRadio('executadoConforme', GoogleSheetsService.getVal(os, ['executadoConforme', 'Executado Conforme', 'conforme']));
            setRadio('planejamentoOK', GoogleSheetsService.getVal(os, ['planejamentoOK', 'Planejamento OK', 'planejamento']));
            setRadio('limpeza5S', GoogleSheetsService.getVal(os, ['limpeza5S', 'Limpeza 5S', 'limpeza']));

            // NOVO: Setar Status
            const currentStatus = GoogleSheetsService.getVal(os, ['statusOS', 'Status', 'situacao']);
            if (currentStatus) {
                const statusSelect = document.getElementById('statusOS');
                if (statusSelect) {
                    statusSelect.value = currentStatus.toString().toLowerCase();
                }
            }

            // Garantir que checkboxes de itens sejam marcados corretamente
            // (Isso já é feito no addItemServico, mas reforçamos a estrutura dos dados)

            const dataConclRaw = GoogleSheetsService.getVal(os, ['dataConclusao', 'Data Conclusão', 'data_conclusao', 'conclusao']);
            if (dataConclRaw) {
                const dateStr = dataConclRaw.toString();
                if (dateStr.includes('/')) {
                    const parts = dateStr.split(' ')[0].split('/');
                    if (parts.length === 3) setVal('dataConclusao', `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`);
                } else {
                    const d = new Date(dateStr);
                    if (!isNaN(d.getTime())) setVal('dataConclusao', d.toISOString().split('T')[0]);
                }
            }

            setVal('nomeExecutantes', GoogleSheetsService.getVal(os, ['nomeExecutantes', 'Executantes', 'executantes_equipe']));
            setVal('observacoesTecnicas', GoogleSheetsService.getVal(os, ['observacoesTecnicas', 'Obs. Técnicas', 'tecnica_obs']));
            setVal('nomeSolicitante', GoogleSheetsService.getVal(os, ['nomeSolicitante', 'Nome Solicitante', 'solicitante_nome']));
            setVal('nomeExecutante', GoogleSheetsService.getVal(os, ['nomeExecutante', 'Nome Executante', 'executante_nome']));

            // --- CARREGAR ASSINATURAS ---
            const sigSolicitante = GoogleSheetsService.getVal(os, ['assinaturaSolicitante', 'Assinatura Solicitante', 'assinatura_sol']);
            const sigExecutante = GoogleSheetsService.getVal(os, ['assinaturaExecutante', 'Assinatura Executante', 'assinatura_exe']);

            // Garante que o pad existe e está dimensionado antes de carregar
            if (typeof signatureHandler !== 'undefined') {
                signatureHandler.init();
                if (sigSolicitante) signatureHandler.loadSignature('OS_Solicitante', sigSolicitante);
                if (sigExecutante) signatureHandler.loadSignature('OS_Executante', sigExecutante);
            }

            // Pequeno delay para garantir que o canvas está visível e redimensionado
            setTimeout(() => {
                if (os.assinaturaSolicitante || os['Assinatura Solicitante']) {
                    const sigData = os.assinaturaSolicitante || os['Assinatura Solicitante'];
                    if (this.signaturePads.solicitante && sigData) {
                        this.signaturePads.solicitante.fromDataURL(sigData);
                        this.signaturePads.solicitante.loadedSignature = sigData;
                    }
                }

                if (os.assinaturaExecutante || os['Assinatura Executante']) {
                    const sigData = os.assinaturaExecutante || os['Assinatura Executante'];
                    if (this.signaturePads.executante && sigData) {
                        this.signaturePads.executante.fromDataURL(sigData);
                        this.signaturePads.executante.loadedSignature = sigData;
                    }
                }
            }, 100);

            // Scroll para o início do formulário
            document.getElementById('osFormContent').scrollIntoView({ behavior: 'smooth' });

        } catch (error) {
            console.error('❌ Erro grave ao carregar dados da OS:', error);
            showToast('Erro ao carregar dados da OS', 'error');
        }
    }

    // Show confirmation modal when editing a finalized OS
    showEditFinalizedConfirmation(os) {
        return new Promise((resolve) => {
            const numeroOS = GoogleSheetsService.getVal(os, ['numeroOS', 'Nº OS', 'N° OS', 'OS', 'osNumber']);

            // Create modal HTML
            const modalHtml = `
                <div class="modal-overlay" id="editFinalizedModal">
                    <div class="modal-content glass-card" style="max-width: 450px;">
                        <div class="modal-header" style="border-bottom: 1px solid rgba(0,0,0,0.1); padding-bottom: 15px;">
                            <h3 style="color: #d13438; margin: 0;">
                                <i class="fas fa-exclamation-triangle"></i> Atenção: OS Finalizada
                            </h3>
                        </div>
                        <div class="modal-body" style="padding: 20px 0;">
                            <p style="margin-bottom: 15px;">
                                A OS <strong>#${numeroOS}</strong> já está <span style="color: #107c10; font-weight: 600;">FINALIZADA</span>.
                            </p>
                            <p style="margin-bottom: 20px; color: #605e5c;">
                                Editar uma OS finalizada requer justificativa e será registrado no histórico.
                            </p>
                            <div class="form-group">
                                <label for="editorNameInput" style="font-weight: 600;">Seu nome (responsável pela edição):</label>
                                <input type="text" id="editorNameInput" class="form-input" 
                                       placeholder="Digite seu nome completo" 
                                       style="width: 100%; margin-top: 8px;" required>
                            </div>
                        </div>
                        <div class="modal-footer" style="display: flex; gap: 10px; justify-content: flex-end; border-top: 1px solid rgba(0,0,0,0.1); padding-top: 15px;">
                            <button class="btn btn-secondary" id="btnCancelEditFinalized">
                                <i class="fas fa-times"></i> Cancelar
                            </button>
                            <button class="btn btn-primary" id="btnConfirmEditFinalized">
                                <i class="fas fa-check"></i> Confirmar Edição
                            </button>
                        </div>
                    </div>
                </div>
            `;

            // Remove existing modal if any
            const existingModal = document.getElementById('editFinalizedModal');
            if (existingModal) existingModal.remove();

            // Add modal to body
            document.body.insertAdjacentHTML('beforeend', modalHtml);

            const modal = document.getElementById('editFinalizedModal');
            const inputEditor = document.getElementById('editorNameInput');
            const btnConfirm = document.getElementById('btnConfirmEditFinalized');
            const btnCancel = document.getElementById('btnCancelEditFinalized');

            // Focus on input
            setTimeout(() => inputEditor.focus(), 100);

            // Confirm handler
            btnConfirm.onclick = () => {
                const editorName = inputEditor.value.trim();
                if (!editorName) {
                    showToast('Por favor, informe seu nome para continuar.', 'error');
                    inputEditor.focus();
                    return;
                }

                // Store edit history in the OS object
                if (!os.historicoEdicoes) os.historicoEdicoes = [];
                os.historicoEdicoes.push({
                    data: new Date().toISOString(),
                    editor: editorName,
                    statusAnterior: 'finalizada'
                });

                // Store editor name for use in saveOS
                this.lastEditor = editorName;

                modal.remove();
                showToast(`✅ Edição autorizada por ${editorName}`, 'success');
                resolve(true);
            };

            // Cancel handler
            btnCancel.onclick = () => {
                modal.remove();
                resolve(false);
            };

            // Close on overlay click
            modal.onclick = (e) => {
                if (e.target === modal) {
                    modal.remove();
                    resolve(false);
                }
            };

            // Close on Escape key
            const escHandler = (e) => {
                if (e.key === 'Escape') {
                    modal.remove();
                    document.removeEventListener('keydown', escHandler);
                    resolve(false);
                }
            };
            document.addEventListener('keydown', escHandler);
        });
    }

    // Render the OS form
    renderForm() {
        const container = document.getElementById('osFormContent');
        if (!container) return;

        let html = '';

        // Escopo
        html += this.renderSection(OS_FORM_STRUCTURE.escopo);

        // Dados da OS (Identificação)
        html += this.renderSection(OS_FORM_STRUCTURE.dadosOS);

        // NOVO: Detalhes por Unidade (Aparece quando há múltiplos checklists)
        html += `
        <div id="unitDetailsContainer" class="os-section glass-card hidden" style="margin-top: 20px; border-left: 5px solid var(--primary-color);">
            <h3 class="section-title">🏠 Detalhes Individuais por Unidade</h3>
            <p style="font-size: 0.85rem; color: #64748b; margin-bottom: 15px;">Defina o modelo e o escopo específico para cada casa vinculada a esta OS.</p>
            <div id="unitDetailsList" class="unit-details-grid">
                <!-- Preenchido dinamicamente -->
            </div>
        </div>`;

        // Segurança
        html += this.renderSecuritySection();

        // Itens de Serviço (dinâmico)
        html += this.renderItensServicoSection();

        // Verificação
        html += this.renderVerificacaoSection();

        // Observações
        html += this.renderSection(OS_FORM_STRUCTURE.observacoes);

        container.innerHTML = html;
    }

    // Render a generic section with accordion
    renderSection(section) {
        const sectionId = section.title.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
        const icon = this.getSectionIcon(section.title);

        let html = `<div class="os-section-accordion">
            <div class="accordion-header" onclick="toggleAccordion(this)">
                <span class="accordion-icon">${icon}</span>
                <h3>${section.title}</h3>
                <span class="accordion-toggle">▼</span>
            </div>
            <div class="accordion-content">
                <div class="accordion-body">
                    <div class="os-fields-grid">`;

        section.fields.forEach(field => {
            html += this.renderField(field);
        });

        html += '</div></div></div></div>';
        return html;
    }

    // Get icon for section
    getSectionIcon(title) {
        const icons = {
            'Dados da OS': '📝',
            'Escopo': '🎯',
            'Observações': '📌',
            'Verificação': '✅',
            'Segurança': '🔒'
        };
        return icons[title] || '📄';
    }

    // Render a single field
    renderField(field) {
        let html = `<div class="os-field ${field.type === 'textarea' || field.fullWidth ? 'full-width' : ''}">
            <label for="${field.id}">${field.label}${field.required ? ' *' : ''}</label>`;

        switch (field.type) {
            case 'text':
                html += `<input type="text" id="${field.id}" ${field.required ? 'required' : ''}>`;
                break;
            case 'currency':
                html += `<input type="text" id="${field.id}" placeholder="0,00" oninput="formatCurrency(this)" ${field.required ? 'required' : ''}>`;
                break;
            case 'date':
                html += `<input type="date" id="${field.id}" ${field.required ? 'required' : ''} ${field.auto ? 'readonly' : ''}>`;
                break;
            case 'readonly':
                html += `<input type="text" id="${field.id}" readonly class="readonly-field">`;
                break;
            case 'select':
                if (field.id === 'checklistVinculado') {
                    html += `
                    <div class="multi-select-wrapper" id="checklistWrapper">
                        <div class="multi-select-trigger" onclick="osModule.toggleChecklistDropdown()">
                            <span id="checklistSelectedLabel">🔍 Buscar checklist...</span>
                            <i class="fas fa-chevron-down"></i>
                        </div>
                        <div class="multi-select-dropdown" id="checklistDropdown">
                            <div class="multi-select-search">
                                <input type="text" placeholder="Buscar..." onkeyup="osModule.filterChecklistOptions(this.value)">
                            </div>
                            <div class="multi-select-options" id="checklistOptionsContainer">
                                <!-- Opções geradas dinamicamente -->
                                <div style="padding:10px; text-align:center; color:#94a3b8;">Carregando...</div>
                            </div>
                        </div>
                        <!-- Hidden select for compatibility -->
                        <select id="${field.id}" style="display:none;" multiple></select>
                    </div>`;
                } else if (field.id === 'complementoOS') {
                    const placeholder = '🔍 Buscar endereço...';
                    const filterFn = 'osModule.filterAddresses(this.value)';
                    html += `
                    <div class="searchable-select-container">
                        <input type="text" class="select-search-input" placeholder="${placeholder}" onkeyup="${filterFn}">
                        <select id="${field.id}" ${field.required ? 'required' : ''}>
                            <option value="">Carregando...</option>
                        </select>
                    </div>`;
                } else {
                    // Se o campo tem opções pré-definidas (ex: tipoEscopo), usa elas
                    const optionsHtml = field.options
                        ? field.options.map(opt => `<option value="${opt.value}">${opt.text}</option>`).join('')
                        : '<option value="">Carregando...</option>';

                    html += `<select id="${field.id}" ${field.required ? 'required' : ''}>
                        ${field.options ? '' : '<option value="">Selecione...</option>'}
                        ${optionsHtml}
                    </select>`;
                }
                break;
            case 'textarea':
                html += `<textarea id="${field.id}" rows="${field.rows || 3}" ${field.required ? 'required' : ''}></textarea>`;
                break;
            case 'status':
                html += `<select id="${field.id}" ${field.required ? 'required' : ''} class="status-select">
                    ${STATUS_OS.map(s => `<option value="${s.value}">${s.text}</option>`).join('')}
                </select>`;
                break;
        }

        html += '</div>';
        return html;
    }

    // Render security section with EPIs and Height Work
    renderSecuritySection() {
        let html = `<div class="os-section glass-card">
            <h3 class="section-title">🦺 Segurança do Trabalho</h3>
            
            <div class="epi-section">
                <h4>EPIs Necessários</h4>
                <div class="epi-grid">`;

        EPI_OPTIONS.forEach(epi => {
            html += `<label class="epi-item">
                <input type="checkbox" name="epi" value="${epi.id}">
                <span>${epi.text}</span>
            </label>`;
        });

        html += `</div></div>
            
            <div class="altura-section">
                <h4>Trabalho em Altura <span style="font-size: 0.8em; color: #64748b; font-weight: 400;">(selecione todas que se aplicam)</span></h4>
                <div class="altura-options">`;

        ALTURA_OPTIONS.forEach(opt => {
            html += `<label class="altura-item">
                <input type="checkbox" name="trabalhoAltura" value="${opt.id}">
                <span>${opt.text}</span>
            </label>`;
        });

        html += `</div></div>
            
            <div class="os-field full-width">
                <label for="observacoesSeguranca">Observações de Segurança</label>
                <textarea id="observacoesSeguranca" rows="2" placeholder="Observações adicionais sobre segurança..."></textarea>
            </div>
        </div>`;

        return html;
    }

    // Render itens de serviço section (dynamic)
    renderItensServicoSection() {
        return `<div class="os-section glass-card">
            <h3 class="section-title">🔧 Itens de Serviço</h3>
            <div id="itensServicoContainer" class="itens-container">
                <!-- Items will be added dynamically -->
            </div>
            <div class="os-section-actions">
                <button type="button" class="btn btn-add-item" onclick="osModule.addItemServico()">
                    <span>➕</span> Adicionar Item
                </button>
                <button type="button" class="btn btn-secondary btn-small" onclick="osModule.markAllItemsAsDone()">
                    <span>✅</span> Marcar Todas como Concluídas
                </button>
            </div>
        </div>`;
    }

    // Add a service item
    addItemServico(data = null) {
        this.itemCounter++;
        const container = document.getElementById('itensServicoContainer');

        // Identificação visual da casa (se disponível)
        const propertyBadge = data?.propertyName
            ? `<span class="item-property-badge" title="Casa: ${data.propertyName} | Checklist: ${data?.checklistNum || '?'}" style="max-width: 150px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">🏠 ${data.propertyName}</span>`
            : (data?.propertyId && data?.checklistNum
                ? `<span class="item-property-badge" title="Casa: ID ${data.propertyId} | Checklist: ${data.checklistNum}">🏠 ${data.propertyId} | CL: ${data.checklistNum}</span>`
                : '');

        // Seção do item (se disponível)
        const sectionBadge = data?.sectionTitle
            ? `<span class="item-section-badge">${data.sectionTitle}</span>`
            : '';

        const itemHtml = `
            <div class="item-servico" id="item-${this.itemCounter}" data-item-id="${this.itemCounter}" data-property-id="${data?.propertyId || ''}" data-checklist-num="${data?.checklistNum || ''}" data-property-name="${data?.propertyName || ''}">
                <div class="item-header">
                    <div class="item-header-left">
                        <span class="item-number">#${this.itemCounter}</span>
                        ${propertyBadge}
                        ${sectionBadge}
                    </div>
                    <button type="button" class="btn-remove-item" onclick="osModule.removeItemServico(${this.itemCounter})">✕</button>
                </div>
                <div class="item-fields">
                    <input type="text" class="item-descricao" placeholder="Descrição do serviço" value="${data?.descricao || ''}">
                    <input type="number" class="item-quantidade" placeholder="Qtd" min="0" step="0.01" value="${data?.quantidade || ''}">
                    <select class="item-unidade">
                        ${UNIDADES_SERVICO.map(u => `<option value="${u.value}" ${data?.unidade === u.value ? 'selected' : ''}>${u.text}</option>`).join('')}
                    </select>
                    <input type="text" class="item-responsavel" placeholder="Responsável" value="${data?.responsavel || ''}">
                    <label class="item-concluido-label">
                        <input type="checkbox" class="item-concluido" ${data?.concluido ? 'checked' : ''}>
                        <span>Concluido</span>
                    </label>
                </div>
            </div>
        `;

        container.insertAdjacentHTML('beforeend', itemHtml);
    }

    // Remove a service item
    removeItemServico(itemId) {
        const item = document.getElementById(`item-${itemId}`);
        if (item) {
            item.remove();
        }
    }

    // Mark all service items as done
    markAllItemsAsDone() {
        const checkboxes = document.querySelectorAll('#itensServicoContainer .item-concluido');
        if (checkboxes.length === 0) {
            showToast('Nenhum item para marcar', 'info');
            return;
        }

        checkboxes.forEach(cb => cb.checked = true);
        showToast(`✅ ${checkboxes.length} itens marcados como concluídos`, 'success');
    }

    // Import checked items from checklist to service items
    importChecklistItems(checklists) {
        if (!checklists) return;
        if (!Array.isArray(checklists)) checklists = [checklists];

        // Clear existing service items before re-importing all selected
        const container = document.getElementById('itensServicoContainer');
        if (container) {
            container.innerHTML = '';
            this.itemCounter = 0;
        }

        const allCheckedItems = [];
        const observations = [];

        checklists.forEach(checklist => {
            let items = checklist.items || checklist.Itens_JSON || {};
            if (typeof items === 'string') {
                try { items = JSON.parse(items); } catch (e) { items = {}; }
            }

            const propComp = checklist.complemento || checklist.Localizacao || checklist['Complemento'] || '';
            const displayId = checklist.numeroChecklist || checklist['Nº Checklist'] || checklist.id || checklist.ID || 'S/N';

            // Buscar ID do imóvel na lista global de endereços para o prefixo
            const cachedAddresses = JSON.parse(localStorage.getItem('enderecos') || '[]');
            const property = cachedAddresses.find(a => googleSheetsService.getComplementoValue(a) === propComp);
            const propertyId = property ? (property.id || property.ID || property['ID'] || '?') : '?';

            if (checklist.observacoes) {
                observations.push(`Checklist ${displayId}: ${checklist.observacoes}`);
            }

            // Find all checked items in this checklist
            Object.entries(items).forEach(([itemId, itemData]) => {
                if (itemData && (itemData.checked === true || itemData.checked === 'true')) {
                    for (const sectionKey in CHECKLIST_DATA) {
                        const foundItem = CHECKLIST_DATA[sectionKey].items.find(i => i.id === parseInt(itemId));
                        if (foundItem) {
                            allCheckedItems.push({
                                descricao: foundItem.text,
                                quantidade: itemData.qty || '1',
                                unidade: 'un',
                                responsavel: '',
                                sectionTitle: CHECKLIST_DATA[sectionKey].title,
                                propertyId: propertyId,
                                checklistNum: displayId,
                                propertyName: propComp // Adicionado Nome da Casa
                            });
                            break;
                        }
                    }
                }
            });
        });

        if (allCheckedItems.length === 0 && observations.length === 0) return;

        // Add service items to UI
        allCheckedItems.forEach(item => this.addItemServico(item));

        // Generate and append scope text (Simplified- Plain Text only)
        const scopeField = document.getElementById('descricaoEscopo');
        if (scopeField) {
            // [Nome da Casa] • Descrição do Serviço
            let newScopeText = allCheckedItems.map(item => `[${item.propertyName || 'Imóvel Indefinido'}] • ${item.descricao}`).join('\n');

            if (observations.length > 0) {
                newScopeText += `\n\nOBSERVAÇÕES:\n${observations.join('\n')}`;
            }

            scopeField.value = newScopeText;
            scopeField.dispatchEvent(new Event('input'));
        }

        // showToast(`✅ ${allCheckedItems.length} itens importados para a OS`, 'success');
    }

    // Render verificação section
    renderVerificacaoSection() {
        const section = OS_FORM_STRUCTURE.verificacao;
        let html = `<div class="os-section glass-card">
            <h3 class="section-title">${section.title}</h3>
            <div class="verificacao-grid">`;

        section.fields.forEach(field => {
            if (field.type === 'radio') {
                html += `<div class="verificacao-item">
                    <label>${field.label}</label>
                    <div class="radio-group">`;
                field.options.forEach(opt => {
                    html += `<label class="radio-option">
                        <input type="radio" name="${field.id}" value="${opt.value}">
                        <span>${opt.text}</span>
                    </label>`;
                });
                html += '</div></div>';
            } else if (field.type === 'date') {
                html += `<div class="verificacao-item">
                    <label for="${field.id}">${field.label}</label>
                    <input type="date" id="${field.id}">
                </div>`;
            }
        });

        html += '</div></div>';
        return html;
    }

    // Initialize signature pads for OS
    initSignatures() {
        if (typeof signatureHandler !== 'undefined') {
            signatureHandler.init();
        }
    }

    // Clear signature
    clearSignature(type) {
        if (typeof signatureHandler !== 'undefined') {
            const key = type === 'solicitante' ? 'OS_Solicitante' : 'OS_Executante';
            signatureHandler.clear(key);
        }
    }

    // Setup event listeners
    setupEventListeners() {
        // Search on Enter
        const searchInput = document.getElementById('searchInputOS');
        if (searchInput) {
            searchInput.addEventListener('keyup', (e) => {
                if (e.key === 'Enter') this.searchOS();
            });
        }

        // Close checklist dropdown when clicking outside
        document.addEventListener('click', (e) => {
            const wrapper = document.getElementById('checklistWrapper');
            const dropdown = document.getElementById('checklistDropdown');
            if (wrapper && dropdown && wrapper.classList.contains('open') && !wrapper.contains(e.target)) {
                wrapper.classList.remove('open');
                dropdown.classList.remove('active');
            }
        });
    }

    // Collect all OS form data
    collectFormData() {
        // Get EPIs selected
        const episSelected = [];
        document.querySelectorAll('input[name="epi"]:checked').forEach(cb => {
            episSelected.push(cb.value);
        });

        // Get altura selection (agora múltipla seleção via checkboxes)
        const alturaChecked = [];
        document.querySelectorAll('input[name="trabalhoAltura"]:checked').forEach(cb => alturaChecked.push(cb.value));
        const trabalhoAltura = alturaChecked.length > 0 ? alturaChecked.join(', ') : 'nao_aplica';

        // Get verificação selections
        const getRadioValue = (name) => {
            const radio = document.querySelector(`input[name="${name}"]:checked`);
            return radio ? radio.value : '';
        };

        // Get itens de serviço
        const itensServico = [];
        document.querySelectorAll('.item-servico').forEach(item => {
            itensServico.push({
                descricao: item.querySelector('.item-descricao').value,
                quantidade: item.querySelector('.item-quantidade').value,
                unidade: item.querySelector('.item-unidade').value,
                responsavel: item.querySelector('.item-responsavel').value,
                concluido: item.querySelector('.item-concluido').checked,
                // Salvar identificação da casa para rastreamento no painel
                propertyId: item.dataset.propertyId || '',
                checklistNum: item.dataset.checklistNum || '',
                propertyName: item.dataset.propertyName || '' // Salva o nome da casa
            });
        });

        // Get signatures
        const sigSolicitante = typeof signatureHandler !== 'undefined' ? signatureHandler.getSignatureData('OS_Solicitante') : null;
        const sigExecutante = typeof signatureHandler !== 'undefined' ? signatureHandler.getSignatureData('OS_Executante') : null;

        // NOVO: Coleta detalhes específicos por unidade
        const unidadeDetails = [];
        document.querySelectorAll('.unit-detail-card').forEach(card => {
            unidadeDetails.push({
                checklistId: card.dataset.checklistId,
                modelo: card.querySelector('.unit-model-select').value,
                escopo: card.querySelector('.unit-escopo-select').value
            });
        });

        return {
            numeroOS: document.getElementById('numeroOS').value,
            dataAbertura: document.getElementById('dataAbertura').value,
            complemento: Array.from(document.getElementById('complementoOS').selectedOptions).map(opt => opt.value).filter(v => v),
            modeloOS: '',
            checklistVinculado: Array.from(document.getElementById('checklistVinculado').selectedOptions).map(opt => opt.value),
            prazoEstimado: document.getElementById('prazoEstimado')?.value || '',
            valorOS: document.getElementById('valorOS')?.value || '',
            empresaExecutora: document.getElementById('empresaExecutora')?.value || '',
            tipoEscopo: unidadeDetails.length > 0 ? unidadeDetails[0].escopo : '',
            statusOS: document.getElementById('statusOS')?.value || 'pendente',
            Status: document.getElementById('statusOS')?.value || 'pendente', // Mantém compatibilidade com coluna antiga

            // Segurança
            episNecessarios: episSelected,
            trabalhoAltura: trabalhoAltura,
            observacoesSeguranca: document.getElementById('observacoesSeguranca')?.value || '',

            // Escopo
            descricaoEscopo: document.getElementById('descricaoEscopo')?.value || '',

            // Itens
            itensServico: itensServico,

            // Verificação
            executadoConforme: getRadioValue('executadoConforme'),
            planejamentoOK: getRadioValue('planejamentoOK'),
            limpeza5S: getRadioValue('limpeza5S'),
            dataConclusao: document.getElementById('dataConclusao')?.value || '',

            // Observações
            nomeExecutantes: document.getElementById('nomeExecutantes')?.value || '',
            observacoesTecnicas: document.getElementById('observacoesTecnicas')?.value || '',

            // Assinaturas
            unidadeDetails: unidadeDetails,
            assinaturaSolicitante: sigSolicitante,
            nomeSolicitante: document.getElementById('nomeSolicitante')?.value || '',
            assinaturaExecutante: sigExecutante,
            nomeExecutante: document.getElementById('nomeExecutante')?.value || ''
        };
    }

    // Validate OS form
    validateForm() {
        const errors = [];

        const selectLoc = document.getElementById('complementoOS');
        const selectedLocs = Array.from(selectLoc.selectedOptions).map(opt => opt.value).filter(v => v);
        if (selectedLocs.length === 0) {
            errors.push('Selecione pelo menos uma localização');
        }

        const selectCL = document.getElementById('checklistVinculado');
        const selectedCLs = Array.from(selectCL.selectedOptions).map(opt => opt.value).filter(v => v);
        if (selectedCLs.length === 0) {
            errors.push('Selecione pelo menos um checklist vinculado (obrigatório)');
        }

        if (!document.getElementById('empresaExecutora')?.value) {
            errors.push('Informe a empresa executora');
        }

        return errors;
    }

    async saveOS() {
        console.log('💾 osModule.saveOS() started. EditMode:', this.isEditMode);
        const errors = this.validateForm();
        if (errors.length > 0) {
            console.warn('⚠️ Validation failed:', errors);
            showToast('⚠️ ' + errors[0], 'error');
            return;
        }

        showLoading(true, 'Salvando Ordem de Serviço...', 30, 'Processando dados da OS...');

        try {
            const data = this.collectFormData();

            // Mapeamento para o Google Sheets (Cabeçalhos da Planilha)
            const sheetData = {
                'Nº OS': data.numeroOS,
                'Data Abertura': data.dataAbertura,
                'Complemento': Array.isArray(data.complemento) ? data.complemento.join(', ') : data.complemento,
                'Modelo': data.modeloOS,
                'Checklist Vinculado': Array.isArray(data.checklistVinculado) ? data.checklistVinculado.join(', ') : data.checklistVinculado,
                'Empresa': data.empresaExecutora,
                'Tipo de Escopo': data.tipoEscopo,
                'Status': data.statusOS,
                'Valor': data.valorOS,
                'Escopo': data.descricaoEscopo,
                'Prazo Estimado': data.prazoEstimado || '',
                'EPIs Necessários': Array.isArray(data.episNecessarios) ? data.episNecessarios.join(', ') : (data.episNecessarios || ''),
                'Trabalho Altura': data.trabalhoAltura || '',
                'Obs. Segurança': data.observacoesSeguranca || '',
                'Executado Conforme': data.executadoConforme || '',
                'Planejamento OK': data.planejamentoOK || '',
                'Limpeza 5S': data.limpeza5S || '',
                'Itens_Serviço': JSON.stringify(data.itensServico),
                'Data Conclusão': data.dataConclusao || '',
                'Executantes': data.nomeExecutantes || '',
                'Obs. Técnicas': data.observacoesTecnicas || '',
                'Assinatura Solicitante': data.assinaturaSolicitante || '',
                'Nome Solicitante': data.nomeSolicitante || '',
                'Assinatura Executante': data.assinaturaExecutante || '',
                'Nome Executante': data.nomeExecutante || '',
                'unidadeDetails': JSON.stringify(data.unidadeDetails || []),
                'action': this.isEditMode ? 'update' : 'create'
            };

            // Usa o serviço centralizado que gerencia offline/sync_queue
            const success = await googleSheetsService.saveOS(sheetData);

            if (success) {
                // ATUALIZAÇÃO CRÍTICA: Vincular checklists à OS
                if (data.checklistVinculado && data.checklistVinculado.length > 0) {
                    const checklistsToUpdate = Array.isArray(data.checklistVinculado) ? data.checklistVinculado : [data.checklistVinculado];
                    const allChecklists = googleSheetsService.getSavedChecklists();

                    for (const clId of checklistsToUpdate) {
                        const targetId = GoogleSheetsService.normalizeId(clId);
                        const checklist = allChecklists.find(c => {
                            const cId = c.id || c.numeroChecklist || c['Nº Checklist'];
                            return GoogleSheetsService.normalizeId(cId) === targetId;
                        });
                        if (checklist) {
                            // Atualiza status localmente e salva
                            checklist.osLinked = true; // Flag para dashboard
                            checklist.osId = data.numeroOS;
                            checklist.status = 'vinculado'; // Status interno

                            await googleSheetsService.saveChecklist(checklist);
                            console.log(`🔗 Checklist ${clId} vinculado à OS ${data.numeroOS}`);
                        }
                    }
                }

                // --- AUTOMAÇÃO CRM: Atualiza status dos imóveis para EM REFORMA ---
                const enderecos = Array.isArray(data.complemento) ? data.complemento : (data.complemento ? data.complemento.split(',').map(s => s.trim()) : []);
                if (enderecos.length > 0) {
                    console.log(`📡 [CRM] Atualizando ${enderecos.length} imóveis para EM REFORMA...`);
                    for (const ender of enderecos) {
                        if (ender && ender !== 'S/N') {
                            await googleSheetsService.updateAddress({
                                'Complemento': ender,
                                'Situação': 'EM REFORMA'
                            });
                        }
                    }
                }

                // Mostrar animação premium de sucesso
                // showSaveSuccessAnimation(data.numeroOS);

                // Incrementa contador se não for modo teste
                this.incrementOSNumber();

                // Toast notification
                setTimeout(() => {
                    showToast(navigator.onLine ? '✅ Ordem de Serviço salva e Checklists vinculados!' : '📡 OS salva offline (aguardando rede)', 'success');
                }, 2300);

                // Refresh dashboard data se online
                if (navigator.onLine && typeof dashboardModule !== 'undefined') {
                    setTimeout(() => {
                        dashboardModule.refresh();
                    }, 2500);
                }

                // Limpa o formulário e reseta o modo de edição
                setTimeout(() => {
                    this.clearForm(true, true);
                }, 2500);
            } else {
                throw new Error('Falha no salvamento');
            }
        } catch (error) {
            console.error('Erro ao salvar OS:', error);
            showToast('❌ Erro ao salvar OS. Verifique os dados.', 'error');
        } finally {
            showLoading(false);
        }
    }

    // Método removido em favor do googleSheetsService centralizado

    // Método removido em favor do googleSheetsService centralizado

    // Clear OS form
    clearForm(resetNumber = true, silent = false) {
        this.isEditMode = false;

        const resEl = document.getElementById('searchResultOS');
        if (resEl) resEl.classList.add('hidden');

        const btnSave = document.getElementById('btnSidebarSave');
        if (btnSave) {
            btnSave.innerHTML = '<i class="fas fa-save"></i> <span>Salvar OS</span>';
        }

        document.getElementById('searchInputOS').value = '';

        // Reset all text inputs
        document.querySelectorAll('#osFormContent input[type="text"], #osFormContent textarea, #osFormContent input[type="number"]').forEach(el => {
            if (!el.readOnly) el.value = '';
        });

        // Reset selects
        document.querySelectorAll('#osFormContent select').forEach(el => {
            el.selectedIndex = 0;
        });

        // Reset checkboxes
        document.querySelectorAll('#osFormContent input[type="checkbox"]').forEach(el => {
            el.checked = false;
        });

        // Reset radios
        document.querySelectorAll('#osFormContent input[type="radio"]').forEach(el => {
            el.checked = false;
        });

        // Clear service items
        document.getElementById('itensServicoContainer').innerHTML = '';
        this.itemCounter = 0;

        // Clear signatures
        if (this.signaturePads.solicitante) this.signaturePads.solicitante.clear();
        if (this.signaturePads.executante) this.signaturePads.executante.clear();

        // Reset defaults
        if (resetNumber) {
            this.setDefaultValues();
        } else {
            const today = new Date().toISOString().split('T')[0];
            document.getElementById('dataAbertura').value = today;
        }

        if (!silent) {
            showToast('🔄 Formulário limpo!', 'success');
        }
    }

    filterChecklists(term) {
        const select = document.getElementById('checklistVinculado');
        if (!select) return;

        const normalizedTerm = term.toLowerCase().trim();
        const options = Array.from(select.options);

        options.forEach(opt => {
            if (opt.value === "") return;

            const text = opt.textContent.toLowerCase();
            const shouldShow = text.includes(normalizedTerm);

            // Use both display and hidden for maximum compatibility
            opt.style.display = shouldShow ? '' : 'none';
            opt.hidden = !shouldShow;
        });

        // Se houver apenas o "Carregando..." ou "Selecione...", e o termo não for vazio,
        // podemos tentar recarregar se o usuário parou de digitar
        if (normalizedTerm.length > 3 && options.filter(o => !o.hidden && o.value !== "").length === 0) {
            console.log('🔍 Nenhum checklist encontrado para:', normalizedTerm);
        }
    }

    filterAddresses(term) {
        const select = document.getElementById('complementoOS');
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
}

// Create global instance
const osModule = new OSModule();

// Global function to clear OS signature
function clearOSSignature(type) {
    osModule.clearSignature(type);
}

// ===== GLOBAL OS ACTIONS =====
async function generateOSPDF() {
    if (typeof osModule === 'undefined') return;

    // Validate first
    const errors = osModule.validateForm();
    if (errors.length > 0) {
        showToast('⚠️ ' + errors[0], 'error');
        return;
    }

    try {
        const data = osModule.collectFormData();
        if (typeof osPDFGenerator !== 'undefined') {
            showLoading(true);
            await osPDFGenerator.downloadPDF(data, `OS_${data.numeroOS}.pdf`);
            showToast('✅ PDF da OS gerado com sucesso!', 'success');
        } else {
            showToast('❌ Gerador de PDF não carregado', 'error');
        }
    } catch (e) {
        console.error('Erro ao gerar PDF:', e);
        showToast('❌ Erro ao gerar PDF', 'error');
    } finally {
        showLoading(false);
    }
}
