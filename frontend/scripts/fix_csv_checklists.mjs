import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

const inputFile = join(process.env.USERPROFILE, 'Downloads', 'Tabela de Dados Amec  - Checklists.csv');
const outputFile = join(process.env.USERPROFILE, 'Downloads', 'checklists_limpo.csv');

// Mapeamento: Google Sheets → Supabase (pula coluna "ID" pois id é auto-gerado)
const headerMap = {
  'ID': null, // pular - id auto-gerado na tabela
  'Nº Checklist': 'num_checklist',
  'Data Registro': 'data_registro',
  'Complemento': 'complemento',
  'Modelo': 'modelo',
  'Tipo Escopo': 'tipo_escopo',
  'Data Inspeção': 'data_inspecao',
  'Tipo Relatório Fotos': 'tipo_relatorio_fotos',
  'Itens_JSON': 'itens_json',
  'Fotos_JSON': 'fotos_json',
  'Observações': 'observacoes',
  'Fiscal': 'fiscal',
};

console.log('Lendo arquivo:', inputFile);

let content = readFileSync(inputFile, 'utf-8');
if (content.charCodeAt(0) === 0xFEFF) content = content.slice(1);

// Parse CSV character by character (handles multiline and quoted fields)
const chars = [...content];
const records = [];
let currentField = '';
let currentRecord = [];
let inQuotes = false;
let i = 0;

while (i < chars.length) {
    const char = chars[i];
    const nextChar = i + 1 < chars.length ? chars[i + 1] : '';
    
    if (char === '"') {
        if (inQuotes) {
            if (nextChar === '"') {
                currentField += '"';
                i += 2;
                continue;
            } else {
                inQuotes = false;
                i++;
                continue;
            }
        } else {
            inQuotes = true;
            i++;
            continue;
        }
    }
    
    if (char === ',' && !inQuotes) {
        currentRecord.push(currentField);
        currentField = '';
        i++;
        continue;
    }
    
    if ((char === '\r' || char === '\n') && !inQuotes) {
        if (char === '\r' && nextChar === '\n') i++;
        currentRecord.push(currentField);
        currentField = '';
        if (currentRecord.length > 1 || currentRecord[0] !== '') {
            records.push(currentRecord);
        }
        currentRecord = [];
        i++;
        continue;
    }
    
    currentField += char;
    i++;
}
if (currentField || currentRecord.length > 0) {
    currentRecord.push(currentField);
    if (currentRecord.length > 1 || currentRecord[0] !== '') {
        records.push(currentRecord);
    }
}

console.log(`Total de registros: ${records.length}`);
console.log(`Header original: ${records[0].join(' | ')}`);

// Identify which columns to keep and their new names
const originalHeaders = records[0];
const columnMap = []; // { origIndex, newName }
for (let c = 0; c < originalHeaders.length; c++) {
    const origName = originalHeaders[c].trim();
    if (headerMap.hasOwnProperty(origName)) {
        if (headerMap[origName] !== null) {
            columnMap.push({ origIndex: c, newName: headerMap[origName] });
        } else {
            console.log(`  Pulando coluna: "${origName}"`);
        }
    } else {
        console.log(`  AVISO: Header "${origName}" sem mapeamento, usando snake_case`);
        columnMap.push({ origIndex: c, newName: origName.toLowerCase().replace(/\s+/g, '_') });
    }
}

console.log(`Header mapeado: ${columnMap.map(c => c.newName).join(' | ')}`);

// Write clean CSV
const outputLines = [];
outputLines.push(columnMap.map(c => c.newName).join(','));

for (let r = 1; r < records.length; r++) {
    const record = records[r];
    const cleanFields = columnMap.map(({ origIndex }) => {
        const field = record[origIndex] || '';
        // Replace newlines with spaces
        let clean = field.replace(/\r?\n/g, ' ');
        // If field contains comma, quotes, or newlines, wrap in quotes
        if (clean.includes(',') || clean.includes('"')) {
            clean = '"' + clean.replace(/"/g, '""') + '"';
        }
        return clean;
    });
    outputLines.push(cleanFields.join(','));
}

writeFileSync(outputFile, outputLines.join('\n'), 'utf-8');

console.log(`\nArquivo gerado: ${outputFile}`);
console.log(`Total: ${outputLines.length} linhas (1 header + ${outputLines.length - 1} dados)`);
