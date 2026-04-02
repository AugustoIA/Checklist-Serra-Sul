import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

async function listTables() {
  const { data, error } = await supabase.rpc('get_tables'); // If a RPC exists
  if (error) {
     // Fallback: try to select from a non-existent table to get an error with hints or just try common names
     console.log('Trying to list tables via SQL query...');
  }
  
  // Actually, we can't run arbitrary SQL easily via Supabase JS without RPC.
  // But we can try to "guess" or check existing code again.
  
  const tables = ['ordens_servico', 'service_orders', 'checklists', 'properties', 'companies'];
  for (const t of tables) {
    const { count, error } = await supabase.from(t).select('*', { count: 'exact', head: true });
    if (error) {
       console.log(`Table [${t}]: NOT FOUND or Error: ${error.message}`);
    } else {
       console.log(`Table [${t}]: FOUND, Row count: ${count}`);
    }
  }
}

listTables();
