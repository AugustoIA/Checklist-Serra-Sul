// Google Sheets API Integration
// API Key provided by user

const GOOGLE_SHEETS_CONFIG = {
    API_KEY: 'AIzaSyAv0P8DyvAJUKTvVYS1t3cCO6t5UadQiTY',
    // ID da Planilha de Endereços (Atualizado)
    ADDRESSES_SPREADSHEET_ID: '1z4MZba1FQRQrGrzPt-uY9tDndHUStNY4Ocsn79_WH9U',
    ADDRESSES_RANGE: 'A:Z',
    // Link do seu Web App (Atualizado)
    APPS_SCRIPT_URL: 'https://script.google.com/macros/s/AKfycby4Shf5GGAb-cbTOutOpuwZ078WC_ICyhZwt5Ju0ik-7uGi_CC8E4WdXkk1Z0HQx08B_A/exec',
    SYNC_QUEUE_KEY: 'sync_queue_v2'
};

class GoogleSheetsService {
    constructor() {
        this.apiKey = GOOGLE_SHEETS_CONFIG.API_KEY;
        this.addressesSpreadsheetId = GOOGLE_SHEETS_CONFIG.ADDRESSES_SPREADSHEET_ID;
        this.appsScriptUrl = GOOGLE_SHEETS_CONFIG.APPS_SCRIPT_URL;
        this.cache = {
            data: null,
            timestamp: 0,
            duration: 30000 // 30 segundos
        };
        this.isFetching = false;
        this.fetchPromise = null;
    }

    /**
     * Aggressive ID Normalization
     * Strips non-alphanumeric characters and converts to uppercase.
     * Ensures "202602001" and "# 202602001" are treated as the same ID.
     */
    static normalizeId(id) {
        if (id === null || id === undefined) return '';
        return id.toString().replace(/[^a-zA-Z0-9]/g, '').toUpperCase().trim();
    }

    /**
     * Helper robusto para extrair valores com múltiplas variações de nomes de chaves
     */
    static getVal(obj, keys) {
        if (!obj) return '';
        // Converte string única para array
        const keyList = Array.isArray(keys) ? keys : [keys];

        // Tenta encontrar o valor em uma das chaves fornecidas
        for (const k of keyList) {
            if (obj[k] !== undefined && obj[k] !== null) return obj[k];
        }

        // Se não achou, tenta busca case-insensitive e parcial
        const objKeys = Object.keys(obj);
        for (const k of keyList) {
            const normalizedK = k.toLowerCase().replace(/[^\w]/g, '');
            const foundKey = objKeys.find(ok => ok.toLowerCase().replace(/[^\w]/g, '').includes(normalizedK));
            if (foundKey) return obj[foundKey];
        }

        return '';
    }

    /**
     * Extrai todos os IDs de checklists vinculados a uma OS (Global + Unidades)
     */
    static getLinkedChecklistIds(os) {
        if (!os) return [];
        const ids = new Set();

        // 1. Campo Global: "Checklist Vinculado"
        const vinculados = os.checklistVinculado || os['Checklist Vinculado'] || os['Checklists'] || '';
        if (Array.isArray(vinculados)) {
            vinculados.forEach(id => { if (id) ids.add(this.normalizeId(id)); });
        } else if (typeof vinculados === 'string' && vinculados.trim()) {
            // Suporte a strings separadas por vírgula ou JSON array
            try {
                if (vinculados.startsWith('[')) {
                    const parsed = JSON.parse(vinculados);
                    if (Array.isArray(parsed)) parsed.forEach(id => { if (id) ids.add(this.normalizeId(id)); });
                } else {
                    vinculados.split(',').forEach(id => { if (id) ids.add(this.normalizeId(id)); });
                }
            } catch (e) {
                vinculados.split(',').forEach(id => { if (id) ids.add(this.normalizeId(id)); });
            }
        }

        // 2. Campo Detalhado: "unidadeDetails" (JSON)
        let details = os.unidadeDetails || os['unidadeDetails'];
        if (typeof details === 'string' && details.startsWith('[')) {
            try {
                details = JSON.parse(details);
            } catch (e) {
                details = [];
            }
        }
        if (Array.isArray(details)) {
            details.forEach(d => {
                if (d.checklistId) ids.add(this.normalizeId(d.checklistId));
            });
        }

        return Array.from(ids);
    }

    /**
     * Fetches addresses from the source spreadsheet
     * @returns {Promise<Object[]>} Array of address objects
     */
    async fetchAddresses() {
        // Se já temos no localStorage, usamos como fallback rápido
        const cached = JSON.parse(localStorage.getItem('enderecos') || '[]');

        try {
            console.log('📡 Buscando endereços...');
            const data = await this.fetchAllData();
            return data.enderecos || cached;
        } catch (error) {
            console.error('Erro ao buscar endereços:', error);
            return cached;
        }
    }

    /**
     * Fetches all registered data (Addresses, Checklists and OS) for dashboard
     */
    async fetchAllData(force = false) {
        // Se já está buscando, retorna a promessa em andamento para evitar concorrência
        if (this.isFetching && this.fetchPromise) {
            console.log('⏳ Já existe uma busca em andamento, aguardando...');
            return this.fetchPromise;
        }

        this.fetchPromise = (async () => {
            this.isFetching = true;
            try {
                // Cache inteligente (30s de duração)
                const now = Date.now();
                if (!force && this.cache.data && (now - this.cache.timestamp < this.cache.duration)) {
                    console.log('⚡ Usando dados do cache (30s)');
                    this.isFetching = false;
                    return this.cache.data;
                }

                console.log('📡 Sincronizando dados com Google Sheets...');
                // Tenta processar fila offline antes de buscar novos dados
                this.processSyncQueue();
                
                // Sincronização Delta: Pega a data da última sincronização
                const lastSync = localStorage.getItem('lastSyncTimestamp') || '0';

                // JSONP approach to bypass CORS
                const callbackName = 'googleSheetsCallback_' + Date.now();
                const fetchUrl = `${GOOGLE_SHEETS_CONFIG.APPS_SCRIPT_URL}?callback=${callbackName}&lastSync=${lastSync}`;

                const data = await new Promise((resolve, reject) => {
                    let isResolved = false; // Flag para evitar duplicatas

                    // Create global callback function
                    window[callbackName] = (responseData) => {
                        if (isResolved) return; // Ignora se já resolvido
                        isResolved = true;

                        // Cleanup
                        delete window[callbackName];
                        const scriptElement = document.getElementById(callbackName);
                        if (scriptElement) scriptElement.remove();
                        resolve(responseData);
                    };

                    // Create script element
                    const script = document.createElement('script');
                    script.id = callbackName;
                    script.src = fetchUrl;
                    script.onerror = () => {
                        if (isResolved) return;
                        isResolved = true;
                        delete window[callbackName];
                        script.remove();
                        const msg = navigator.onLine ? 'Conexão interrompida pelo servidor' : 'Sem conexão com a internet';
                        reject(new Error(`Falha ao carregar dados (${msg})`));
                    };

                    // Timeout after 60 seconds (increased from 30s)
                    setTimeout(() => {
                        if (!isResolved && window[callbackName]) {
                            isResolved = true;
                            delete window[callbackName];
                            script.remove();
                            reject(new Error('Timeout ao buscar dados do Google Sheets (60s). Verifique sua conexão.'));
                        }
                    }, 60000);

                    document.head.appendChild(script);
                });

                if (data && data.success) {
                    console.log(`✅ Dados recebidos: ${data.enderecos?.length || 0} endereços, ${data.checklists?.length || 0} checklists.`);
                    const remoteEnderecos = Array.isArray(data.enderecos) ? data.enderecos : [];
                    const remoteChecklists = Array.isArray(data.checklists) ? data.checklists : [];
                    const remoteOS = Array.isArray(data.ordens_servico) ? data.ordens_servico : [];

                    // --- AUDITORIA DE CAMPOS (Debug) ---
                    if (remoteOS.length > 0) {
                        console.log('🔗 Auditoria OS (Colunas encontradas):', Object.keys(remoteOS[0]));
                    }
                    if (remoteChecklists.length > 0) {
                        console.log('🔗 Auditoria Checklists (Primeiro registro):', Object.keys(remoteChecklists[0]));
                    }

                    console.log(`📊 Sincronização: ${remoteEnderecos.length} imóveis, ${remoteChecklists.length} checklists, ${remoteOS.length} OS.`);

                    if (remoteEnderecos.length === 0) {
                        // Se receber vazio do servidor mas temos dados no cache, talvez seja erro temporário
                        const localCache = JSON.parse(localStorage.getItem('enderecos') || '[]');
                        if (localCache.length > 0) {
                            console.warn('⚠️ Servidor retornou lista vazia. Mantendo cache local para evitar perda de dados.');
                            // Não vamos sinalizar erro de sincronização se já temos cache, 
                            // mas também não vamos sobrescrever o cache com vazio agora.
                        } else {
                            showToast('⚠️ Nenhum imóvel encontrado no Google Sheets.', 'warning');
                        }
                    } else {
                        // showToast(`✅ Sincronizado: ${remoteEnderecos.length} imóveis carregados`, 'success');
                        // Só atualiza o cache se recebeu dados reais
                        localStorage.setItem('enderecos', JSON.stringify(remoteEnderecos));
                    }
                    
                    // Atualiza a hora da sincronização bem sucedida
                    localStorage.setItem('lastSyncTimestamp', now.toString());

                    // Mesclagem Inteligente (Filtra duplicados e mantém novos locais)
                    const localChecklists = JSON.parse(localStorage.getItem('checklists') || '[]');
                    const localOS = JSON.parse(localStorage.getItem('ordens_servico') || '[]');

                    // Regra: Dados remotos têm prioridade, mas mantemos o que é NOVO no local (ainda não subiu)
                    const mergedChecklists = this.mergeData(remoteChecklists, localChecklists, 'id');
                    const mergedOS = this.mergeData(remoteOS, localOS, 'Nº OS');

                    // NOVO: Persistência em IndexedDB dos registros completos
                    if (window.dbService) {
                        mergedChecklists.forEach(async (ck) => {
                            const ckId = ck.id || ck.ID || (ck['Nº Checklist'] ? GoogleSheetsService.normalizeId(ck['Nº Checklist']) : null);
                            if (ckId) {
                                // Só salva se tiver fotos ou se for um registro novo/remoto que queremos garantir integridade
                                // (Para otimizar, poderíamos verificar se já existe, mas o sync geralmente é menor que a cota do IDB)
                                await window.dbService.save('photos', { id: ckId, data: ck });
                            }
                        });
                    }

                    // Limpeza preventiva de fotos para não estourar a memória (QuotaExceeded)
                    const safeChecklists = mergedChecklists.map(ck => {
                        // Cria cópia sem os campos gigantes
                        const { Fotos_JSON, photos, ...rest } = ck;
                        return rest;
                    });

                    try {
                        localStorage.setItem('checklists', JSON.stringify(safeChecklists));
                    } catch (e) {
                        console.warn('⚠️ Cache local cheio. Salvando sem persistência.', e);
                    }

                    localStorage.setItem('ordens_servico', JSON.stringify(mergedOS));

                    const result = {
                        enderecos: remoteEnderecos,
                        checklists: mergedChecklists,
                        ordens_servico: mergedOS,
                        success: true,
                        timestamp: now
                    };

                    this.cache.data = result;
                    this.cache.timestamp = now;
                    
                    // Otimização Sênior: Executa limpeza de lixo na memória fora do fluxo principal
                    setTimeout(() => this.runGarbageCollector(), 2000);

                    return result;
                } else {
                    throw new Error('Falha na resposta do servidor');
                }
            } catch (error) {
                console.error('Erro ao buscar dados:', error);
                const fallback = {
                    enderecos: JSON.parse(localStorage.getItem('enderecos') || '[]'),
                    checklists: JSON.parse(localStorage.getItem('checklists') || '[]'),
                    ordens_servico: JSON.parse(localStorage.getItem('ordens_servico') || '[]'),
                    isOffline: true,
                    success: false
                };
                return fallback;
            } finally {
                this.isFetching = false;
                this.fetchPromise = null;
            }
        })();

        return this.fetchPromise;
    }

    /**
     * Saves checklist data to Google Sheets
     */
    async saveChecklist(checklistData) {
        // Save to lean cache (localStorage) for lists
        this.saveToLocalStorage(checklistData, 'checklists');

        // Save full record to IndexedDB (persistent, no size limit issues)
        if (window.dbService) {
            try {
                // Ensure ID is present
                const fullId = checklistData.id || checklistData.ID || (checklistData['Nº Checklist'] ? GoogleSheetsService.normalizeId(checklistData['Nº Checklist']) : null);
                if (fullId) {
                    await window.dbService.save('photos', { id: fullId, data: checklistData });
                    console.log('📦 Checklist completo salvo no IndexedDB');
                }
            } catch (err) {
                console.warn('⚠️ Erro ao salvar cópia no IndexedDB:', err);
            }
        }

        if (!navigator.onLine) {
            await this.addToSyncQueue('checklist', checklistData);
            return true;
        }

        try {
            await this._safePost('checklist', checklistData);
            return true;
        } catch (error) {
            console.error('Erro ao salvar checklist (indo para fila):', error);
            await this.addToSyncQueue('checklist', checklistData);
            this.cache.data = null; // Invalida cache para forçar atualização
            return true;
        }
    }

    /**
     * Saves OS data to Google Sheets
     */
    async saveOS(osData) {
        this.saveToLocalStorage(osData, 'ordens_servico');

        if (!navigator.onLine) {
            await this.addToSyncQueue('os', osData);
            return true;
        }

        try {
            await this._safePost('os', osData);
            return true;
        } catch (error) {
            console.error('Erro ao salvar OS (indo para fila):', error);
            await this.addToSyncQueue('os', osData);
            this.cache.data = null; // Invalida cache para forçar atualização
            return true;
        }
    }

    /**
     * Saves a Work Completion Form (Finalização)
     * @param {Object} finData 
     */
    async saveFinalizacao(finData) {
        this.saveToLocalStorage(finData, 'finalizacoes');

        if (!navigator.onLine) {
            await this.addToSyncQueue('finalizacao', finData);
            return true;
        }

        try {
            await this._safePost('finalizacao', finData);
            return true;
        } catch (error) {
            console.error('Erro ao salvar Finalização (indo para fila):', error);
            await this.addToSyncQueue('finalizacao', finData);
            return true;
        }
    }

    /**
     * Updates an existing address (CRM)
     * @param {Object} addressData 
     */
    async updateAddress(addressData) {
        this.updateLocalStorage(addressData, 'enderecos', 'Complemento');

        if (!navigator.onLine) {
            await this.addToSyncQueue('update_address', addressData);
            return true;
        }

        try {
            console.log('📡 Atualizando imóvel no Google Sheets...', addressData.Complemento);
            await this._safePost('update_address', addressData);
            return true;
        } catch (error) {
            console.error('Erro ao atualizar imóvel (indo para fila):', error);
            await this.addToSyncQueue('update_address', addressData);
            return true;
        }
    }
    
    /**
     * Envio POST Seguro com limite de tempo (Timeout)
     */
    async _safePost(type, payload) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 15000); // 15s timeout
        
        try {
            await fetch(this.appsScriptUrl, {
                method: 'POST', mode: 'no-cors',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ type, payload }), signal: controller.signal
            });
            clearTimeout(timeoutId);
            return true;
        } catch (error) { clearTimeout(timeoutId); throw error; }
    }

    updateLocalStorage(item, key, idField) {
        try {
            let data = JSON.parse(localStorage.getItem(key) || '[]');

            // Tenta identificar o ID de forma dinâmica se não passar idField
            const actualIdField = idField || (key === 'ordens_servico' ? 'Nº OS' : (key === 'checklists' ? 'id' : (key === 'enderecos' ? 'Complemento' : (key === 'finalizacoes' ? 'osNumber' : null))));

            if (actualIdField && item[actualIdField]) {
                const index = data.findIndex(i => (i[actualIdField] || i['id'] || i['ID']) === item[actualIdField]);
                if (index !== -1) data[index] = { ...data[index], ...item };
                else data.unshift(item);
            } else {
                data.unshift(item); // Novo no início
            }

            localStorage.setItem(key, JSON.stringify(data.slice(0, 100)));
        } catch (e) {
            console.warn(`⚠️ Erro ao salvar no localStorage (${key}).`, e);
        }
    }

    mergeData(remote, local, idField) {
        // Estratégia de União Segura com Normalização Agressiva
        const mergedMap = new Map();

        // Helper local para extrair e normalizar o ID do objeto
        const getNormalizedId = (item) => {
            const rawId = item[idField] || item['id'] || item['ID'] || item['numeroChecklist'] || item['Nº Checklist'] || item['Nº OS'] || item['osNumber'] || item['numeroOS'];
            return GoogleSheetsService.normalizeId(rawId);
        };

        // 1. Adiciona dados remotos primeiro
        remote.forEach(item => {
            const id = getNormalizedId(item);
            if (id) mergedMap.set(id, item);
        });

        // 2. Sobrepõe com dados locais (Edições pendentes ou recentes)
        local.forEach(item => {
            const id = getNormalizedId(item);
            if (id) mergedMap.set(id, item);
        });
        return Array.from(mergedMap.values());
    }

    saveToLocalStorage(data, key = 'checklists') {
        // Remove campos pesados para evitar QuotaExceededError no cache de listagem
        if (key === 'checklists') {
            const sanitized = { ...data };
            delete sanitized.Fotos_JSON;
            delete sanitized.photos;
            // Mantemos metadados essenciais para a lista
            this.updateLocalStorage(sanitized, key);
        } else {
            this.updateLocalStorage(data, key);
        }
    }

    /**
     * Helper robusto para extrair o valor do Complemento de um objeto de endereço
     */
    getComplementoValue(item) {
        if (!item) return '';
        const raw = item.Complemento || item.complemento || item.Localizacao || item.Localização || item.localizacaoOS || '';
        // Return original for display but we have normalizeId for internal matches
        return raw.toString().trim();
    }
    
    /**
     * Garbage Collector: Limpa fotos antigas do IndexedDB para liberar memória do celular
     */
    async runGarbageCollector() {
        if (!window.dbService) return;
        try {
            console.log('🧹 Iniciando Garbage Collector (Limpeza de cache)...');
            const allPhotos = await window.dbService.getAll('photos');
            const now = Date.now();
            const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;
            let deletedCount = 0;
            
            for (const record of allPhotos) {
                // Deleta fotos com mais de 30 dias (Mantendo apenas os dados de texto leves no localStorage)
                const recordDate = new Date(record.data?.dataRegistro || record.data?.dataInspecao || 0).getTime();
                if (recordDate > 0 && (now - recordDate > THIRTY_DAYS)) {
                    await window.dbService.delete('photos', record.id);
                    deletedCount++;
                }
            }
            if (deletedCount > 0) console.log(`✅ Garbage Collector: ${deletedCount} registros pesados removidos.`);
        } catch (e) { console.warn('⚠️ Erro no Garbage Collector:', e); }
    }

    /**
     * Fila de sincronização offline
     */
    async addToSyncQueue(type, payload) {
        try {
            let queue = JSON.parse(localStorage.getItem(GOOGLE_SHEETS_CONFIG.SYNC_QUEUE_KEY) || '[]');
            queue.push({ type, payload, timestamp: Date.now(), id: 'SQ-' + Date.now() });
            localStorage.setItem(GOOGLE_SHEETS_CONFIG.SYNC_QUEUE_KEY, JSON.stringify(queue));
            this.updateConnectionStatus();
        } catch (e) {
            console.error('CRÍTICO: Quota excedida também na fila de sincronização!', e);
            if (typeof showToast === 'function') showToast('❌ Memória cheia! Tente limpar fotos.', 'error');
        }
    }

    async processSyncQueue() {
        if (!navigator.onLine) return;

        let queue = JSON.parse(localStorage.getItem(GOOGLE_SHEETS_CONFIG.SYNC_QUEUE_KEY) || '[]');
        if (queue.length === 0) return;

        console.log(`🔄 Sincronizando ${queue.length} itens pendentes...`);
        // if (typeof showToast === 'function') showToast(`🔄 Sincronizando ${queue.length} itens...`, 'info');

        const remainingQueue = [];
        for (const item of queue) {
            try {
                await this._safePost(item.type, item.payload);
                console.log(`✅ Item ${item.id} sincronizado.`);
            } catch (error) {
                console.error(`❌ Falha ao sincronizar item ${item.id}:`, error);
                remainingQueue.push(item);
            }
        }

        localStorage.setItem(GOOGLE_SHEETS_CONFIG.SYNC_QUEUE_KEY, JSON.stringify(remainingQueue));
        this.updateConnectionStatus();

        if (remainingQueue.length === 0) {
            // if (typeof showToast === 'function') showToast('✅ Sincronização offline concluída!', 'success');
            
            // [REFACTOR SÊNIOR] Substituindo forte acoplamento por Eventos
            if (window.AppCore) {
                window.AppCore.events.emit('DATA_SYNCED', { source: 'syncQueue' });
            } else if (typeof dashboardModule !== 'undefined') {
                dashboardModule.loadData(); // Fallback de segurança
            }
        }
    }

    async updateConnectionStatus() {
        const el = document.getElementById('connectionStatus');
        if (!el) return;

        let queueLength = 0;
        if (typeof dbService !== 'undefined') {
            const queue = await dbService.getAll('sync_queue');
            queueLength = queue.length;
        } else {
            const queue = JSON.parse(localStorage.getItem(GOOGLE_SHEETS_CONFIG.SYNC_QUEUE_KEY) || '[]');
            queueLength = queue.length;
        }

        const isOnline = navigator.onLine;

        if (isOnline) {
            el.className = 'connection-status online';
            el.querySelector('span').textContent = queueLength > 0 ? `Online (Sincronizando ${queueLength}...)` : 'Online';
            el.querySelector('i').className = 'fas fa-circle';
        } else {
            el.className = 'connection-status offline';
            el.querySelector('span').textContent = queueLength > 0 ? `Offline (${queueLength} pendentes)` : 'Offline';
            el.querySelector('i').className = 'fas fa-unlink';
        }
    }

    /**
     * Retorna a lista de checklists mesclando dados locais (offline) e cacheados
     */
    getSavedChecklists() {
        // Pega os checklists salvos localmente
        const localChecklists = JSON.parse(localStorage.getItem('checklists') || '[]');

        // Pega os checklists remotos (Prioridade: Memória -> Dashboard -> Cache Disco)
        let remoteChecklists = [];

        if (this.cache && this.cache.data && Array.isArray(this.cache.data.checklists)) {
            remoteChecklists = this.cache.data.checklists;
        } else if (typeof dashboardModule !== 'undefined' && Array.isArray(dashboardModule.checklistData) && dashboardModule.checklistData.length > 0) {
            remoteChecklists = dashboardModule.checklistData;
        } else {
            remoteChecklists = JSON.parse(localStorage.getItem('checklists_cache') || '[]');
        }

        const mergedMap = new Map();

        // Helper para ID robusto
        const getId = (ck) => ck.id || ck.ID || ck.numeroChecklist || ck['Nº Checklist'] || ck.checklistId;

        // Primeiro, adiciona os remotos
        remoteChecklists.forEach(ck => {
            const id = getId(ck);
            if (id) mergedMap.set(id, ck);
        });

        // Depois, sobrepõe com os locais
        localChecklists.forEach(ck => {
            const id = getId(ck);
            if (id) mergedMap.set(id, ck);
        });

        return Array.from(mergedMap.values()).sort((a, b) => {
            const dateA = new Date(a.dataRegistro || a.dataInspecao || 0);
            const dateB = new Date(b.dataRegistro || b.dataInspecao || 0);
            return dateB - dateA;
        });
    }

    clearSavedChecklists() {
        localStorage.removeItem('checklists');
        localStorage.removeItem(GOOGLE_SHEETS_CONFIG.SYNC_QUEUE_KEY);
    }
}

// Iniciar ouvintes de conexão
window.addEventListener('online', () => {
    googleSheetsService.updateConnectionStatus();
    googleSheetsService.processSyncQueue();
});
window.addEventListener('offline', () => {
    googleSheetsService.updateConnectionStatus();
});

const googleSheetsService = new GoogleSheetsService();
