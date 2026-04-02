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

async function organizeData() {
  const updates = [
    {
      id: 1,
      rateio: [
        { complemento: 'QD55B L14', descricao: 'Pintura estr. metálica, Energia, Descarte resíduos' },
        { complemento: 'QD40B L16', descricao: 'Reforma completa (Pintura, Elétrica, Hidráulica, Telhado)' },
        { complemento: 'QD43B L06', descricao: 'Pintura estr. metálica, Sifão, Tanque, Reparo piso' },
        { complemento: 'QD45B L03', descricao: 'Pintura, Telhado, Selante PU, Poda e Roço' }
      ]
    },
    {
      id: 2,
      rateio: [
        { complemento: 'QD53B L40', descricao: 'Manutenção telhado, impermeabilização, Caixa D\'agua' },
        { complemento: 'Imperial - Nr. 46', descricao: 'Manutenção telhado, Caixa D\'agua, Telhas fibrocimento' },
        { complemento: 'QD43B L13/14', descricao: 'Limpeza telhado, Selante PU, impermeabilizante' }
      ]
    },
    {
      id: 3,
      rateio: [
        { complemento: 'Imperial - Nr. 07', descricao: 'Revisão Geral' }
      ]
    }
  ];

  for (const update of updates) {
    console.log(`Updating OS ID ${update.id}...`);
    const { error } = await supabase
      .from('ordens_servico')
      .update({ rateio_imoveis: update.rateio })
      .eq('id', update.id);
    
    if (error) console.error(`Error updating ID ${update.id}:`, error);
    else console.log(`OS ID ${update.id} updated successfully.`);
  }
}

organizeData();
