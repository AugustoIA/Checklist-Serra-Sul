import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

async function diagnose() {
  console.log('--- FINAL DIAGNOSTIC: ordens_servico vs Checklists ---');
  
  const { data: checklists } = await supabase.from('checklists').select('id, num_checklist, complemento');
  const { data: oss } = await supabase.from('ordens_servico').select('id, num_os, checklist_vinculado, complemento, itens_servico, escopo, rateio_imoveis');

  console.log(`Total Checklists: ${checklists?.length}`);
  console.log(`Total OSs: ${oss?.length}`);

  const linkedNumbers = new Set();
  const linkedIds = new Set();
  const linkedAddresses = new Set();

  oss?.forEach(os => {
    // 1. From checklist_vinculado
    if (os.checklist_vinculado) {
      os.checklist_vinculado.split(',').map(s => s.trim()).forEach(id => {
          linkedIds.add(id);
          linkedNumbers.add(id);
      });
    }

    // 2. From items
    let items = os.itens_servico;
    if (typeof items === 'string') {
      try { items = JSON.parse(items); } catch { items = []; }
    }
    if (Array.isArray(items)) {
      items.forEach(item => {
        if (item.checklistNum) linkedNumbers.add(item.checklistNum);
      });
    }

    // 3. From addresses in complemento, rateio and escopo
    if (os.complemento) {
        if (Array.isArray(os.complemento)) os.complemento.forEach(c => linkedAddresses.add(c));
        else linkedAddresses.add(os.complemento);
    }
    if (os.escopo) linkedAddresses.add(os.escopo);
    if (Array.isArray(os.rateio_imoveis)) {
        os.rateio_imoveis.forEach(r => { if (r.complemento) linkedAddresses.add(r.complemento); });
    }
  });

  console.log('\n--- Linkage Analysis ---');
  console.log('Unique Addresses Pool Size:', linkedAddresses.size);

  console.log('\n--- Checklist Status Breakdown ---');
  let pendingCount = 0;
  checklists?.forEach(cl => {
    const clId = cl.id?.toString();
    const clNum = cl.num_checklist;
    const clAddr = cl.complemento;

    const isLinkedByNum = linkedNumbers.has(clNum);
    const isLinkedById = linkedIds.has(clId) || linkedIds.has(`CK-${clId}`);
    
    // Address checking: check direct match OR if the address is a substring of any linked address pool (like escopo)
    const isLinkedByAddress = Array.from(linkedAddresses).some(la => 
      la === clAddr || (clAddr && la.includes(`[${clAddr}]`)) || (clAddr && la.includes(clAddr) && la.length > 50)
    );
    
    const isLinked = isLinkedByNum || isLinkedById || isLinkedByAddress;

    if (!isLinked) {
      pendingCount++;
      console.log(`[PENDENTE] CL: ${clNum} | Address: ${clAddr}`);
    } else {
      console.log(`[VINCULADO] CL: ${clNum} | Address: ${clAddr} (${isLinkedByNum?'NUM':''} ${isLinkedById?'ID':''} ${isLinkedByAddress?'ADDR':''})`);
    }
  });
  
  console.log(`\nFinal Pending Count: ${pendingCount}`);
}

diagnose().catch(console.error);
