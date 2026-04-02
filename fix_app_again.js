const fs = require('fs');
let code = fs.readFileSync('js/app.js', 'utf8');

// Fix the "Outros" dropdown option text
code = code.replace(/outrosOpt\.textContent = '.*?';/, "outrosOpt.textContent = '✏️ Outros — Digitar endereço';");

// Remove the remaining validateFormDummy duplicate function block
code = code.replace(/function validateFormDummy\(\) \{[\s\S]*?async function saveToSheets\(\) \{/, 'async function saveToSheets() {');

fs.writeFileSync('js/app.js', code, 'utf8');
console.log('Fixed app.js');
