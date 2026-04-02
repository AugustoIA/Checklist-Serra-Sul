const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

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

async function checkModels() {
  const { data, error } = await supabase
    .from('imoveis')
    .select('"Modelo de Imóvel"');

  if (error) {
    console.error(error);
    return;
  }
  
  const models = [...new Set(data.map(i => i['Modelo de Imóvel']))];
  console.log('Unique Models:', models);
}

checkModels();
