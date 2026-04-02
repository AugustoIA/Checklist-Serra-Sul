import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

async function inspectOS() {
  const { data: oss } = await supabase.from('ordens_servico').select('*');
  console.log('--- OS DATA INSPECTION ---');
  oss?.forEach(os => {
    console.log(`OS: ${os.numero_os} | Complemento: ${JSON.stringify(os.complemento)}`);
    console.log(`Itens: ${JSON.stringify(os.itens_servico)?.substring(0, 100)}...`);
    
    // Extracting checklistNums from items
    let items = os.itens_servico;
    if (typeof items === 'string') {
      try { items = JSON.parse(items); } catch { items = []; }
    }
    if (Array.isArray(items)) {
      const nums = items.map(i => i.checklistNum).filter(Boolean);
      console.log(`  Linked Checklist Nums: ${JSON.stringify(nums)}`);
    } else {
      console.log('  No items array found.');
    }
    console.log('-------------------------');
  });
}

inspectOS();
