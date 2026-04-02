const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Read .env.local manually
const envPath = path.resolve(__dirname, '../../.env.local');
const envContent = fs.readFileSync(envPath, 'utf8');
const env = {};
envContent.split('\n').forEach(line => {
  const [key, value] = line.split('=');
  if (key && value) env[key.trim()] = value.trim().replace(/^"|"$/g, '');
});

const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkData() {
  const osNumbers = ['202603001', '202603002', '202603003'];
  
  const { data: osData, error: osError } = await supabase
    .from('ordens_servico')
    .select('id, num_os, status, complemento, rateio_imoveis')
    .in('num_os', ['202603001', '202603002', '202603003']);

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
