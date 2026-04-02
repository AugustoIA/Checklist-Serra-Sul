import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

async function check() {
  const tables = ['properties', 'companies', 'service_orders', 'os_finalizations', 
                  'checklist_templates', 'imoveis', 'ordens_servico'];
  
  for (const table of tables) {
    const { data, error, count } = await supabase.from(table).select('*', { count: 'exact', head: true });
    if (error) {
      console.log(`X ${table}: ${error.message}`);
    } else {
      console.log(`OK ${table}: ${count} registros`);
    }
  }
}

check();
