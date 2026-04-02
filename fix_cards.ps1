$file = "c:\Users\Augusto\Documents\APPS Augusto\checklist-obras\js\dashboard-module.js"
$content = [System.IO.File]::ReadAllText($file)

# Find the start and end of updateProgressList
$startMarker = "    // --- LISTA DE PROGRESSO / PROGRAMA"
$endMarker = "    // Editar Checklist: Transiciona para o formul"

$startIdx = $content.IndexOf($startMarker)
$endIdx = $content.IndexOf($endMarker)

if ($startIdx -lt 0 -or $endIdx -lt 0) {
    Write-Host "ERROR: Markers not found! start=$startIdx end=$endIdx"
    exit 1
}

Write-Host "Found markers at positions: start=$startIdx end=$endIdx"

$newFunction = @'
    // --- LISTA DE PROGRESSO / PROGRAMACAO ---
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
            container.innerHTML = '<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;padding:40px 20px;color:#9ca3af;gap:10px;text-align:center;"><i class="fas fa-check-circle" style="font-size:2rem;color:#d1d5db;"></i><p style="font-size:0.9rem;font-weight:500;margin:0;">Nenhum checklist aguardando OS</p></div>';
            return;
        }

        html += '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;"><span style="font-size:0.75rem;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#6b7280;">Checklists Aguardando OS</span><span style="background:#eff6ff;color:#1d4ed8;padding:2px 10px;border-radius:20px;font-size:0.75rem;font-weight:700;">' + pendingChecklists.length + ' pendente' + (pendingChecklists.length > 1 ? 's' : '') + '</span></div>';

        html += pendingChecklists.map(ck => {
            const rawNumber = this.getVal(ck, ['numeroChecklist', 'Nº Checklist', 'N° Checklist', 'Checklist', 'id', 'ID']);
            const number = this.formatId(rawNumber);
            const local = this.getVal(ck, ['complemento', 'Complemento', 'Localizacao', 'Localização', 'Local', 'Endereço', 'Endereco']) || 'Sem local';
            const data = this.getVal(ck, ['dataRegistro', 'Data Registro', 'dataInspecao', 'Data Inspeção', 'Data']);
            const modelo = this.getVal(ck, ['modelo', 'Modelo']) || '-';
            const escopo = this.getVal(ck, ['tipoEscopo', 'Tipo Escopo']) || '-';
            const ckId = ck.id || ck.ID;

            return '<div style="background:#fff;border:1px solid #e5e7eb;border-radius:12px;margin-bottom:10px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.04);" data-id="' + ckId + '">' +
                '<div style="display:flex !important;align-items:center !important;padding:14px 16px !important;gap:12px !important;border-bottom:1px solid #f3f4f6 !important;">' +
                    '<div style="width:38px;height:38px;min-width:38px;border-radius:10px;background:#eff6ff;display:flex !important;align-items:center !important;justify-content:center !important;"><i class="fas fa-clipboard-list" style="color:#2563eb;font-size:1rem;"></i></div>' +
                    '<div style="flex:1;min-width:0;">' +
                        '<div style="font-size:0.95rem;font-weight:700;color:#111827;line-height:1.3;">CL: ' + number + '</div>' +
                        '<div style="font-size:0.82rem;color:#6b7280;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;"><i class="fas fa-map-marker-alt" style="color:#9ca3af;margin-right:4px;font-size:0.7rem;"></i>' + local + '</div>' +
                    '</div>' +
                    '<div style="padding:4px 10px;border-radius:6px;font-size:0.7rem;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;background:#fef3c7;color:#92400e;white-space:nowrap;flex-shrink:0;">Aguardando OS</div>' +
                '</div>' +
                '<div style="display:flex !important;align-items:center !important;gap:20px !important;padding:10px 16px !important;background:#fafafa !important;flex-wrap:wrap;">' +
                    '<div style="display:inline-flex;align-items:center;gap:6px;font-size:0.8rem;color:#6b7280;"><i class="fas fa-calendar-alt" style="color:#9ca3af;font-size:0.75rem;"></i><span>' + formatDateBR(data) + '</span></div>' +
                    '<div style="display:inline-flex;align-items:center;gap:6px;font-size:0.8rem;color:#6b7280;"><i class="fas fa-home" style="color:#9ca3af;font-size:0.75rem;"></i><span>' + modelo + '</span></div>' +
                    '<div style="display:inline-flex;align-items:center;gap:6px;font-size:0.8rem;color:#6b7280;"><i class="fas fa-tools" style="color:#9ca3af;font-size:0.75rem;"></i><span>' + escopo + '</span></div>' +
                '</div>' +
                '<div style="display:flex !important;align-items:center !important;padding:10px 16px !important;gap:8px !important;background:#fff !important;border-top:1px solid #f3f4f6 !important;justify-content:flex-end !important;flex-wrap:wrap;">' +
                    '<button style="display:inline-flex;align-items:center;gap:6px;padding:7px 14px;border-radius:8px;font-size:0.8rem;font-weight:600;cursor:pointer;background:transparent;color:#ef4444;border:1px solid #fecaca;" onclick="dashboardModule.deleteChecklist(\'' + ckId + '\', \'' + number + '\')"><i class="fas fa-trash-alt"></i> Excluir</button>' +
                    '<button style="display:inline-flex;align-items:center;gap:6px;padding:7px 14px;border-radius:8px;font-size:0.8rem;font-weight:600;cursor:pointer;background:#f0fdf4;color:#15803d;border:1px solid #bbf7d0;" onclick="dashboardModule.editChecklist(\'' + ckId + '\')"><i class="fas fa-edit"></i> Editar</button>' +
                    '<button style="display:inline-flex;align-items:center;gap:6px;padding:7px 14px;border-radius:8px;font-size:0.8rem;font-weight:600;cursor:pointer;background:#2563eb;color:#fff;border:1px solid #2563eb;" onclick="dashboardModule.startOSFromChecklist(\'' + ckId + '\')"><i class="fas fa-bolt"></i> Gerar OS</button>' +
                '</div>' +
            '</div>';
        }).join('');

        container.innerHTML = html;
    }

'@

$before = $content.Substring(0, $startIdx)
$after = $content.Substring($endIdx)
$newContent = $before + $newFunction + "`r`n`r`n    " + $after
[System.IO.File]::WriteAllText($file, $newContent, [System.Text.Encoding]::UTF8)
Write-Host "SUCCESS: File updated with inline-styled cards!"
