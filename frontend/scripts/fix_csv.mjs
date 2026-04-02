import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

const inputFile = join(process.env.USERPROFILE, 'Downloads', 'Tabela de Dados Amec  - Endereços.csv');
const outputFile = join(process.env.USERPROFILE, 'Downloads', 'imoveis_limpo.csv');

console.log('Lendo arquivo:', inputFile);

let content = readFileSync(inputFile, 'utf-8');

// Remove BOM
if (content.charCodeAt(0) === 0xFEFF) {
    content = content.slice(1);
}

const lines = content.split(/\r?\n/).filter(l => l.trim() !== '');
console.log(`Total de linhas no original: ${lines.length}`);

const outputLines = [];

// Header
let header = lines[0].trim();
if (header.startsWith('"') && header.endsWith('"')) {
    header = header.slice(1, -1);
}
outputLines.push(header);

console.log(`Header: ${header}`);
console.log(`Campos no header: ${header.split(',').length}`);

// Process data lines
for (let i = 1; i < lines.length; i++) {
    let line = lines[i].trim();
    if (!line) continue;
    
    // Remove outer quotes
    if (line.startsWith('"') && line.endsWith('"')) {
        line = line.slice(1, -1);
    }
    
    // Replace escaped double quotes "" with a placeholder
    line = line.replace(/""/g, '\x00');
    
    // Parse fields considering quotes
    const fields = [];
    let current = '';
    let inQuotes = false;
    
    for (const char of line) {
        if (char === '"' && !inQuotes) {
            inQuotes = true;
        } else if (char === '"' && inQuotes) {
            inQuotes = false;
        } else if (char === ',' && !inQuotes) {
            fields.push(current);
            current = '';
        } else {
            current += char;
        }
    }
    fields.push(current);
    
    // Clean fields - restore quotes placeholder and wrap if needed
    const cleanFields = fields.map(f => {
        f = f.replace(/\x00/g, '"').trim();
        // If field contains comma, wrap in quotes
        if (f.includes(',')) {
            return `"${f.replace(/"/g, '""')}"`;
        }
        return f;
    });
    
    outputLines.push(cleanFields.join(','));
}

writeFileSync(outputFile, outputLines.join('\n'), 'utf-8');

console.log(`\nArquivo limpo gerado: ${outputFile}`);
console.log(`Total de linhas processadas: ${outputLines.length}`);
console.log(`\nPrimeira linha de dados:`);
console.log(outputLines[1]);
