const fs = require('fs');
const file = 'c:/Users/Augusto/Documents/APPS Augusto/checklist-obras/js/dashboard-module.js';
let content = fs.readFileSync(file, 'utf8');

// Fix corrupted UTF-8 sequences from PowerShell
const fixes = [
    ['N\u00c2\u00ba Checklist', 'N\u00ba Checklist'],      // Nº
    ['N\u00c2\u00b0 Checklist', 'N\u00b0 Checklist'],      // N°
    ['Localiza\u00c3\u00a7\u00c3\u00a3o', 'Localiza\u00e7\u00e3o'],  // Localização
    ['Endere\u00c3\u00a7o', 'Endere\u00e7o'],                // Endereço
    ['Inspe\u00c3\u00a7\u00c3\u00a3o', 'Inspe\u00e7\u00e3o'],       // Inspeção
];

let fixed = 0;
for (const [bad, good] of fixes) {
    const count = (content.match(new RegExp(bad.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length;
    if (count > 0) {
        content = content.split(bad).join(good);
        console.log(`Fixed: "${bad}" -> "${good}" (${count} occurrences)`);
        fixed += count;
    }
}

if (fixed > 0) {
    fs.writeFileSync(file, content, 'utf8');
    console.log(`\nSUCCESS: Fixed ${fixed} encoding issues!`);
} else {
    console.log('No encoding issues found (may already be fixed).');
}
