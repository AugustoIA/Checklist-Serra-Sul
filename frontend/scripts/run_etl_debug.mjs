import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import csv from 'csv-parser';
import path from 'path';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

const osCsvPath = path.join(process.env.USERPROFILE, 'Downloads', 'Tabela de Dados Amec  - Ordens de Servico.csv');

const parseMoney = (str) => {
  if (!str) return null;
  const num = parseFloat(str.replace(/\./g, '').replace(',', '.'));
  return isNaN(num) ? null : num;
};

const parseDate = (str) => {
   if (!str) return null;
   try {
     const d = new Date(str);
     if (isNaN(d.getTime())) return null;
     return d.toISOString();
   } catch(e) { return null; }
};

async function run() {
  console.log('=== LENDO CSV ===');
  const osRows = [];
  await new Promise((resolve) => {
    fs.createReadStream(osCsvPath)
      .pipe(csv())
      .on('data', (data) => osRows.push(data))
      .on('end', resolve);
  });
  console.log(`${osRows.length} OS encontradas.`);
  
  // Debug: show first row keys
  if (osRows.length > 0) {
    console.log('Colunas CSV:', Object.keys(osRows[0]).join(', '));
    console.log('Valores Complemento:', osRows.map(r => r['Complemento']).join(' | '));
    console.log('Valores Empresa:', osRows.map(r => r['Empresa']).join(' | '));
  }

  // 1. Empresas
  console.log('\n=== CRIANDO EMPRESAS ===');
  const empresas = [...new Set(osRows.map(r => r['Empresa']).filter(Boolean))];
  const companyMap = {};
  for (const emp of empresas) {
    console.log(`  Buscando empresa: "${emp}"`);
    let { data: existing, error: selErr } = await supabase.from('companies').select('id').eq('name', emp).single();
    if (selErr) console.log(`    Select error: ${selErr.message}`);
    if (existing) {
       companyMap[emp] = existing.id;
       console.log(`    Encontrada: ${existing.id}`);
    } else {
       const { data: inserted, error } = await supabase.from('companies').insert({ name: emp }).select('id').single();
       if (inserted) { companyMap[emp] = inserted.id; console.log(`    Criada: ${inserted.id}`); }
       if (error) console.log(`    Insert error: ${JSON.stringify(error)}`);
    }
  }

  // 2. Properties
  console.log('\n=== CRIANDO PROPERTIES ===');
  const complementos = [...new Set(osRows.map(r => r['Complemento']).filter(Boolean))];
  const propertyMap = {};
  for (const comp of complementos) {
    console.log(`  Buscando property: "${comp}"`);
    let { data: existing, error: selErr } = await supabase.from('properties').select('id').eq('block_lot', comp).single();
    if (selErr) console.log(`    Select error: ${selErr.message}`);
    if (existing) {
       propertyMap[comp] = existing.id;
       console.log(`    Encontrada: ${existing.id}`);
    } else {
       const rowWithModel = osRows.find(r => r['Complemento'] === comp);
       let modelStr = rowWithModel ? rowWithModel['Modelo'] : 'VERONA';
       const validModels = ['MILÃO', 'VERONA', 'NÁPOLES', 'NÁPOLES_PLUS', 'APARTAMENTOS', 'IMPERIAL'];
       modelStr = modelStr && validModels.includes(modelStr.toUpperCase()) ? modelStr.toUpperCase() : 'VERONA';
       
       console.log(`    Criando com model="${modelStr}"`);
       const { data: inserted, error } = await supabase.from('properties').insert({ block_lot: comp, model: modelStr }).select('id').single();
       if (inserted) { propertyMap[comp] = inserted.id; console.log(`    Criada: ${inserted.id}`); }
       if (error) console.log(`    Insert error: ${JSON.stringify(error)}`);
    }
  }

  // 3. Service Orders
  console.log('\n=== INSERINDO OS ===');
  let successes = 0;
  for (const row of osRows) {
     let epis = [], altura = [];
     if (row['EPIs Necessários']) epis = row['EPIs Necessários'].split(',').map(s=>s.trim());
     if (row['Trabalho Altura']) altura = row['Trabalho Altura'].split(',').map(s=>s.trim());

     let formattedStatus = row['Status']?.toLowerCase() || 'pendente';
     if (!['pendente', 'andamento', 'finalizada'].includes(formattedStatus)) formattedStatus = 'pendente';

     const osNumber = row['Nº OS'] || row['\uFEFFNº OS'] || Object.values(row)[0];
     const propId = propertyMap[row['Complemento']];
     const compId = companyMap[row['Empresa']] || null;

     console.log(`  OS ${osNumber}: property_id=${propId}, company_id=${compId}, status=${formattedStatus}`);

     if (!propId || !osNumber) {
         console.log(`    SKIPPED - missing property_id or os_number`);
         continue;
     }

     const payload = {
        os_number: osNumber,
        property_id: propId,
        company_id: compId,
        status: formattedStatus,
        open_date: parseDate(row['Data Abertura']) || new Date().toISOString(),
        completion_date: parseDate(row['Data Conclusão']),
        deadline_date: parseDate(row['Prazo Estimado']),
        total_value: parseMoney(row['Valor']),
        scope_description: row['Escopo'] || 'Sem descrição',
        technical_observations: row['Obs. Segurança'],
        executors_names: row['Nome Executante'],
        safety_info: { required_epis: epis, height_work: altura },
        verification_data: { 
            executed_as_planned: row['Executado Conforme'],
            planning_ok: row['Planejamento OK'],
            cleanup_5s_done: row['Limpeza 5S']
        }
     };

     const { error } = await supabase.from('service_orders').upsert(payload, { onConflict: 'os_number' }).select();
     if (error) {
        console.log(`    ERROR: ${JSON.stringify(error)}`);
     } else {
        successes++;
        console.log(`    OK!`);
     }
  }
  console.log(`\n=== RESULTADO: ${successes} de ${osRows.length} inseridas ===`);
}

run();
