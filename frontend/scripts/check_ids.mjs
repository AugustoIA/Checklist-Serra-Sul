import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

async function checkIds() {
  const ids = ['CK-1770917775931', 'CK-1770921376409', 'CK-1772036790249', 'CK-1773321077172'];
  const { data: found } = await supabase.from('checklists').select('id, num_checklist').in('id', ids);
  console.log('Checklists found by literal IDs (CK-...):', found);
  
  // Try checking without the CK- prefix
  const rawIds = ids.map(id => id.replace('CK-', ''));
  const { data: foundRaw } = await supabase.from('checklists').select('id, num_checklist').in('id', rawIds);
  console.log('Checklists found by raw numeric IDs:', foundRaw);

  // Try checking num_checklist
  const { data: foundNum } = await supabase.from('checklists').select('id, num_checklist').in('num_checklist', ids);
  console.log('Checklists found by matching num_checklist:', foundNum);
}

checkIds();
