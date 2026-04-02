import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

const inputFile = join(process.env.USERPROFILE, 'Downloads', 'Tabela de Dados Amec  - Ordens de Servico.csv');
const outputFile = join(process.env.USERPROFILE, 'Downloads', 'ordens_servico_limpo.csv');

// Mapeamento: nome no Google Sheets → nome na tabela Supabase
const headerMap = {
  'Nº OS': 'num_os',
  'Data Abertura': 'data_abertura',
  'Complemento': 'complemento',
  'Modelo': 'modelo',
  'Checklist Vinculado': 'checklist_vinculado',
  'Empresa': 'empresa',
  'Tipo de Escopo': 'tipo_escopo',
  'Status': 'status',
  'Valor': 'valor',
  'Escopo': 'escopo',
  'Tipo': 'tipo',
  'Itens_Serviço': 'itens_servico',
  'Data Conclusão': 'data_conclusao',
  'Assinatura Solicitante': 'assinatura_solicitante',
  'Nome Solicitante': 'nome_solicitante',
  'Assinatura Executante': 'assinatura_executante',
  'Nome Executante': 'nome_executante',
  'Prazo Estimado': 'prazo_estimado',
  'EPIs Necessários': 'epis_necessarios',
  'Trabalho Altura': 'trabalho_altura',
  'Obs. Segurança': 'obs_seguranca',
  'Executado Conforme': 'executado_conforme',
  'Planejamento OK': 'planejamento_ok',
  'Limpeza 5S': 'limpeza_5s',
};

console.log('Lendo arquivo:', inputFile);

let content = readFileSync(inputFile, 'utf-8');

// Remove BOM
if (content.charCodeAt(0) === 0xFEFF) {
    content = content.slice(1);
}

// Parse multiline CSV character by character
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
        if (char === '\r' && nextChar === '\n') {
            i++;
        }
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

// Map headers
const originalHeaders = records[0];
const mappedHeaders = originalHeaders.map(h => {
    const mapped = headerMap[h.trim()];
    if (!mapped) console.log(`  AVISO: Header "${h}" sem mapeamento`);
    return mapped || h.trim().toLowerCase().replace(/\s+/g, '_');
});

console.log(`Header mapeado: ${mappedHeaders.join(' | ')}`);

// Write clean CSV
const outputLines = [];
outputLines.push(mappedHeaders.join(','));

for (let r = 1; r < records.length; r++) {
    const record = records[r];
    const cleanFields = record.map(field => {
        // Replace newlines with pipe separator
        let clean = field.replace(/\r?\n/g, ' | ');
        // If field contains comma, quotes, pipes or newlines, wrap in quotes
        if (clean.includes(',') || clean.includes('"') || clean.includes('|')) {
            clean = '"' + clean.replace(/"/g, '""') + '"';
        }
        return clean;
    });
    outputLines.push(cleanFields.join(','));
}

writeFileSync(outputFile, outputLines.join('\n'), 'utf-8');

console.log(`\nArquivo gerado: ${outputFile}`);
console.log(`Total: ${outputLines.length} linhas (1 header + ${outputLines.length - 1} dados)`);
