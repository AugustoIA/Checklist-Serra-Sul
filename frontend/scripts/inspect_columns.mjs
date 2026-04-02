import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

async function inspectColumns() {
  const { data: oss } = await supabase.from('ordens_servico').select('*').limit(1);
  if (oss && oss.length > 0) {
    console.log('--- COLUMNS IN ordens_servico ---');
    console.log(Object.keys(oss[0]));
    console.log('--- FIRST ROW DATA ---');
    console.log(oss[0]);
  } else {
    console.log('No data found in ordens_servico');
  }
}

inspectColumns();
