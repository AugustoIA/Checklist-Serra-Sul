const fs = require('fs');
let code = fs.readFileSync('js/app.js', 'utf8');

// Chunk 1
const chunk1Regex = /(\/\/\s*Initialize checklist number[\s\S]*?updateChecklistNumberUI\(\);[\s\S]*?)(\/\/\s*Setup premium navigation)/;
code = code.replace(chunk1Regex, `$1// Setup dynamic "Outros" inputs\n    setupDynamicCustomInputs();\n\n    $2`);

// Chunk 2
const chunk2Regex = /(\/\/\s*=====\s*COLLECT FORM DATA\s*=====\s*function collectFormData\(\)\s*\{)/;
const setupDynamicStr = `
// ===== DYNAMIC CUSTOM INPUTS (OUTROS) =====
function setupDynamicCustomInputs() {
    const fields = [
        { selectId: 'modelo', customId: 'modeloCustom' },
        { selectId: 'tipoEscopo', customId: 'tipoEscopoCustom' }
    ];

    fields.forEach(field => {
        const select = document.getElementById(field.selectId);
        const customInput = document.getElementById(field.customId);
        if (select && customInput) {
            select.addEventListener('change', (e) => {
                if (e.target.value === '__outros__') {
                    customInput.style.display = 'block';
                    customInput.focus();
                } else {
                    customInput.style.display = 'none';
                    customInput.value = '';
                }
            });
        }
    });
}

`;
code = code.replace(chunk2Regex, setupDynamicStr + `$1`);

// Chunk 3
const chunk3Regex = /(const complementoSel = document\.getElementById\("complemento"\)\?\.value \|\| "";[\s\S]*?const complemento = complementoSel === "__outros__"[\s\S]*?\? document\.getElementById\("complementoCustom"\)\?\.value\?\.trim\(\) \|\| ""[\s\S]*?: complementoSel;)([\s\S]*?return\s*\{[\s\S]*?complemento:\s*complemento,)([\s\S]*?modelo:\s*)(document\.getElementById\("modelo"\)\?\.value \|\| "")(,[\s\S]*?tipoEscopo:\s*)(document\.getElementById\("tipoEscopo"\)\?\.value \|\| "")/;

const additions3 = `
    const modeloSel = document.getElementById("modelo")?.value || "";
    const modeloValue = modeloSel === "__outros__"
        ? document.getElementById("modeloCustom")?.value?.trim() || ""
        : modeloSel;
        
    const escopoSel = document.getElementById("tipoEscopo")?.value || "";
    const tipoEscopoValue = escopoSel === "__outros__"
        ? document.getElementById("tipoEscopoCustom")?.value?.trim() || ""
        : escopoSel;
`;
code = code.replace(chunk3Regex, (match, p1, p2, p3, p4, p5, p6) => {
    return p1 + '\n' + additions3 + p2 + p3 + 'modeloValue' + p5 + 'tipoEscopoValue';
});

// Chunk 4
const valPattern1 = /(if \(!document\.getElementById\("modelo"\)\?\.value\)\s*errors\.push\(".*?local do im.*?"\);)/;
code = code.replace(valPattern1, `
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
`);

// Chunk 5
const setBasicPattern = /(const set = \(id, val\) => \{ const el = document\.getElementById\(id\); if \(el\) el\.value = val \|\| ''; \};)/;

const setWithCustomStr = `    const setWithCustom = (id, customId, val) => {
        const select = document.getElementById(id);
        const customInput = document.getElementById(customId);
        if (!select || !val) return;
        
        let optionExists = false;
        for (let i = 0; i < select.options.length; i++) {
            if (select.options[i].value === val) {
                optionExists = true;
                break;
            }
        }
        
        if (optionExists) {
            select.value = val;
            if (customInput) customInput.style.display = 'none';
        } else {
            select.value = '__outros__';
            if (customInput) {
                customInput.value = val;
                customInput.style.display = 'block';
            }
        }
    };
`;
code = code.replace(setBasicPattern, `$1\n\n` + setWithCustomStr);

// Chunk 6
code = code.replace(/set\('complemento', checklist\.complemento \|\| checklist\['Complemento'\]\);/, `setWithCustom('complemento', 'complementoCustom', checklist.complemento || checklist['Complemento']);`);
code = code.replace(/set\('modelo', checklist\.modelo \|\| checklist\['Modelo'\]\);/, `setWithCustom('modelo', 'modeloCustom', checklist.modelo || checklist['Modelo']);`);
code = code.replace(/set\('tipoEscopo', checklist\.tipoEscopo \|\| checklist\['Tipo Escopo'\]\);/, `setWithCustom('tipoEscopo', 'tipoEscopoCustom', checklist.tipoEscopo || checklist['Tipo Escopo']);`);

fs.writeFileSync('js/app.js', code, 'utf8');
console.log('Successfully updated app.js via regex script');
