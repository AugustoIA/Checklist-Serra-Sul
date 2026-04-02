import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

async function inspectChecklists() {
  const { data: checklists } = await supabase.from('checklists').select('*').limit(3);
  if (checklists && checklists.length > 0) {
    console.log('--- COLUMNS IN checklists ---');
    console.log(Object.keys(checklists[0]));
    console.log('--- DATA SAMPLE ---');
    checklists.forEach(cl => console.log(`ID: ${cl.id} | Num: ${cl.num_checklist} | Complemento: ${cl.complemento}`));
  }
}

inspectChecklists();
