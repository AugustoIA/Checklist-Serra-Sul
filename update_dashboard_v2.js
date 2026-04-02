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
            container.innerHTML = '<div style="padding: 40px; text-align: center; color: #94a3b8; font-family: \\'Inter\\', sans-serif;">' +
                                 '<i class="fas fa-check-circle" style="font-size: 32px; margin-bottom: 12px; color: #e2e8f0;"></i>' +
                                 '<div style="font-size: 14px; font-weight: 500;">Nenhum checklist pendente.</div>' +
                                 '</div>';
            return;
        }

        // Header for the list
        html += '<div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; padding: 0 4px;">' +
                '<h4 style="margin: 0; font-size: 13px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px;">Lista de Pendências</h4>' +
                '<span style="background: #f1f5f9; color: #475569; padding: 2px 10px; border-radius: 12px; font-size: 11px; font-weight: 700;">' + pendingChecklists.length + ' checklists</span>' +
                '</div>';

        // Map through checklists to create cards
        html += pendingChecklists.map(ck => {
            const rawNumber = this.getVal(ck, ['numeroChecklist', 'Nº Checklist', 'N° Checklist', 'Checklist', 'id', 'ID']);
            const number = this.formatId(rawNumber);
            const local = this.getVal(ck, ['complemento', 'Complemento', 'Localizacao', 'Localização', 'Local', 'Endereço', 'Endereco']) || 'Sem local';
            const data = this.getVal(ck, ['dataRegistro', 'Data Registro', 'dataInspecao', 'Data Inspeção', 'Data']);
            const modelo = this.getVal(ck, ['modelo', 'Modelo']) || '-';
            const escopo = this.getVal(ck, ['tipoEscopo', 'Tipo Escopo']) || '-';
            const ckId = ck.id || ck.ID;

            return '<div class="premium-check-card" style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; margin-bottom: 16px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03); overflow: hidden; display: block !important; visibility: visible !important; opacity: 1 !important;" data-id="' + ckId + '">' +
                // Card Header
                '<div style="background: #f8fafc; padding: 12px 16px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center;">' +
                    '<div style="display: flex; align-items: center; gap: 10px;">' +
                        '<div style="width: 32px; height: 32px; border-radius: 8px; background: #e0f2fe; display: flex; align-items: center; justify-content: center;">' +
                            '<i class="fas fa-file-signature" style="color: #0284c7; font-size: 14px;"></i>' +
                        '</div>' +
                        '<div>' +
                            '<div style="font-size: 14px; font-weight: 700; color: #1e293b; line-height: 1.2;">CL: ' + number + '</div>' +
                            '<div style="font-size: 11px; color: #64748b; font-weight: 500;">' + formatDateBR(data) + '</div>' +
                        '</div>' +
                    '</div>' +
                    '<span style="background: #fefce8; color: #854d0e; padding: 4px 10px; border-radius: 8px; font-size: 10px; font-weight: 700; text-transform: uppercase;">Aguardando OS</span>' +
                '</div>' +
                // Card Details
                '<div style="padding: 16px;">' +
                    '<div style="display: flex; align-items: flex-start; gap: 12px; margin-bottom: 12px;">' +
                        '<i class="fas fa-map-marker-alt" style="color: #94a3b8; font-size: 14px; margin-top: 2px;"></i>' +
                        '<div style="font-size: 14px; color: #334155; font-weight: 500;">' + local + '</div>' +
                    '</div>' +
                    '<div style="display: flex; gap: 16px; flex-wrap: wrap;">' +
                        '<div style="display: flex; align-items: center; gap: 6px; font-size: 12px; color: #64748b;">' +
                            '<i class="fas fa-home" style="font-size: 11px;"></i>' +
                            '<span>' + modelo + '</span>' +
                        '</div>' +
                        '<div style="display: flex; align-items: center; gap: 6px; font-size: 12px; color: #64748b;">' +
                            '<i class="fas fa-tools" style="font-size: 11px;"></i>' +
                            '<span>' + escopo + '</span>' +
                        '</div>' +
                    '</div>' +
                '</div>' +
                // Card Actions
                '<div style="padding: 12px 16px; background: #ffffff; border-top: 1px solid #f1f5f9; display: flex; gap: 8px; justify-content: flex-end;">' +
                    '<button style="flex: 1; max-width: 100px; display: flex; align-items: center; justify-content: center; gap: 6px; padding: 8px 12px; border-radius: 8px; border: 1px solid #fee2e2; background: #fef2f2; color: #991b1b; cursor: pointer; font-size: 12px; font-weight: 600; transition: all 0.2s;" onclick="dashboardModule.deleteChecklist(\\'' + ckId + '\\', \\'' + number + '\\')">' +
                        '<i class="fas fa-trash-alt" style="font-size: 11px;"></i> Excluir' +
                    '</button>' +
                    '<button style="flex: 1; max-width: 100px; display: flex; align-items: center; justify-content: center; gap: 6px; padding: 8px 12px; border-radius: 8px; border: 1px solid #dcfce7; background: #f0fdf4; color: #166534; cursor: pointer; font-size: 12px; font-weight: 600; transition: all 0.2s;" onclick="dashboardModule.editChecklist(\\'' + ckId + '\\')">' +
                        '<i class="fas fa-edit" style="font-size: 11px;"></i> Editar' +
                    '</button>' +
                    '<button style="flex: 2; max-width: 140px; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 8px 16px; border-radius: 8px; border: none; background: #2563eb; color: #ffffff; cursor: pointer; font-size: 12px; font-weight: 700; transition: all 0.2s; box-shadow: 0 4px 6px -1px rgba(37, 99, 235, 0.2);" onclick="dashboardModule.startOSFromChecklist(\\'' + ckId + '\\')">' +
                        '<i class="fas fa-bolt" style="font-size: 11px;"></i> GERAR OS' +
                    '</button>' +
                '</div>' +
            '</div>';
        }).join('');

        container.innerHTML = html;
    }`;

const result = content.substring(0, startIdx) + newFunction + "\n\n    " + content.substring(endIdx);
fs.writeFileSync(file, result, 'utf8');
console.log("File updated with premium UI.");
