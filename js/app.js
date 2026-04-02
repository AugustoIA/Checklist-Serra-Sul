﻿// Main Application Logic
// Checklist de Obras - Serra Sul

// Global state
const appState = {
    currentTab: 'externa',
    currentModule: 'checklist',
    checklistData: {},
    isLoading: false,
    deferredPrompt: null,
    isTestMode: false,
    editingId: null // ID do registro em edição
};

// Helper for local ISO date (YYYY-MM-DD) avoiding timezone shifts
function getLocalISODate() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

// ===== INITIALIZATION =====
console.log('ðŸš€ js/app.js loaded');
document.addEventListener('DOMContentLoaded', async () => {
    console.log('ðŸ  Iniciando Checklist de Obras - Serra Sul');

    // Set today's date as default (Fix for late-night UTC bug)
    const today = getLocalISODate();
    const dateInput = document.getElementById('dataInspecao');
    if (dateInput) dateInput.value = today;

    // Initialize components
    await initializeApp();

    // Sincronizar numeração com a nuvem
    syncChecklistNumber();
    if (typeof osModule !== 'undefined') osModule.syncOSNumber();

    // Initialize checklist number
    updateChecklistNumberUI();

    // Setup premium navigation scroll and sidebar
    setupPremiumNavigation();
});

// ===== PREMIUM SCROLL & NAVIGATION =====
function setupPremiumNavigation() {
    const header = document.querySelector('.header');
    const backToTop = document.getElementById('backToTop');

    if (!header && !backToTop) return;

    window.addEventListener('scroll', () => {
        const scrollY = window.scrollY;

        // Header Shrink
        if (header) {
            header.classList.toggle('scrolled', scrollY > 20);
        }

        // Back to Top Visibility
        if (backToTop) {
            backToTop.classList.toggle('visible', scrollY > 500);
        }
    });

    // Check saved sidebar state
    const isMini = localStorage.getItem('sidebarMini') === 'true';
    if (isMini) {
        document.body.classList.add('mini-sidebar');
        const toggleBtn = document.getElementById('sidebarToggle');
        if (toggleBtn) toggleBtn.innerHTML = '<i class="fas fa-bars-staggered"></i>';
    }
}

function toggleSidebar() {
    const isMini = document.body.classList.toggle('mini-sidebar');
    localStorage.setItem('sidebarMini', isMini);

    const toggleBtn = document.getElementById('sidebarToggle');
    if (toggleBtn) {
        toggleBtn.innerHTML = isMini ? '<i class="fas fa-bars-staggered"></i>' : '<i class="fas fa-bars"></i>';
    }

    // Resize signatures as the container width changed
    if (typeof signatureHandler !== 'undefined') {
        setTimeout(() => signatureHandler.resizeAll(), 400);
    }
}

function scrollToTop() {
    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });
}

// ===== SEQUENTIAL NUMBER LOGIC =====
function getNextChecklistNumber() {
    const year = new Date().getFullYear();
    const lastNumber = localStorage.getItem('lastChecklistNumber') || 0;
    const nextNumber = parseInt(lastNumber) + 1;

    if (appState.isTestMode) {
        // Modo teste usa letras aleatÓ³rias para não conflitar
        const randomStr = Math.random().toString(36).substring(7).toUpperCase();
        return `TEST-CL${year}${randomStr}`;
    }

    return `CL${year}${nextNumber.toString().padStart(3, '0')}`;
}

function updateChecklistNumberUI() {
    const el = document.getElementById('numeroChecklist');
    if (el) el.value = getNextChecklistNumber();
}

function incrementChecklistNumber() {
    if (appState.isTestMode) return; // Não incrementa no modo teste

    const lastNumber = localStorage.getItem('lastChecklistNumber') || 0;
    localStorage.setItem('lastChecklistNumber', parseInt(lastNumber) + 1);
    updateChecklistNumberUI();
}

// ===== TEST MODE HANDLER =====
function toggleTestMode(isActive) {
    appState.isTestMode = isActive;

    const badge = document.getElementById('testModeBadge');
    if (isActive) {
        badge?.classList.remove('hidden');
        showToast('ðŸ§ª Modo de Teste Ativado!', 'info');
    } else {
        badge?.classList.add('hidden');
        showToast('… Modo Produção Ativado', 'success');
    }

    updateChecklistNumberUI();
    if (typeof osModule !== 'undefined') osModule.generateNewOSNumber();
}

// ===== ID SYNC LOGIC =====
async function syncChecklistNumber() {
    try {
        console.log('ðŸ”„ Sincronizando numeração de checklists...');
        const data = await googleSheetsService.fetchAllData();
        if (data && data.checklists) {
            let maxNumber = 0;
            const year = new Date().getFullYear().toString();

            data.checklists.forEach(ck => {
                const id = ck.id || ck.ID || ck.numeroChecklist || '';
                // Procura por IDs no formato CL2026XXX
                if (id.startsWith('CL' + year)) {
                    const numPart = id.substring(6); // Pega o XXX
                    const num = parseInt(numPart);
                    if (!isNaN(num) && num > maxNumber) {
                        maxNumber = num;
                    }
                }
            });

            const currentLocal = parseInt(localStorage.getItem('lastChecklistNumber') || 0);
            if (maxNumber > currentLocal) {
                console.log(`ðŸ“ˆ Atualizando contador local: ${currentLocal} -> ${maxNumber}`);
                localStorage.setItem('lastChecklistNumber', maxNumber);
                updateChecklistNumberUI();
            }
        }
    } catch (e) {
        console.error('Erro ao sincronizar numeração:', e);
    }
}

async function initializeApp() {
    // Otimização: SÓ³ mostra loading se não tiver nada no cache
    const hasCache = localStorage.getItem('enderecos') && localStorage.getItem('checklists');
    if (!hasCache) {
        showLoading(true);
    } else {
        console.log('š¡ Inicializando com cache (UI RÓ¡pida)');
    }

    try {
        // Initialize checklist content
        renderChecklistTabs();

        // Setup tab navigation
        setupTabNavigation();

        // Initialize signature pads
        if (typeof signatureHandler !== 'undefined') {
            signatureHandler.init();
        }

        // Load addresses from Google Sheets
        await loadAddresses();

        // Setup action buttons
        setupActionButtons();

        // Setup PWA install prompt
        if (typeof setupPWAInstall === 'function') {
            setupPWAInstall();
        }

        // Initialize Connection Status
        googleSheetsService.updateConnectionStatus();

        // CENTRALIZED DATA FETCH (Parallelized)
        console.log('ðŸš€ Iniciando carregamento de dados em paralelo...');
        const initialDataPromise = googleSheetsService.fetchAllData();

        // Register service worker
        if (typeof registerServiceWorker === 'function') {
            registerServiceWorker();
        }

        // Initialize modules (they will wait for the same promise if they call fetchAllData)
        if (typeof osModule !== 'undefined') {
            osModule.init();
        }

        if (typeof dashboardModule !== 'undefined') {
            dashboardModule.init();
        }

        if (typeof propertyModule !== 'undefined') {
            await propertyModule.init();
        }

        // Wait for first fetch to complete
        await initialDataPromise;
        googleSheetsService.processSyncQueue();

        // Setup toggle button for history section
        setupHistoryToggle();

        // showToast('… Aplicação carregada com sucesso!', 'success');
    } catch (error) {
        console.error('Erro ao inicializar:', error);
        showToast('š ï¸ Erro ao carregar. Verifique a conexão.', 'error');
    } finally {
        showLoading(false);
    }
}

// ===== HISTORY TOGGLE =====
function setupHistoryToggle() {
    const toggleBtn = document.getElementById('toggleHistoryBtn');
    const wrapper = document.getElementById('historyContentWrapper');
    const icon = toggleBtn?.querySelector('.toggle-icon');

    if (!toggleBtn || !wrapper) return;

    toggleBtn.addEventListener('click', () => {
        wrapper.classList.toggle('collapsed');
        if (icon) {
            icon.textContent = wrapper.classList.contains('collapsed') ? 'ž•' : 'ž–';
        }
    });
}

// Global function to toggle mobile tool sheet
function toggleMobileTools() {
    const widgets = document.querySelector('.sidebar-widgets');
    const backdrop = document.getElementById('mobileBackdrop');
    if (widgets && backdrop) {
        widgets.classList.toggle('active');
        backdrop.classList.toggle('active');
        document.body.classList.toggle('no-scroll');

        // Elevate header so button remains clickable
        const header = document.querySelector('.header');
        if (header) header.classList.toggle('header-elevated');
    }
}

// ===== MODULE NAVIGATION =====
async function switchModule(moduleName) {
    // Rastreador Sênior de Navegação
    if (window.AppCore) window.AppCore.telemetry.breadcrumb('Navigated', { to: moduleName });

    // 0. Close mobile tools if open
    const widgets = document.querySelector('.sidebar-widgets');
    const backdrop = document.getElementById('mobileBackdrop');
    if (widgets) widgets.classList.remove('active');
    if (backdrop) backdrop.classList.remove('active');
    document.body.classList.remove('no-scroll');
    const header = document.querySelector('.header');
    if (header) header.classList.remove('header-elevated');

    // 1. UI RESET (Standard Buttons)
    const btnPDF = document.getElementById('btnSidebarPDF');
    const btnSave = document.getElementById('btnSidebarSave');
    const btnClear = document.getElementById('btnSidebarClear');

    // Reset visibility and text for every module switch
    if (btnSave) btnSave.style.display = 'flex';
    if (btnClear) btnClear.style.display = 'flex';
    if (btnPDF && btnPDF.querySelector('span')) {
        btnPDF.querySelector('span').textContent = 'Gerar PDF';
        if (btnPDF.classList.contains('primary')) {
            btnPDF.classList.replace('primary', 'success');
        }
    }

    // Update navigation active state
    document.querySelectorAll('.module-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.module === moduleName);
    });

    // Update module visibility with transition
    // Determine target module ID
    let moduleId;
    if (moduleName === 'os') {
        moduleId = 'moduleOS';
    } else {
        moduleId = `module${moduleName.charAt(0).toUpperCase() + moduleName.slice(1)}`;
    }

    const currentActive = document.querySelector('.module-content.active');

    if (currentActive && currentActive.id !== moduleId) {
        currentActive.style.opacity = '0';
        currentActive.style.transform = 'translateY(15px) scale(0.98)';

        setTimeout(() => {
            currentActive.classList.remove('active');
            const targetModule = document.getElementById(moduleId);
            if (targetModule) {
                targetModule.classList.add('active');
                // Force reflow
                targetModule.offsetHeight;
                targetModule.style.opacity = '1';
                targetModule.style.transform = 'translateY(0) scale(1)';

                // Ensure scrolling back to top for fluid feel
                window.scrollTo({ top: 0, behavior: 'instant' });

                // Centralized fix: Ensure signatures are resized when module becomes visible
                if (typeof signatureHandler !== 'undefined') {
                    setTimeout(() => signatureHandler.resizeAll(), 300);
                }
            }
        }, 200); // Fluid timing
    } else {
        const targetModule = document.getElementById(moduleId);
        if (targetModule) {
            targetModule.classList.add('active');
            targetModule.style.opacity = '1';
            targetModule.style.transform = 'translateY(0)';

            // Centralized fix: Resize even if no animation occurred (first load/direct switch)
            if (typeof signatureHandler !== 'undefined') {
                setTimeout(() => signatureHandler.resizeAll(), 100);
            }
        }
    }

    appState.currentModule = moduleName;
    document.body.setAttribute('data-current-module', moduleName);

    // Update header
    const headerTitle = document.getElementById('headerTitle');
    const headerSubtitle = document.getElementById('headerSubtitle');

    if (moduleName === 'checklist') {
        headerTitle.textContent = 'CHECK-LIST';
        headerSubtitle.textContent = 'INSPEÓ‡ÓƒO PARA REFORMA DE IMÓ“VEL';

        // Initialize/Resize Checklist signatures
        if (typeof signatureHandler !== 'undefined') {
            signatureHandler.init();
        }
    } else if (moduleName === 'os') {
        headerTitle.textContent = 'ORDEM DE SERVIÓ‡O';
        headerSubtitle.textContent = 'DOCUMENTAÓ‡ÓƒO TÓ‰CNICA';

        // Initialize/Resize OS signatures
        if (typeof osModule !== 'undefined') {
            osModule.initSignatures();
            await osModule.loadChecklists();
            await osModule.loadAddresses();
        }
    } else if (moduleName === 'dashboard') {
        headerTitle.textContent = 'DASHBOARD';
        headerSubtitle.textContent = 'PAINEL DE CONTROLE';

        // Refresh dashboard data
        if (typeof dashboardModule !== 'undefined') {
            await dashboardModule.refresh();
        }
    } else if (moduleName === 'property') {
        headerTitle.textContent = 'IDENTIDADE DO IMÓ“VEL';
        headerSubtitle.textContent = 'GESTÓƒO COMPLETA DE ATIVOS';

        // Override settings for Property module
        if (btnPDF && btnPDF.querySelector('span')) {
            btnPDF.querySelector('span').textContent = 'Gerar RelatÓ³rio';
            btnPDF.classList.replace('success', 'primary');
        }
        if (btnSave) btnSave.style.display = 'none';
        if (btnClear) btnClear.style.display = 'none';

        if (typeof propertyModule !== 'undefined') {
            await propertyModule.init();
        }
    } else if (moduleName === 'finalizacao') {
        headerTitle.textContent = 'FINALIZAÓ‡ÓƒO DE OBRA';
        headerSubtitle.textContent = 'FORMULÓRIO DE ENTREGA TÓ‰CNICA';
        if (typeof finalizacaoModule !== 'undefined') {
            await finalizacaoModule.loadAvailableOS();
        }
    }

    // Persist last state (optional)
    localStorage.setItem('lastActiveModule', moduleName);

    // Update URL hash
    window.location.hash = moduleName;
}

function checkURLHash() {
    const hash = window.location.hash.replace('#', '');
    if (hash === 'os' || hash === 'checklist' || hash === 'dashboard') {
        switchModule(hash);
    }
}

// Listen for hash changes
window.addEventListener('hashchange', checkURLHash);

// ===== GENERATE OS PDF =====
async function generateOSPDF() {
    showLoading(true);

    try {
        const data = osModule.collectFormData();
        const errors = osModule.validateForm();

        if (errors.length > 0) {
            showToast('š ï¸ ' + errors[0], 'error');
            showLoading(false);
            return;
        }

        // Resolve checklist IDs to display numbers
        if (data.checklistVinculado && Array.isArray(data.checklistVinculado)) {
            const savedChecklists = googleSheetsService.getSavedChecklists();
            const displayNumbers = data.checklistVinculado.map(id => {
                const checklist = savedChecklists.find(ck => (ck.id || ck.ID) === id);
                if (checklist) {
                    return checklist.numeroChecklist || checklist['NÂº Checklist'] || id;
                }
                return id;
            });
            data.checklistDisplay = displayNumbers.join(', ');
        } else {
            data.checklistDisplay = data.checklistVinculado || '-';
        }

        const safeOS = sanitizeFilename(data.numeroOS || 'SemNumero');
        const safeLocal = sanitizeFilename(data.complemento || 'SemLocal');
        const filename = `OS_${safeOS}_${safeLocal}.pdf`;

        if (typeof osPDFGenerator !== 'undefined') {
            await osPDFGenerator.downloadPDF(data, filename);
            showToast('… PDF da OS gerado com sucesso!', 'success');
        } else {
            throw new Error('Gerador de PDF de OS não carregado');
        }
    } catch (error) {
        console.error('Erro ao gerar PDF da OS:', error);
        showToast('Œ Erro ao gerar PDF. Tente novamente.', 'error');
    } finally {
        showLoading(false);
    }
}

// ===== SANITIZE FILENAME =====
// ===== SANITIZE FILENAME =====
function sanitizeFilename(str) {
    if (!str) return 'unknown'; // Handle null/undefined/empty
    return String(str) // Ensure it's a string (e.g. if number passed)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '') // Remove accents
        .replace(/[^a-zA-Z0-9-_]/g, '_') // Replace special chars with underscore
        .replace(/_+/g, '_') // Replace multiple underscores with single
        .replace(/^_|_$/g, '') // Remove leading/trailing underscores
        .substring(0, 50); // Limit length
}

// ===== CHECKLIST RENDERING =====
function renderChecklistTabs() {
    const contentContainer = document.getElementById('checklistContent');
    if (!contentContainer) return;

    contentContainer.innerHTML = '';

    // Initial progress update after rendering
    setTimeout(() => {
        if (typeof updateGlobalProgress === 'function') updateGlobalProgress();
    }, 100);

    Object.entries(CHECKLIST_DATA).forEach(([key, section], index) => {
        const panel = document.createElement('div');
        panel.className = `tab-panel ${index === 0 ? 'active' : ''}`;
        panel.id = `panel-${key}`;
        panel.setAttribute('data-section', key);

        let itemsHtml = '';
        if (section.subsections) {
            Object.entries(section.subsections).forEach(([subKey, subsection]) => {
                itemsHtml += `
                    <div class="subsection">
                        <h4 class="subsection-title">${subsection.title}</h4>
                        <div class="checklist-grid">
                            ${subsection.items.map(item => renderChecklistItem(item)).join('')}
                        </div>
                        
                        <!-- Room Specific Photos (Subsection Level) -->
                        <div class="room-photos-container">
                            ${renderPhotoField(`photo-before-${key}-${subKey}`, `ðŸ” Antes da Reforma (${subsection.title})`, `preview-before-${key}-${subKey}`)}
                            ${renderPhotoField(`photo-after-${key}-${subKey}`, `ðŸ Depois da Reforma (${subsection.title})`, `preview-after-${key}-${subKey}`)}
                        </div>
                    </div>
                `;
            });
        } else {
            itemsHtml = `
                <div class="checklist-grid">
                    ${section.items.map(item => renderChecklistItem(item)).join('')}
                </div>
                
                <!-- Section Level Photos -->
                <div class="room-photos-container">
                    ${renderPhotoField(`photo-before-${key}`, `ðŸ” Antes da Reforma (${section.title})`, `preview-before-${key}`)}
                    ${renderPhotoField(`photo-after-${key}`, `ðŸ Depois da Reforma (${section.title})`, `preview-after-${key}`)}
                </div>
            `;
        }

        panel.innerHTML = `
            <h3 class="section-title">${section.title}</h3>
            ${itemsHtml}
        `;

        contentContainer.appendChild(panel);
    });

    // Initialize item state tracking
    document.querySelectorAll('.checklist-item input[type="checkbox"]').forEach(checkbox => {
        checkbox.addEventListener('change', (e) => {
            const item = e.target.closest('.checklist-item');
            if (item) item.classList.toggle('checked', e.target.checked);
            if (typeof updateGlobalProgress === 'function') updateGlobalProgress();
        });
    });
}

function renderChecklistItem(item) {
    const qtyField = item.hasQty
        ? `<input type="number" class="item-qty" id="qty-${item.id}" min="0" placeholder="Qtd">`
        : '';

    return `
        <div class="checklist-item" data-item-id="${item.id}">
            <input type="checkbox" id="check-${item.id}" />
            <span class="item-number">${item.id}</span>
            <label for="check-${item.id}" class="item-description">${item.text}</label>
            ${qtyField}
        </div>
    `;
}

/**
 * Renderiza o campo de foto com suporte a substituição e remoção
 */
function renderPhotoField(inputId, label, previewId) {
    return `
        <div class="photo-field">
            <label>${label}</label>
            <div class="photo-upload-box" onclick="document.getElementById('${inputId}').click()">
                <input type="file" id="${inputId}" accept="image/*" class="hidden" 
                    onchange="previewImage(this, '${previewId}')">
                <div id="${previewId}" class="photo-preview">
                    <span>ž• Adicionar Foto</span>
                </div>
            </div>
        </div>
    `;
}

// ===== PHOTO PREVIEW & COMPRESSION =====
/**
 * Comprime uma imagem usando Canvas para reduzir o peso do Base64
 * @param {File} file Arquivo de imagem
 * @param {number} maxWidth Largura mÓ¡xima (default 1024)
 * @param {number} quality Qualidade JPEG (0.1 a 1.0)
 * @returns {Promise<string>} Base64 da imagem comprimida
 */
async function compressImage(file, maxWidth = 1024, quality = 0.6) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = (event) => {
            const img = new Image();
            img.src = event.target.result;
            img.onload = () => {
                const canvas = document.createElement('canvas');
                let width = img.width;
                let height = img.height;

                // Redimensiona mantendo proporção
                if (width > maxWidth) {
                    height = Math.round((height * maxWidth) / width);
                    width = maxWidth;
                }

                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);

                // Exporta como JPEG comprimido
                const compressedBase64 = canvas.toDataURL('image/jpeg', quality);
                resolve(compressedBase64);
            };
            img.onerror = (err) => reject(err);
        };
        reader.onerror = (err) => reject(err);
    });
}

async function previewImage(input, previewId) {
    const preview = document.getElementById(previewId);
    if (input.files && input.files[0]) {
        // Indicador de "Carregando/Processando"
        const originalContent = preview.innerHTML;
        preview.innerHTML = '<div class="loading-spinner-small"><span>³ Comprimindo...</span></div>';

        try {
            const compressedBase64 = await compressImage(input.files[0]);
            preview.innerHTML = `
                <img src="${compressedBase64}" alt="Preview">
                <div class="photo-actions">
                    <button type="button" class="btn-photo-action remove" title="Remover Foto" 
                        onclick="removePhoto('${previewId}', '${input.id}', event)">
                        <i class="fas fa-trash-alt"></i>
                    </button>
                    <button type="button" class="btn-photo-action change" title="Alterar Foto"
                        onclick="event.stopPropagation(); document.getElementById('${input.id}').click();">
                        <i class="fas fa-sync-alt"></i>
                    </button>
                </div>
            `;
            preview.setAttribute('data-base64', compressedBase64);
        } catch (error) {
            console.error('Erro ao processar imagem:', error);
            preview.innerHTML = originalContent;
            showToast('Œ Erro ao processar imagem', 'error');
        }
    }
}

function removePhoto(previewId, inputId, event) {
    if (event) event.stopPropagation();

    const preview = document.getElementById(previewId);
    const input = document.getElementById(inputId);

    if (preview) {
        preview.innerHTML = '<span>ž• Adicionar Foto</span>';
        preview.removeAttribute('data-base64');
    }

    if (input) {
        input.value = '';
    }
}

// ===== TAB NAVIGATION =====
function setupTabNavigation() {
    const tabButtons = document.querySelectorAll('.tab-btn');

    tabButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetTab = btn.dataset.tab;
            activateTab(targetTab);
        });
    });
}

function activateTab(tabId) {
    const tabButtons = document.querySelectorAll('.tab-btn');
    const tabPanels = document.querySelectorAll('.tab-panel');
    const navCurrent = document.getElementById('navCurrentSection');

    // Update button states
    tabButtons.forEach(btn => {
        const isActive = btn.dataset.tab === tabId;
        btn.classList.toggle('active', isActive);
        if (isActive && navCurrent) {
            navCurrent.textContent = btn.querySelector('.tab-text')?.textContent || btn.textContent;
        }
    });

    // Update panel visibility
    tabPanels.forEach(panel => {
        panel.classList.toggle('active', panel.id === `panel-${tabId}`);
    });

    appState.currentTab = tabId;
    // Removed scrollIntoView to prevent jarring jumps and improve speed
}

function navigateSection(direction) {
    const tabs = Array.from(document.querySelectorAll('.tab-btn'));
    const currentIndex = tabs.findIndex(btn => btn.dataset.tab === appState.currentTab);
    let nextIndex = currentIndex + direction;

    if (nextIndex >= 0 && nextIndex < tabs.length) {
        const nextTabId = tabs[nextIndex].dataset.tab;
        activateTab(nextTabId);
    }
}

// ===== LOAD ADDRESSES =====
async function loadAddresses() {
    const select = document.getElementById('complemento');
    if (!select) return;

    try {
        const addresses = await googleSheetsService.fetchAddresses();
        select.innerHTML = '<option value="">Selecione o endereço...</option>';

        if (addresses.length === 0) {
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

        // Adiciona opção "Outros" ao final
        const outrosOpt = document.createElement('option');
        outrosOpt.value = '__outros__';
        outrosOpt.textContent = '✏️ Outros — Digitar endereço';
        select.appendChild(outrosOpt);

        // Listener para mostrar/esconder campo customizado
        select.removeEventListener('change', handleComplementoChange); // Evita duplicatas
        select.addEventListener('change', handleComplementoChange);

        // TambÓ©m atualiza o select do mÓ³dulo de ImÓ³veis se disponÓ­vel
        if (typeof propertyModule !== 'undefined') {
            propertyModule.populatePropertySelect();
        }
    } catch (error) {
        console.error('Erro ao carregar endereços:', error);
        select.innerHTML = '<option value="">Erro ao carregar endereços</option><option value="manual">Digite manualmente...</option>';

        select.addEventListener('change', (e) => {
            if (e.target.value === 'manual') {
                const addr = prompt('Digite o endereço:');
                if (addr) {
                    const option = document.createElement('option');
                    option.value = addr;
                    option.textContent = addr;
                    option.selected = true;
                    select.appendChild(option);
                }
            }
        });
    }
}

function handleComplementoChange(e) {
    const customInput = document.getElementById('complementoCustom');
    if (!customInput) return;
    
    if (e.target.value === '__outros__') {
        customInput.style.display = 'block';
        customInput.focus();
    } else {
        customInput.style.display = 'none';
        customInput.value = '';
    }
}

function filterChecklistAddresses(term) {
    const select = document.getElementById('complemento');
    if (!select) return;

    const normalizedTerm = term.toLowerCase().trim();
    const options = select.options;

    for (let i = 0; i < options.length; i++) {
        const opt = options[i];
        if (opt.value === "") continue;

        const text = opt.textContent.toLowerCase();
        const shouldShow = text.includes(normalizedTerm);

        // Use hidden and display for cross-browser compatibility
        opt.style.display = shouldShow ? 'block' : 'none';
        opt.hidden = !shouldShow;
    }
}

// ===== ACTION BUTTONS =====
function setupActionButtons() {
    const btnSaveSheets = document.getElementById('btnSidebarSave'); // Fixed ID
    if (btnSaveSheets) {
        // Remove existing listeners to avoid duplicates if any (though addEventListener stacks)
        // We rely mainly on onclick but this is a backup
        btnSaveSheets.addEventListener('click', async (e) => {
            e.preventDefault(); // Prevent double triggering if onclick also fires
            console.log('ðŸ–±ï¸ Button click registered via addEventListener');
            // onclick usually fires first.
        });
    }

    const btnGeneratePDF = document.getElementById('btnGeneratePDF');
    if (btnGeneratePDF) {
        btnGeneratePDF.addEventListener('click', async () => {
            await handleGlobalPDF();
        });
    }

    const btnClear = document.getElementById('btnClear');
    if (btnClear) {
        btnClear.addEventListener('click', () => {
            handleGlobalClear();
        });
    }
}

// ===== COLLECT FORM DATA =====
function collectFormData() {
    const items = {};
    const collectItems = (itemsList) => {
        itemsList.forEach(item => {
            const checkbox = document.getElementById(`check-${item.id}`);
            const qtyInput = document.getElementById(`qty-${item.id}`);
            items[item.id] = {
                checked: checkbox ? checkbox.checked : false,
                qty: qtyInput ? qtyInput.value : ""
            };
        });
    };
    Object.values(CHECKLIST_DATA).forEach(section => {
        if (section.subsections) {
            Object.values(section.subsections).forEach(subsection => { collectItems(subsection.items); });
        } else {
            collectItems(section.items);
        }
    });
    const allSignatures = signatureHandler.getAllSignatures();
    const photos = {};
    Object.entries(CHECKLIST_DATA).forEach(([key, section]) => {
        if (section.subsections) {
            Object.keys(section.subsections).forEach(subKey => {
                const before = document.getElementById(`preview-before-${key}-${subKey}`)?.getAttribute("data-base64") || null;
                const after = document.getElementById(`preview-after-${key}-${subKey}`)?.getAttribute("data-base64") || null;
                if (before || after) photos[`${key}_${subKey}`] = { before, after };
            });
        } else {
            const before = document.getElementById(`preview-before-${key}`)?.getAttribute("data-base64") || null;
            const after = document.getElementById(`preview-after-${key}`)?.getAttribute("data-base64") || null;
            if (before || after) photos[key] = { before, after };
        }
    });
    const complementoSel = document.getElementById("complemento")?.value || "";
    const complemento = complementoSel === "__outros__"
        ? document.getElementById("complementoCustom")?.value?.trim() || ""
        : complementoSel;
        
    const modeloSel = document.getElementById("modelo")?.value || "";
    const modelo = modeloSel === "__outros__"
        ? document.getElementById("modeloCustom")?.value?.trim() || ""
        : modeloSel;
        
    const escopoSel = document.getElementById("tipoEscopo")?.value || "";
    const tipoEscopo = escopoSel === "__outros__"
        ? document.getElementById("tipoEscopoCustom")?.value?.trim() || ""
        : escopoSel;

    return {
        id: appState.editingId || `CK-${Date.now()}`,
        numeroChecklist: document.getElementById("numeroChecklist")?.value || "CL0000000",
        dataRegistro: new Date().toISOString(),
        complemento: complemento,
        modelo: modelo,
        tipoEscopo: tipoEscopo,
        dataInspecao: document.getElementById("dataInspecao")?.value || "",
        tipoRelatorioFotos: document.getElementById("tipoRelatorioFotos")?.value || "AMBOS",
        items: items,
        photos: photos,
        observacoes: document.getElementById("observacoes")?.value || "",
        nomeInspetor: document.getElementById("nomeInspetor")?.value || "",
        assinaturaInspetor: allSignatures.inspetor,
        assinaturaResponsavel: allSignatures.responsavel
    };
}
function validateForm() {
    const errors = [];
    const compSel = document.getElementById("complemento")?.value;
    const compCustom = document.getElementById("complementoCustom")?.value;
    if (!compSel) {
        errors.push("Selecione a localização");
    } else if (compSel === "__outros__" && !compCustom?.trim()) {
        errors.push("Digite o endereço no campo personalizado");
    }

    const modSel = document.getElementById("modelo")?.value;
    const modCustom = document.getElementById("modeloCustom")?.value;
    if (!modSel) {
        errors.push("Selecione o local do imóvel");
    } else if (modSel === "__outros__" && !modCustom?.trim()) {
        errors.push("Digite o modelo do imóvel no campo personalizado");
    }

    const escopoSel = document.getElementById("tipoEscopo")?.value;
    const escopoCustom = document.getElementById("tipoEscopoCustom")?.value;
    if (escopoSel === "__outros__" && !escopoCustom?.trim()) {
        errors.push("Digite o tipo de escopo no campo personalizado");
    }

    if (!document.getElementById("dataInspecao")?.value) errors.push("Informe a data da inspeção");
    let hasCheckedItems = false;
    const checkItems = (itemsList) => {
        itemsList.forEach(item => {
            const checkbox = document.getElementById(`check-${item.id}`);
            if (checkbox && checkbox.checked) hasCheckedItems = true;
        });
    };
    Object.values(CHECKLIST_DATA).forEach(section => {
        if (section.subsections) {
            Object.values(section.subsections).forEach(subsection => { checkItems(subsection.items); });
        } else {
            checkItems(section.items);
        }
    });
    const hasObservations = document.getElementById("observacoes")?.value.trim().length > 0;
    if (!hasCheckedItems && !hasObservations) {
        errors.push("Marque pelo menos um item ou escreva uma observação");
    }
    return errors;
}
async function saveToSheets() {
    const errors = validateForm();
    if (errors.length > 0) {
        showToast('š ï¸ ' + errors[0], 'error');
        return;
    }

    // 1. InÓ­cio: Preparação
    showLoading(true, 'Salvando Checklist...', 10, 'Preparando dados...');

    try {
        // Pequena pausa para o UI respirar
        await new Promise(r => setTimeout(r, 300));

        // 2. Coleta de dados
        showLoading(true, 'Salvando Checklist...', 30, 'Coletando informações...');
        const data = collectFormData();

        // Se estiver editando, mantÓ©m o ID original
        if (appState.editingId) {
            data.id = appState.editingId;
            // MantÓ©m a data de registro original se possÓ­vel, ou marca como editado
            // data.dataRegistro = ... (opcional)
        }

        // 3. Mapeamento
        showLoading(true, 'Salvando Checklist...', 50, 'Mapeando colunas...');
        const sheetData = {
            'ID': data.id,
            'NÂº Checklist': data.numeroChecklist,
            'Data Registro': data.dataRegistro,
            'Complemento': data.complemento,
            'Modelo': data.modelo,
            'Tipo Escopo': data.tipoEscopo,
            'Data Inspeção': data.dataInspecao,
            'Tipo RelatÓ³rio Fotos': data.tipoRelatorioFotos,
            'Itens_JSON': JSON.stringify(data.items),
            'Fotos_JSON': JSON.stringify(data.photos),
            'Observações': data.observacoes,
            'Fiscal': data.nomeInspetor,
            'Assinatura Inspetor': data.assinaturaInspetor,
            'Assinatura Responsavel': data.assinaturaResponsavel
        };

        // 4. Upload (A parte mais lenta)
        showLoading(true, 'Enviando para o Banco de Dados...', 70, 'Sincronizando com Google Sheets...');

        // Simulação de progresso no envio (jÓ¡ que fetch no-cors não dÓ¡ progresso real)
        const progressTimer = setInterval(() => {
            const currentWidth = parseFloat(document.getElementById('loadingProgressBar')?.style.width) || 70;
            if (currentWidth < 95) {
                showLoading(true, 'Enviando para o Banco de Dados...', currentWidth + 2, 'Finalizando upload...');
            }
        }, 1000);

        await googleSheetsService.saveChecklist(sheetData);

        // --- AUTOMAÓ‡ÓƒO CRM: Atualiza status do imÓ³vel para AGUARDANDO REFORMA ---
        if (data.complemento) {
            console.log('ðŸ“¡ [CRM] Atualizando status do imÓ³vel para AGUARDANDO REFORMA...');
            await googleSheetsService.updateAddress({
                'Complemento': data.complemento,
                'Situação': 'AGUARDANDO REFORMA'
            });
        }

        clearInterval(progressTimer);
        showLoading(true, 'ConcluÓ­do!', 100, 'Checklist salvo com sucesso.');

        await new Promise(r => setTimeout(r, 800)); // Deixa o usuÓ¡rio ver o 100%

        showToast('… Checklist salvo com sucesso!', 'success');
        if (!appState.editingId) incrementChecklistNumber();
        handleGlobalClear(); // Limpa apÓ³s salvar
    } catch (error) {
        console.error('Erro ao salvar:', error);
        showToast('Œ Erro ao salvar. Tente novamente.', 'error');
    } finally {
        showLoading(false);
    }
}

// ===== GENERATE PDF =====
async function generatePDF() {
    const errors = validateForm();
    if (errors.length > 0) {
        showToast('š ï¸ ' + errors[0], 'error');
        return;
    }

    showLoading(true);
    try {
        const data = collectFormData();
        const safeLocal = sanitizeFilename(data.complemento || 'SemLocal');
        const safeDate = sanitizeFilename(data.dataInspecao || 'SemData');
        const filename = `Checklist_${safeLocal}_${safeDate}.pdf`;
        await pdfGenerator.downloadPDF(data, filename);
        showToast('… PDF gerado com sucesso!', 'success');
    } catch (error) {
        console.error('Erro ao gerar PDF:', error);
        showToast('Œ Erro ao gerar PDF. Tente novamente.', 'error');
    } finally {
        showLoading(false);
    }
}

async function generatePDFLeve() {
    const errors = validateForm();
    if (errors.length > 0) {
        showToast('š ï¸ ' + errors[0], 'error');
        return;
    }

    showLoading(true);
    try {
        const data = collectFormData();
        const safeLocal = sanitizeFilename(data.complemento || 'SemLocal');
        const safeDate = sanitizeFilename(data.dataInspecao || 'SemData');
        const filename = `Checklist_LEVE_${safeLocal}_${safeDate}.pdf`;
        await pdfGenerator.downloadPDF(data, filename, { skipPhotos: true });
        showToast('… PDF Leve gerado (sem fotos)!', 'success');
    } catch (error) {
        console.error('Erro ao gerar PDF Leve:', error);
        showToast('Œ Erro ao gerar PDF. Tente novamente.', 'error');
    } finally {
        showLoading(false);
    }
}

// ===== LOAD CHECKLIST TO FORM (EDIT MODE) =====
async function loadChecklistToForm(checklist) {
    if (!checklist) return;

    // 1. Limpar formulÓ¡rio atual (Reset total) sem perguntar (pois estamos carregando dados propositalmente)
    handleGlobalClear(true);

    // 2. Setar estado de edição
    appState.editingId = checklist.id || checklist.ID || null;
    document.body.classList.add('editing-mode');

    // 3. Preencher campos bÓ¡sicos
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.value = val || ''; };
    set('numeroChecklist', checklist.numeroChecklist || checklist['NÂº Checklist']);
    set('complemento', checklist.complemento || checklist['Complemento']);
    set('modelo', checklist.modelo || checklist['Modelo']);
    set('tipoEscopo', checklist.tipoEscopo || checklist['Tipo Escopo']);
    set('dataInspecao', checklist.dataInspecao || checklist['Data Inspeção']);
    set('nomeInspetor', checklist.nomeInspetor || checklist['Fiscal']);
    set('tipoRelatorioFotos', checklist.tipoRelatorioFotos || checklist['Tipo RelatÓ³rio Fotos'] || 'AMBOS');
    set('observacoes', checklist.observacoes || checklist['Observações']);

    // 4. Preencher Itens (Checkboxes e Quantidades)
    let items = checklist.items || checklist['Itens_JSON'];
    if (typeof items === 'string') {
        try { items = JSON.parse(items); } catch (e) { items = {}; }
    }

    if (items && typeof items === 'object') {
        Object.entries(items).forEach(([id, data]) => {
            const checkbox = document.getElementById(`check-${id}`);
            const qtyInput = document.getElementById(`qty-${id}`);
            if (checkbox) {
                checkbox.checked = !!data.checked;
                // Atualizar classe visual do item
                const itemContainer = checkbox.closest('.checklist-item');
                if (itemContainer) {
                    itemContainer.classList.toggle('checked', checkbox.checked);
                }
            }
            if (qtyInput) qtyInput.value = data.qty || '';
        });
        // Atualizar progresso global
        if (typeof updateGlobalProgress === 'function') updateGlobalProgress();
    }

    // 5. Preencher Fotos (Previews)
    let photos = checklist.photos || checklist['Fotos_JSON'];
    if (typeof photos === 'string') {
        try { photos = JSON.parse(photos); } catch (e) { photos = {}; }
    }

    if (photos && typeof photos === 'object') {
        Object.entries(photos).forEach(([sector, data]) => {
            // Tenta encontrar o preview pelo ID (suporta legado e novo formato)
            const tryIds = [
                sector, // Original
                sector.replace(/_/g, '-'), // Todo dash
                sector.replace('_', '-'), // HÓ­fen no separador apenas
            ];

            let previewBefore = null;
            let previewAfter = null;
            let finalId = sector;

            for (const id of tryIds) {
                const pb = document.getElementById(`preview-before-${id}`);
                const pa = document.getElementById(`preview-after-${id}`);
                if (pb || pa) {
                    previewBefore = pb;
                    previewAfter = pa;
                    finalId = id;
                    break;
                }
            }

            if (data.before && previewBefore) {
                previewBefore.innerHTML = `<img src="${data.before}" alt="Preview"><div class="photo-actions"><button type="button" class="btn-photo-action remove" onclick="removePhoto('preview-before-${finalId}', 'before-${finalId}', event)"><i class="fas fa-trash-alt"></i></button></div>`;
                previewBefore.setAttribute('data-base64', data.before);
            }
            if (data.after && previewAfter) {
                previewAfter.innerHTML = `<img src="${data.after}" alt="Preview"><div class="photo-actions"><button type="button" class="btn-photo-action remove" onclick="removePhoto('preview-after-${finalId}', 'after-${finalId}', event)"><i class="fas fa-trash-alt"></i></button></div>`;
                previewAfter.setAttribute('data-base64', data.after);
            }

            if (!previewBefore && !previewAfter) {
                console.warn(`š ï¸ Elemento de preview não encontrado para o setor: ${sector} (IDs tentados: ${tryIds.join(', ')})`);
            }
        });
    }

    // 6. Assinaturas
    if (typeof signatureHandler !== 'undefined') {
        const sigInspetor = checklist.assinaturaInspetor || checklist['Assinatura Inspetor'];
        const sigResponsavel = checklist.assinaturaResponsavel || checklist['Assinatura Responsavel'];

        if (sigInspetor) {
            signatureHandler.loadSignature('Inspetor', sigInspetor);
        }
        if (sigResponsavel) {
            signatureHandler.loadSignature('Responsavel', sigResponsavel);
        }
    }

    // 7. Estilizar botão de salvar para indicar edição
    const btnSave = document.getElementById('btnSidebarSave');
    if (btnSave) {
        btnSave.querySelector('span').textContent = 'Confirmar Edição';
        btnSave.classList.add('pulse-edit');
    }

    showToast('… Dados carregados. VocÓª pode editar o checklist.', 'success');
}

// Note: handleGlobalClear was previously duplicated here and has been unified below at line ~1425.

async function handleGlobalPDFLeve() {
    if (appState.currentModule === 'checklist') {
        await generatePDFLeve();
    } else {
        showToast('š ï¸ PDF Leve disponÓ­vel apenas para Checklists', 'warning');
    }
}

// ===== CLEAR FORM =====
function clearForm() {
    // Campos que DEVEM ser limpos
    const fields = ['complemento', 'modelo', 'tipoEscopo', 'observacoes'];
    fields.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            if (el.tagName === 'SELECT') el.selectedIndex = 0;
            else el.value = '';
        }
    });

    // Limpar campo de busca se existir
    const searchInput = document.querySelector('.select-search-input');
    if (searchInput) searchInput.value = '';
    // Resetar visibilidade das opções do select (caso tenha sido filtrado)
    if (typeof filterChecklistAddresses === 'function') filterChecklistAddresses('');

    const dataInspecao = document.getElementById('dataInspecao');
    if (dataInspecao) dataInspecao.value = getLocalISODate();

    const tipoRelatorioFotos = document.getElementById('tipoRelatorioFotos');
    if (tipoRelatorioFotos) tipoRelatorioFotos.value = 'AMBOS';

    // Clear photos (all sectors and subsections)
    Object.entries(CHECKLIST_DATA).forEach(([key, section]) => {
        const clearPhotoFields = (idSuffix) => {
            const previewBefore = document.getElementById(`preview-before-${idSuffix}`);
            const previewAfter = document.getElementById(`preview-after-${idSuffix}`);
            if (previewBefore) {
                previewBefore.innerHTML = '<span>ž• Adicionar Foto (Antes)</span>';
                previewBefore.removeAttribute('data-base64');
            }
            if (previewAfter) {
                previewAfter.innerHTML = '<span>ž• Adicionar Foto (Depois)</span>';
                previewAfter.removeAttribute('data-base64');
            }
            const fileBefore = document.getElementById(`photo-before-${idSuffix}`);
            const fileAfter = document.getElementById(`photo-after-${idSuffix}`);
            if (fileBefore) fileBefore.value = '';
            if (fileAfter) fileAfter.value = '';
        };

        if (section.subsections) {
            Object.keys(section.subsections).forEach(subKey => {
                clearPhotoFields(`${key}-${subKey}`);
            });
        } else {
            clearPhotoFields(key);
        }
    });

    // Clear items
    document.querySelectorAll('.checklist-item input[type="checkbox"]').forEach(cb => {
        cb.checked = false;
        cb.closest('.checklist-item').classList.remove('checked');
    });
    document.querySelectorAll('.checklist-item input[type="number"]').forEach(input => {
        input.value = '';
    });

    // Importante: NÓƒO limpar assinatura nem nome do inspetor conforme pedido do USER
    // signatureHandler.clearAll(); 

    // Voltar para a primeira aba
    const firstTab = document.querySelector('.tab-btn');
    if (firstTab) firstTab.click();

    updateGlobalProgress(); // Atualiza contador de progresso da inspeção
    showToast('ðŸ”„ FormulÓ¡rio limpo!', 'success');
}

function resetChecklist() {
    appState.checklistData = {};
    localStorage.removeItem('checklistDraft');

    // Chama a limpeza visual completa (sem resetar o nÓºmero do checklist nem assinaturas)
    clearForm();

    // Reset editing state
    appState.editingId = null;
    document.body.classList.remove('editing-mode');
    const btnSave = document.getElementById('btnSidebarSave');
    if (btnSave) {
        btnSave.querySelector('span').textContent = 'Salvar Checklist';
        btnSave.classList.remove('pulse-edit');
    }

    renderChecklistTabs();
    updateGlobalProgress();
    showToast('Checklist resetado com sucesso!', 'info');
}

// ===== PWA INSTALL =====
function setupPWAInstall() {
    const installBanner = document.getElementById('installBanner');
    const btnInstall = document.getElementById('btnInstall');
    const btnDismiss = document.getElementById('btnDismiss');

    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        appState.deferredPrompt = e;
        if (installBanner) installBanner.classList.remove('hidden');
    });

    if (btnInstall) {
        btnInstall.addEventListener('click', async () => {
            if (appState.deferredPrompt) {
                appState.deferredPrompt.prompt();
                const { outcome } = await appState.deferredPrompt.userChoice;
                appState.deferredPrompt = null;
                if (installBanner) installBanner.classList.add('hidden');
            }
        });
    }

    if (btnDismiss) {
        btnDismiss.addEventListener('click', () => {
            if (installBanner) installBanner.classList.add('hidden');
        });
    }
}

// ===== SERVICE WORKER =====
function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('./sw.js')
            .then(reg => console.log('SW registrado'))
            .catch(err => console.warn('SW falhou'));
    }
}

// ===== UI HELPERS =====
/**
 * Exibe ou oculta o overlay de carregamento com mensagens e progresso opcionais
 */
function showLoading(show, message = 'Carregando...', progress = null, status = '') {
    const overlay = document.getElementById('loadingOverlay');
    const msgEl = document.getElementById('loadingMessage');
    const progCont = document.getElementById('loadingProgressContainer');
    const progBar = document.getElementById('loadingProgressBar');
    const statusEl = document.getElementById('loadingStatus');

    if (overlay) {
        overlay.classList.toggle('hidden', !show);
        if (show) {
            overlay.style.display = 'flex';
            if (msgEl) msgEl.textContent = message;

            if (progCont && progBar) {
                if (progress !== null) {
                    progCont.style.display = 'block';
                    progBar.style.width = `${progress}%`;
                } else {
                    progCont.style.display = 'none';
                }
            }

            if (statusEl) statusEl.textContent = status;
        } else {
            // Pequeno delay para a animação de fadeout do CSS se houver
            setTimeout(() => {
                if (overlay.classList.contains('hidden')) {
                    overlay.style.display = 'none';
                }
            }, 300);
        }
    }
    appState.isLoading = show;
}

function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    if (!toast) return;
    if (!message || message.trim() === '') return;
    toast.textContent = message;
    toast.className = `toast ${type}`;
    toast.classList.remove('hidden');
    setTimeout(() => toast.classList.add('show'), 10);
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.classList.add('hidden'), 300);
    }, 3000);
}

// Status de conexão agora Ó© gerenciado pelo google-sheets.js e indicador visual

function formatCurrency(input) {
    let value = input.value.replace(/\D/g, '');
    if (value === '') { input.value = ''; return; }
    value = (parseInt(value) / 100).toFixed(2);
    value = value.replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    input.value = value;
}

function formatDateBR(dateStr) {
    if (!dateStr) return '---';
    try {
        const date = new Date(dateStr);
        if (isNaN(date.getTime())) return dateStr;
        return date.toLocaleDateString('pt-BR');
    } catch (e) {
        return dateStr;
    }
}

/**
 * Updates the global progress bar and tab badges
 */
function updateGlobalProgress() {
    const checklistContent = document.getElementById('moduleChecklist');
    if (!checklistContent) return;

    const checkboxes = checklistContent.querySelectorAll('.checklist-item input[type="checkbox"]');
    const totalItems = checkboxes.length;
    if (totalItems === 0) return;

    const checkedItems = Array.from(checkboxes).filter(cb => cb.checked).length;
    const percent = Math.round((checkedItems / totalItems) * 100);

    const bar = document.getElementById('globalProgressBar');
    const label = document.getElementById('globalProgressPercent');
    const sidebarBar = document.getElementById('sidebarProgressBar');
    const sidebarLabel = document.getElementById('sidebarProgressPercent');

    if (bar) bar.style.width = `${percent}%`;
    if (label) label.textContent = `${percent}%`;
    if (sidebarBar) sidebarBar.style.width = `${percent}%`;
    if (sidebarLabel) sidebarLabel.textContent = `${percent}%`;

    updateTabBadges();
}

// ===== GLOBAL SIDEBAR ACTIONS (Context Sensitive) =====
async function handleGlobalSave() {
    console.log('ðŸ’¾ handleGlobalSave called via ' + appState.currentModule);
    if (appState.currentModule === 'checklist') {
        if (typeof saveToSheets === 'function') await saveToSheets();
    } else if (appState.currentModule === 'os') {
        console.log('ðŸ’¾ Calling osModule.saveOS()...');
        if (typeof osModule !== 'undefined') await osModule.saveOS();
    } else if (appState.currentModule === 'finalizacao') {
        if (typeof finalizacaoModule !== 'undefined') await finalizacaoModule.saveFinalizacao();
    }
}

async function handleGlobalPDF() {
    if (appState.currentModule === 'checklist') {
        if (typeof generatePDF === 'function') await generatePDF();
    } else if (appState.currentModule === 'os') {
        if (typeof generateOSPDF === 'function') await generateOSPDF();
    } else if (appState.currentModule === 'property') {
        if (typeof propertyModule !== 'undefined' && propertyModule.generateFullReport) {
            await propertyModule.generateFullReport();
        }
    } else if (appState.currentModule === 'finalizacao') {
        await generateFinalizacaoPDF();
    }
}

/**
 * Unificação da função de limpeza global de formulÓ¡rios.
 * @param {boolean} force - Se true, não pede confirmação ao usuÓ¡rio.
 */
function handleGlobalClear(force = false) {
    let moduleLabel = 'Checklist';
    if (appState.currentModule === 'os') moduleLabel = 'Ordem de Serviço';
    if (appState.currentModule === 'finalizacao') moduleLabel = 'Finalização de Obra';
    if (appState.currentModule === 'property') moduleLabel = 'ImÓ³vel';

    const msg = `Deseja realmente limpar COMPLETAMENTE todos os campos do ${moduleLabel}? Esta ação não pode ser desfeita.`;

    if (force || confirm(msg)) {
        if (appState.currentModule === 'checklist') {
            resetChecklist();
        } else if (appState.currentModule === 'os') {
            if (typeof osModule !== 'undefined') osModule.clearForm();
        } else if (appState.currentModule === 'finalizacao') {
            if (typeof finalizacaoModule !== 'undefined') finalizacaoModule.clearForm();
        } else if (appState.currentModule === 'property') {
            if (typeof propertyModule !== 'undefined') propertyModule.clearForm();
        }
    }
}



function resetOSForm() {
    if (typeof osModule !== 'undefined') {
        osModule.clearForm();
    }
}

async function generateFinalizacaoPDF() {
    if (typeof finalizacaoModule === 'undefined' || typeof finalizacaoPDF === 'undefined') {
        showToast('MÓ³dulo de PDF não carregado', 'error');
        return;
    }

    const data = finalizacaoModule.collectData();
    if (!data.osNumber) {
        showToast('š ï¸ Vincule uma OS antes de gerar o PDF', 'warning');
        return;
    }

    showLoading(true);
    try {
        const doc = await finalizacaoPDF.generatePDF(data);
        const fileName = `Finalizacao_${data.osNumber}_${new Date().getTime()}.pdf`;
        doc.save(fileName);
        showToast('ðŸ“„ PDF de Finalização gerado com sucesso!', 'success');
    } catch (error) {
        console.error('Erro ao gerar PDF de finalização:', error);
        showToast('Œ Erro ao gerar PDF', 'error');
    } finally {
        showLoading(false);
    }
}

/**
 * Updates individual progress indicators on tab buttons
 */
function updateTabBadges() {
    Object.keys(CHECKLIST_DATA).forEach(key => {
        const panel = document.getElementById(`panel-${key}`);
        if (!panel) return;

        const checkboxes = panel.querySelectorAll('input[type="checkbox"]');
        const total = checkboxes.length;
        if (total === 0) return;

        const checked = Array.from(checkboxes).filter(cb => cb.checked).length;
        const tabBtn = document.querySelector(`.tab-btn[onclick*="'${key}'"]`);

        if (tabBtn) {
            let badge = tabBtn.querySelector('.tab-badge');
            if (!badge) {
                badge = document.createElement('span');
                badge.className = 'tab-badge';
                tabBtn.appendChild(badge);
            }

            if (checked === total && total > 0) {
                badge.innerHTML = '<i class="fas fa-check"></i>';
                badge.className = 'tab-badge completed';
            } else if (checked > 0) {
                badge.textContent = `${checked}/${total}`;
                badge.className = 'tab-badge in-progress';
            } else {
                badge.textContent = `0/${total}`;
                badge.className = 'tab-badge';
            }
        }
    });
}
/**
 * PREMUM MODAL SYSTEM
 * Replaces old-fashioned alert() with a modern, high-contrast modal.
 */
function showModal(title, message, icon = 'info') {
    // Remove existing modal if any
    const existing = document.getElementById('premium-modal');
    if (existing) existing.remove();

    const modal = document.createElement('div');
    modal.id = 'premium-modal';
    modal.className = 'premium-modal active';

    const iconHtml = {
        'success': '…',
        'error': 'Œ',
        'info': '„¹ï¸',
        'warning': 'š ï¸'
    }[icon] || '„¹ï¸';

    modal.innerHTML = `
        <div class="modal-backdrop"></div>
        <div class="modal-content-premium pop-in">
            <div class="modal-header-premium">
                <span class="modal-icon-premium">${iconHtml}</span>
                <h3>${title}</h3>
            </div>
            <div class="modal-body-premium">
                <p>${message.replace(/\n/g, '<br>')}</p>
            </div>
            <div class="modal-footer-premium">
                <button class="btn btn-primary" onclick="document.getElementById('premium-modal').remove()">Entendido</button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);
}

// Global exposure
window.showModal = showModal;

// ===== PDF IMPORT =====
async function handleImportPDF() {
    // Ensure we're on checklist module
    if (appState.currentModule !== 'checklist') {
        switchModule('checklist');
    }

    if (typeof pdfImporter === 'undefined') {
        showToast('Œ MÓ³dulo de importação não carregado', 'error');
        return;
    }

    showToast('ðŸ“„ Selecione o PDF do checklist...', 'info');

    try {
        const data = await pdfImporter.selectAndParsePDF();

        if (!data) {
            showToast('š ï¸ Nenhum arquivo selecionado', 'warning');
            return;
        }

        // Clear current form first
        clearForm();

        // Fill the form with extracted data
        pdfImporter.fillForm(data);

        // Show summary of what was extracted
        const summary = pdfImporter.formatSummary(data);
        showModal('ðŸ“¥ Importação de PDF', summary, 'success');

    } catch (error) {
        console.error('Erro ao importar PDF:', error);
        showToast('Œ Erro ao processar o PDF. Verifique se Ó© um PDF vÓ¡lido.', 'error');
    }
}

// ===== DATA SYNC LISTENER =====
window.addEventListener('data-updated', (event) => {
    console.log('ðŸ”„ Dados atualizados em background (Sincronização)');
    // const data = event.detail; // Dados frescos

    // Atualiza Dropdowns Globais
    loadAddresses();

    // Atualiza interface do mÓ³dulo ativo
    if (appState.currentModule === 'checklist') {
        // Opcional: sÓ³ re-renderiza se não estiver editando ativamente
    } else if (appState.currentModule === 'os' && typeof osModule !== 'undefined') {
        osModule.loadChecklists(true); // Recarrega do cache atualizado
        osModule.loadAddresses(true);
    } else if (appState.currentModule === 'dashboard' && typeof dashboardModule !== 'undefined') {
        dashboardModule.refresh();
    } else if (appState.currentModule === 'property' && typeof propertyModule !== 'undefined') {
        propertyModule.init();
    }
});

// Explicitly expose functions to global window object for inline onclick events in index.html
window.handleGlobalSave = handleGlobalSave;
window.switchModule = switchModule;
window.handleGlobalClear = handleGlobalClear;
console.log('… Global functions (handleGlobalSave, switchModule, handleGlobalClear) bound to window object');
