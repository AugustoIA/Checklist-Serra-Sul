import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import csv from 'csv-parser';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);
const osCsvPath = 'C:\\Users\\Augusto\\Documents\\APPS Augusto\\Tabelas\\os.csv';
const checklistsCsvPath = 'C:\\Users\\Augusto\\Documents\\APPS Augusto\\Tabelas\\checklists.csv';

async function run() {
  console.log('🚀 Iniciando leitura térmica dos arquivos CSV para Checklists...');
  
  // 1. Ler OS.csv para criar mapeamento ChecklistID -> os_number
  const osRows = [];
  await new Promise((resolve) => {
    fs.createReadStream(osCsvPath).pipe(csv()).on('data', (d) => osRows.push(d)).on('end', resolve);
  });
  
  let ckColumn = Object.keys(osRows[0]).find(k => osRows.some(r => r[k] && r[k].includes('CK-')));
  if(!ckColumn) ckColumn = 'Checklists'; 
  
  const ckToOsNumber = {};
  osRows.forEach(r => {
     const osNum = r['Nº OS'] || r['\uFEFFNº OS'] || Object.values(r)[0];
     const cks = r[ckColumn];
     if (cks && osNum) {
         cks.split(',').forEach(ck => {
             ckToOsNumber[ck.trim()] = osNum;
         });
     }
  });

  // 2. Buscar os IDs reais das OS que já existem no Supabase
  const { data: dbOrders } = await supabase.from('service_orders').select('id, os_number');
  const osNumberToDbId = {};
  if (dbOrders) {
      dbOrders.forEach(o => osNumberToDbId[o.os_number] = o.id);
  }

  // 3. Criar Template "Checklist Legado"
  let { data: template } = await supabase.from('checklist_templates').select('id').eq('name', 'Checklist Legado').single();
  if (!template) {
      const { data: inserted } = await supabase.from('checklist_templates').insert({ name: 'Checklist Legado', is_active: true }).select('id').single();
      template = inserted;
  }
  const templateId = template.id;

  // 4. Criar Sessão "Inspeção Geral"
  let { data: section } = await supabase.from('checklist_sections').select('id').eq('template_id', templateId).eq('title', 'Inspeção Geral').single();
  if (!section) {
      const { data: inserted } = await supabase.from('checklist_sections').insert({ template_id: templateId, title: 'Inspeção Geral', sort_order: 1 }).select('id').single();
      section = inserted;
  }
  const sectionId = section.id;

  // 5. Garantir que os 112 itens genéricos existem
  const { data: existingItems } = await supabase.from('checklist_items').select('id, text').eq('section_id', sectionId);
  const itemsMap = {}; 
  if (existingItems) existingItems.forEach(i => itemsMap[i.text] = i.id);

  const newItemsToInsert = [];
  for (let i = 1; i <= 112; i++) {
      const text = `Item Verificado ${i}`;
      if (!itemsMap[text]) {
          newItemsToInsert.push({ section_id: sectionId, text, sort_order: i });
      }
  }
  if (newItemsToInsert.length > 0) {
      const { data: newlyInsertedItems } = await supabase.from('checklist_items').insert(newItemsToInsert).select('id, text');
      if (newlyInsertedItems) newlyInsertedItems.forEach(i => itemsMap[i.text] = i.id);
  }

  // 6. Ler Checklists.csv e processar
  const ckRows = [];
  await new Promise((resolve) => {
    fs.createReadStream(checklistsCsvPath).pipe(csv()).on('data', (d) => ckRows.push(d)).on('end', resolve);
  });

  console.log(`✅ Transformando e subindo ${ckRows.length} checklists legados 8MB... Isto pode levar alguns segundos devido ao JSON e Fotos base64 embutidas.`);
  
  let successCount = 0;
  for (const row of ckRows) {
      const ckId = row['ID'] || row['\uFEFFID'] || Object.values(row)[0];
      const osNum = ckToOsNumber[ckId];
      if (!osNum) continue; 
      const osDbId = osNumberToDbId[osNum];
      if (!osDbId) continue; 

      const { data: osCk } = await supabase.from('os_checklists')
          .insert({ os_id: osDbId, template_id: templateId, completed_at: row['Data Registro'] || null })
          .select('id').single();
      
      if (!osCk) continue;
      
      let jsonItems = {};
      try {
          if (row['Itens_JSON']) jsonItems = JSON.parse(row['Itens_JSON']) || {};
      } catch(e) {}

      const answersToInsert = [];
      for (let i = 1; i <= 112; i++) {
          const itemText = `Item Verificado ${i}`;
          const itemId = itemsMap[itemText];
          if (!itemId) continue;
          
          const ans = jsonItems[String(i)];
          if (ans) {
              let qty = parseFloat(ans.qty);
              if (ans.checked || !isNaN(qty)) {
                  answersToInsert.push({
                      os_checklist_id: osCk.id,
                      item_id: itemId,
                      is_checked: ans.checked === true,
                      quantity: isNaN(qty) ? null : qty,
                      notes: ""
                  });
              }
          }
      }
      
      if (answersToInsert.length > 0) {
          await supabase.from('os_checklist_answers').insert(answersToInsert);
      }
      successCount++;
  }
  
  console.log(`🚀 Finalizado Magistralmente! ${successCount} Checklists migrados das Trevas CSV para o Banco Relacional!`);
}
run();
