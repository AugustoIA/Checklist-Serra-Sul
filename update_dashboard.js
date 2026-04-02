const fs = require('fs');
const file = 'c:/Users/Augusto/Documents/APPS Augusto/checklist-obras/js/dashboard-module.js';
let content = fs.readFileSync(file, 'utf8');

const startMarker = "    // --- LISTA DE PROGRESSO / PROGRAMACAO ---";
const endMarker = "    // Editar Checklist: Transiciona para o formul";

const startIdx = content.indexOf(startMarker);
const endIdx = content.indexOf(endMarker);

if (startIdx === -1 || endIdx === -1) {
    console.error("Markers not found!");
    process.exit(1);
}

const newFunction = `    // --- LISTA DE PROGRESSO / PROGRAMACAO ---
    updateProgressList() {
        const container = document.getElementById('progressoReformaList');
        if (!container) return;

        let html = '';

        const linkedChecklistIds = new Set();
        this.osData.forEach(os => {
            const vinculados = GoogleSheetsService.getLinkedChecklistIds(os);
            vinculados.forEach(id => linkedChecklistIds.add(id));
        });

        const pendingChecklists = this.checklistData
            .filter(ck => {
                if (!this.isValidRecord(ck, 'checklist')) return false;
                return !linkedChecklistIds.has(GoogleSheetsService.normalizeId(ck.id || ck.ID));
            })
            .sort((a, b) => new Date(b.dataRegistro || b.dataInspecao) - new Date(a.dataRegistro || a.dataInspecao))
            .slice(0, 15);

        if (pendingChecklists.length === 0) {
            container.innerHTML = '<div style="padding:40px; text-align:center; color:#666;">Nenhum checklist pendente.</div>';
            return;
        }

        // Header
        html += '<div style="margin-bottom:20px; border-bottom:2px solid #eee; padding-bottom:10px;">' +
                '<h3 style="margin:0; color:#333; font-size:18px;">Checklists Aguardando OS</h3>' +
                '<span style="font-size:12px; color:#888;">' + pendingChecklists.length + ' itens encontrados</span>' +
                '</div>';

        // Cards
        html += pendingChecklists.map(ck => {
            const rawNumber = this.getVal(ck, ['numeroChecklist', 'Nº Checklist', 'N° Checklist', 'Checklist', 'id', 'ID']);
            const number = this.formatId(rawNumber);
            const local = this.getVal(ck, ['complemento', 'Complemento', 'Localizacao', 'Localização', 'Local', 'Endereço', 'Endereco']) || 'Sem local';
            const data = this.getVal(ck, ['dataRegistro', 'Data Registro', 'dataInspecao', 'Data Inspeção', 'Data']);
            const modelo = this.getVal(ck, ['modelo', 'Modelo']) || '-';
            const escopo = this.getVal(ck, ['tipoEscopo', 'Tipo Escopo']) || '-';
            const ckId = ck.id || ck.ID;

            return '<div class="debug-card" style="background:white !important; border:2px solid #333 !important; border-radius:8px !important; margin-bottom:15px !important; padding:0 !important; display:block !important; visibility:visible !important; opacity:1 !important; height:auto !important; min-height:100px !important; overflow:visible !important; color:#000 !important;" data-id="' + ckId + '">' +
                '<div style="background:#f0f0f0 !important; border-bottom:1px solid #333 !important; padding:10px !important; display:flex !important; justify-content:space-between !important; align-items:center !important; visibility:visible !important;">' +
                    '<b style="font-size:16px !important; color:#000 !important; display:inline !important;">CL: ' + number + '</b>' +
                    '<span style="background:#333 !important; color:white !important; padding:2px 8px !important; border-radius:4px !important; font-size:11px !important; font-weight:bold !important; display:inline !important;">AGUARDANDO OS</span>' +
                '</div>' +
                '<div style="padding:10px !important; border-bottom:1px solid #eee !important; visibility:visible !important; display:block !important;">' +
                    '<div style="color:#000 !important; font-size:14px !important; margin-bottom:5px !important; display:block !important;"><i class="fas fa-map-marker-alt" style="margin-right:8px !important;"></i>' + local + '</div>' +
                    '<div style="color:#666 !important; font-size:12px !important; display:flex !important; gap:15px !important; flex-wrap:wrap !important;">' +
                        '<span style="display:inline !important;"><i class="fas fa-calendar-alt"></i> ' + formatDateBR(data) + '</span>' +
                        '<span style="display:inline !important;"><i class="fas fa-home"></i> ' + modelo + '</span>' +
                        '<span style="display:inline !important;"><i class="fas fa-tools"></i> ' + escopo + '</span>' +
                    '</div>' +
                '</div>' +
                '<div style="padding:10px !important; display:flex !important; gap:10px !important; justify-content:flex-end !important; background:#f9f9f9 !important; visibility:visible !important;">' +
                    '<button style="padding:8px 12px !important; border-radius:4px !important; border:1px solid #ccc !important; background:#fff !important; color:#d32f2f !important; cursor:pointer !important; font-weight:bold !important; display:inline-flex !important; align-items:center !important; gap:5px !important;" onclick="dashboardModule.deleteChecklist(\\'' + ckId + '\\', \\'' + number + '\\')"><i class="fas fa-trash-alt"></i> Excluir</button>' +
                    '<button style="padding:8px 12px !important; border-radius:4px !important; border:1px solid #ccc !important; background:#fff !important; color:#388e3c !important; cursor:pointer !important; font-weight:bold !important; display:inline-flex !important; align-items:center !important; gap:5px !important;" onclick="dashboardModule.editChecklist(\\'' + ckId + '\\')"><i class="fas fa-edit"></i> Editar</button>' +
                    '<button style="padding:8px 12px !important; border-radius:4px !important; border:none !important; background:#1976d2 !important; color:white !important; cursor:pointer !important; font-weight:bold !important; display:inline-flex !important; align-items:center !important; gap:5px !important;" onclick="dashboardModule.startOSFromChecklist(\\'' + ckId + '\\')"><i class="fas fa-bolt"></i> GERAR OS</button>' +
                '</div>' +
            '</div>';
        }).join('');

        container.innerHTML = html;
    }`;

const result = content.substring(0, startIdx) + newFunction + "\n\n    " + content.substring(endIdx);
fs.writeFileSync(file, result, 'utf8');
console.log("File updated successfully.");
