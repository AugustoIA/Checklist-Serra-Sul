/**
 * Script ETL - Importação de Checklists do Google Sheets CSV para Supabase
 * 
 * Resolve os problemas de:
 * 1. Encoding (UTF-8 BOM) 
 * 2. JSON complexo dentro de CSV (itens_json, fotos_json)
 * 3. Inserção direta via API (bypassa o Dashboard import)
 * 
 * Uso: node scripts/import_checklists.mjs
 */
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';
import path from 'path';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

// Caminho do CSV original do Google Sheets
const csvPath = path.join(
  process.env.USERPROFILE,
  'Downloads',
  'Tabela de Dados Amec  - Checklists.csv'
);

// ========================
// Parser CSV robusto
// ========================
function parseCSV(content) {
  // Remove BOM
  if (content.charCodeAt(0) === 0xFEFF) content = content.slice(1);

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

  return records;
}

// ========================
// Mapeamento header sheets → supabase
// ========================
const headerMap = {
  'ID': null, // pular, auto-gerado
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

// ========================
// Main
// ========================
async function run() {
  console.log('');
  console.log('╔══════════════════════════════════════════════════╗');
  console.log('║   🚀 ETL Checklists → Supabase (via API)       ║');
  console.log('╚══════════════════════════════════════════════════╝');
  console.log('');

  // 1. Lê CSV com encoding correto
  console.log(`📂 Lendo CSV: ${csvPath}`);
  let content;
  try {
    content = readFileSync(csvPath, 'utf-8');
  } catch (e) {
    console.error(`❌ Não encontrei o arquivo CSV em: ${csvPath}`);
    console.error(`   Certifique-se de que baixou a aba "Checklists" do Google Sheets como CSV.`);
    process.exit(1);
  }

  // 2. Parse
  const records = parseCSV(content);
  console.log(`✅ CSV parseado: ${records.length} linhas (1 header + ${records.length - 1} dados)`);

  if (records.length < 2) {
    console.error('❌ Nenhum dado encontrado no CSV.');
    process.exit(1);
  }

  // 3. Mapear headers
  const originalHeaders = records[0];
  console.log(`📋 Headers originais: ${originalHeaders.join(' | ')}`);

  const columnMap = [];
  for (let c = 0; c < originalHeaders.length; c++) {
    const origName = originalHeaders[c].trim();
    if (headerMap.hasOwnProperty(origName)) {
      if (headerMap[origName] !== null) {
        columnMap.push({ origIndex: c, newName: headerMap[origName] });
      } else {
        console.log(`   ⏩ Pulando coluna: "${origName}"`);
      }
    } else {
      // Coluna não mapeada - usa snake_case como fallback
      const snakeName = origName.toLowerCase().replace(/\s+/g, '_').replace(/[^\w]/g, '');
      console.log(`   ⚠️ Header "${origName}" sem mapeamento → "${snakeName}" (pulando)`);
    }
  }

  console.log(`📋 Colunas mapeadas: ${columnMap.map(c => c.newName).join(', ')}`);
  console.log('');

  // 4. Verificar se tabela já tem dados (evitar duplicatas)
  const { data: existing } = await supabase.from('checklists').select('num_checklist');
  const existingNums = new Set((existing || []).map(r => r.num_checklist));
  if (existingNums.size > 0) {
    console.log(`⚠️ Tabela já contém ${existingNums.size} checklists. Vou pular duplicatas.`);
  }

  // 5. Inserir em lotes de 10
  const BATCH_SIZE = 10;
  let successCount = 0;
  let skipCount = 0;
  let errorCount = 0;
  const errors = [];

  console.log(`🔄 Inserindo ${records.length - 1} checklists em lotes de ${BATCH_SIZE}...`);
  console.log('');

  const dataRows = records.slice(1);
  
  for (let batchStart = 0; batchStart < dataRows.length; batchStart += BATCH_SIZE) {
    const batch = dataRows.slice(batchStart, batchStart + BATCH_SIZE);
    const payloads = [];

    for (const record of batch) {
      const row = {};
      for (const { origIndex, newName } of columnMap) {
        let value = record[origIndex] || '';
        
        // Tratar campos JSON - manter como string (o Supabase aceita text/jsonb)
        if (newName === 'itens_json' || newName === 'fotos_json') {
          // Limpa newlines que vieram do CSV
          value = value.replace(/\r?\n/g, ' ').trim();
          if (value === '' || value === '{}') {
            value = null;
          }
        } else {
          value = value.trim();
          if (value === '') value = null;
        }
        
        row[newName] = value;
      }

      // Verificar duplicata
      if (row.num_checklist && existingNums.has(row.num_checklist)) {
        skipCount++;
        continue;
      }

      if (!row.num_checklist) {
        skipCount++;
        continue;
      }

      payloads.push(row);
    }

    if (payloads.length === 0) continue;

    const { data, error } = await supabase.from('checklists').insert(payloads).select('id, num_checklist');

    if (error) {
      errorCount += payloads.length;
      errors.push({ batch: batchStart, error: error.message, payloads: payloads.map(p => p.num_checklist) });
      console.log(`   ❌ Lote ${Math.floor(batchStart / BATCH_SIZE) + 1}: ${error.message}`);
      
      // Tentar inserir individualmente caso lote falhe
      console.log(`   🔄 Tentando inserção individual...`);
      for (const payload of payloads) {
        const { error: indErr } = await supabase.from('checklists').insert(payload).select('id');
        if (indErr) {
          console.log(`      ❌ ${payload.num_checklist}: ${indErr.message}`);
        } else {
          successCount++;
          errorCount--;
          console.log(`      ✅ ${payload.num_checklist}`);
        }
      }
    } else {
      successCount += payloads.length;
      const nums = (data || []).map(d => d.num_checklist).join(', ');
      process.stdout.write(`   ✅ Lote ${Math.floor(batchStart / BATCH_SIZE) + 1}: ${nums}\n`);
    }
  }

  // 6. Resultado final
  console.log('');
  console.log('╔══════════════════════════════════════════════════╗');
  console.log('║             📊 RESULTADO FINAL                  ║');
  console.log('╠══════════════════════════════════════════════════╣');
  console.log(`║  ✅ Inseridos com sucesso: ${String(successCount).padStart(4)}                  ║`);
  console.log(`║  ⏩ Pulados (duplicatas):  ${String(skipCount).padStart(4)}                  ║`);
  console.log(`║  ❌ Erros:                 ${String(errorCount).padStart(4)}                  ║`);
  console.log(`║  📋 Total no CSV:          ${String(dataRows.length).padStart(4)}                  ║`);
  console.log('╚══════════════════════════════════════════════════╝');

  if (errors.length > 0) {
    console.log('\n⚠️ Detalhes dos erros:');
    errors.forEach((e, i) => {
      console.log(`   ${i + 1}. Lote ${e.batch}: ${e.error}`);
      console.log(`      Checklists: ${e.payloads.join(', ')}`);
    });
  }
}

run().catch(console.error);
