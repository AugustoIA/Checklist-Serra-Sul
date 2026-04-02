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

        // Reset container to avoid CSS interference
        container.style.display = 'block';
        container.style.maxHeight = 'none';
        container.style.overflow = 'visible';
        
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
            container.innerHTML = '<div style="padding: 30px; text-align: center; color: #94a3b8;"><div style="font-size: 14px;">Tudo em dia!</div></div>';
            return;
        }

        // List Header
        html += '<div style="margin-bottom: 20px; display: flex; align-items: center; justify-content: space-between;">' +
                   '<h4 style="margin: 0; font-size: 14px; color: #1e293b; font-weight: 700;">Checklists Pendentes</h4>' +
                   '<span style="background: #e2e8f0; color: #475569; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 700;">' + pendingChecklists.length + ' ITENS</span>' +
                '</div>';

        // Cards Iteration
        html += pendingChecklists.map(ck => {
            const rawNumber = this.getVal(ck, ['numeroChecklist', 'Nº Checklist', 'N° Checklist', 'Checklist', 'id', 'ID']);
            const number = this.formatId(rawNumber);
            const local = this.getVal(ck, ['complemento', 'Complemento', 'Localizacao', 'Localização', 'Local', 'Endereço', 'Endereco']) || 'Sem local';
            const data = this.getVal(ck, ['dataRegistro', 'Data Registro', 'dataInspecao', 'Data Inspeção', 'Data']);
            const modelo = this.getVal(ck, ['modelo', 'Modelo']) || '-';
            const escopo = this.getVal(ck, ['tipoEscopo', 'Tipo Escopo']) || '-';
            const ckId = ck.id || ck.ID;

            return '<div style="background: #ffffff; border: 1px solid #cbd5e1; border-left: 5px solid #2563eb; border-radius: 8px; margin-bottom: 20px; box-shadow: 0 2px 8px rgba(0,0,0,0.06); display: block; height: auto;" data-id="' + ckId + '">' +
                // Top Info
                '<div style="padding: 12px 15px; border-bottom: 1px solid #f1f5f9; display: flex; justify-content: space-between; align-items: center;">' +
                    '<div style="font-size: 15px; font-weight: 800; color: #0f172a;">CL: ' + number + '</div>' +
                    '<div style="font-size: 11px; color: #64748b; font-weight: bold;">DATA: ' + formatDateBR(data) + '</div>' +
                '</div>' +
                // Content
                '<div style="padding: 12px 15px;">' +
                    '<div style="font-size: 14px; font-weight: 600; color: #334155; margin-bottom: 8px;">' +
                        '<i class="fas fa-map-marker-alt" style="color: #ef4444; margin-right: 6px;"></i>' + local +
                    '</div>' +
                    '<div style="display: flex; gap: 15px; font-size: 12px; color: #64748b;">' +
                        '<span><i class="fas fa-home"></i> ' + modelo + '</span>' +
                        '<span><i class="fas fa-tools"></i> ' + escopo + '</span>' +
                    '</div>' +
                '</div>' +
                // Buttons (FOR EACH CARD)
                '<div style="padding: 10px; background: #f8fafc; border-top: 1px solid #f1f5f9; display: flex; gap: 10px; justify-content: flex-end;">' +
                    '<button style="padding: 8px 15px; border-radius: 6px; border: 1px solid #fca5a5; background: #fff1f2; color: #b91c1c; cursor: pointer; font-size: 12px; font-weight: 700;" onclick="dashboardModule.deleteChecklist(\\'' + ckId + '\\', \\'' + number + '\\')">' +
                        '<i class="fas fa-trash-alt"></i> EXCLUIR' +
                    '</button>' +
                    '<button style="padding: 8px 15px; border-radius: 6px; border: 1px solid #86efac; background: #f0fdf4; color: #15803d; cursor: pointer; font-size: 12px; font-weight: 700;" onclick="dashboardModule.editChecklist(\\'' + ckId + '\\')">' +
                        '<i class="fas fa-edit"></i> EDITAR' +
                    '</button>' +
                    '<button style="padding: 8px 18px; border-radius: 6px; border: none; background: #0078d4; color: #fff; cursor: pointer; font-size: 12px; font-weight: 800; box-shadow: 0 2px 4px rgba(0,0,0,0.1);" onclick="dashboardModule.startOSFromChecklist(\\'' + ckId + '\\')">' +
                        '<i class="fas fa-bolt"></i> GERAR OS' +
                    '</button>' +
                '</div>' +
            '</div>';
        }).join('');

        container.innerHTML = html;
    }';

const result = content.substring(0, startIdx) + newFunction + "\n\n    " + content.substring(endIdx);
fs.writeFileSync(file, result, 'utf8');
console.log("File updated with ultra-stable UI.");
