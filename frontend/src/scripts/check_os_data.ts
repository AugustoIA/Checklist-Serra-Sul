import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env.local') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkData() {
  const osNumbers = ['202603001', '202603002', '202603003'];
  
  const { data: osData, error: osError } = await supabase
    .from('ordens_servico')
    .select('id, numero, status, complemento')
    .in('numero', osNumbers);

  if (osError) console.error('OS Error:', osError);
  console.log('OS Data:', JSON.stringify(osData, null, 2));

  const { data: rateioData, error: rError } = await supabase
    .from('rateio_imoveis')
    .select('*')
    .in('numero_os', osNumbers);

  if (rError) console.error('Rateio Error:', rError);
  console.log('Rateio Data:', JSON.stringify(rateioData, null, 2));
}

checkData();
