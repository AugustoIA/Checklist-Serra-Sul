import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import csv from 'csv-parser';
import path from 'path';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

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
  console.log('🚀 Iniciando leitura térmica do arquivo os.csv...');
  const osRows = [];
  await new Promise((resolve) => {
    fs.createReadStream(osCsvPath)
      .pipe(csv())
      .on('data', (data) => osRows.push(data))
      .on('end', resolve);
  });
  console.log(`✅ ${osRows.length} Ordens de Serviço encontradas.`);

  // 1. Extrair e Criar Empresas Únicas
  const empresas = [...new Set(osRows.map(r => r['Empresa']).filter(Boolean))];
  const companyMap = {};
  for (const emp of empresas) {
    let { data: existing } = await supabase.from('companies').select('id').eq('name', emp).single();
    if (existing) {
       companyMap[emp] = existing.id;
    } else {
       const { data: inserted, error } = await supabase.from('companies').insert({ name: emp }).select('id').single();
       if (inserted) companyMap[emp] = inserted.id;
       if (error) console.error('Erro na empresa:', error);
    }
  }

  // 2. Extrair e Criar Imóveis Únicos (+ descobrir Categoria do Modelo pelas OS)
  const complementos = [...new Set(osRows.map(r => r['Complemento']).filter(Boolean))];
  const propertyMap = {};
  for (const comp of complementos) {
    let { data: existing } = await supabase.from('properties').select('id').eq('block_lot', comp).single();
    if (existing) {
       propertyMap[comp] = existing.id;
    } else {
       const rowWithModel = osRows.find(r => r['Complemento'] === comp);
       let modelStr = rowWithModel ? rowWithModel['Modelo'] : 'VERONA';
       const validModels = ['MILÃO', 'VERONA', 'NÁPOLES', 'NÁPOLES_PLUS', 'APARTAMENTOS', 'IMPERIAL'];
       modelStr = modelStr && validModels.includes(modelStr.toUpperCase()) ? modelStr.toUpperCase() : 'VERONA';

       const { data: inserted, error } = await supabase.from('properties').insert({ block_lot: comp, model: modelStr }).select('id').single();
       if (inserted) propertyMap[comp] = inserted.id;
       if (error) console.error('Erro no imóvel:', error);
    }
  }

  // 3. Transformar OS inteira respeitando o TypeScript Interface
  const payloads = osRows.map(row => {
     let epis = [], altura = [];
     if (row['EPIs Necessários']) epis = row['EPIs Necessários'].split(',').map(s=>s.trim());
     if (row['Trabalho Altura']) altura = row['Trabalho Altura'].split(',').map(s=>s.trim());

     let formattedStatus = row['Status']?.toLowerCase() || 'pendente';
     if (!['pendente', 'andamento', 'finalizada'].includes(formattedStatus)) formattedStatus = 'pendente';

     return {
        os_number: row['Nº OS'] || row['\uFEFFNº OS'] || Object.values(row)[0],
        property_id: propertyMap[row['Complemento']],
        company_id: companyMap[row['Empresa']] || null,
        status: formattedStatus,
        open_date: parseDate(row['Data Abertura']) || new Date().toISOString(), // Fallback de data obrigatorio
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
  });
  
  // 4. Inserção Maciça e Idempotente
  console.log(`🧨 Despejando OS's tipadas...`);
  let successes = 0;
  for (const p of payloads) {
     if (!p.property_id || !p.os_number) {
         console.log(`Skipped OS: property_id=${p.property_id}, os_number=${p.os_number}`);
         continue;
     }
     const { error, data } = await supabase.from('service_orders').upsert(p, { onConflict: 'os_number' }).select();
     if (error) {
        console.error(`❌ Erro OS [${p.os_number}]:`, error.message);
     } else {
        successes++;
     }
  }
  console.log(`🎉 ETL CONCLUÍDO! Inseridas com sucesso: ${successes} de ${payloads.length}`);
}

run();
