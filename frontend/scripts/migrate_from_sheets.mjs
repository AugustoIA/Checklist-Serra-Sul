import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import dotenv from 'dotenv';
import path from 'path';

// Carrega as variáveis do Next.js
dotenv.config({ path: path.resolve(process.cwd(), '../.env.local') });

// Em produção usaríamos SUPABASE_SERVICE_ROLE_KEY para quebrar o RLS e migrar massivamente
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

// Puxando da configuração que inspecionei no seu File System legado
const GOOGLE_APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycby4Shf5GGAb-cbTOutOpuwZ078WC_ICyhZwt5Ju0ik-7uGi_CC8E4WdXkk1Z0HQx08B_A/exec';

async function fetchLegacyData() {
  console.log('🔄 Extraindo dados brutos do App Script...');
  // Simula request sem parametro 'callback' para forçar retorno JSON puro caso suportado pelo backend do AppsScript.
  const res = await fetch(`${GOOGLE_APPS_SCRIPT_URL}?lastSync=0`);
  const text = await res.text();
  
  try {
    // Se o backend antigo forçar JSONP, faremos substr/Regex aqui
    const cleanJson = text.replace(/^[^\(]*\(/, '').replace(/\)[^\)]*$/, '');
    return JSON.parse(cleanJson);
  } catch (e) {
    return JSON.parse(text); // Tenta direto
  }
}

async function migrateProperties(enderecos) {
  console.log(`📦 Transformando e Injetando ${enderecos.length} imóveis no Supabase...`);
  
  for (const raw of enderecos) {
    const propertyData = {
      // De/Para (Mapeamento de Planilha > Supabase Schema)
      block_lot: raw.Complemento || raw.Localizacao || 'INDEFINIDO',
      model: mapearModelo(raw.Modelo || raw.modeloDoImovel),
      status: raw.Status || 'Pendente',
      // Backup das colunas sujas numa JSONB livre para nunca perder dados legados!
      metadata: raw
    };

    const { error } = await supabase.from('properties').insert([propertyData]);
    if (error) {
      console.warn(`⚠️ Aviso: Falha ao inserir imóvel ${propertyData.block_lot}:`, error.message);
    }
  }
}

function mapearModelo(rawModel) {
  const models = ['MILÃO', 'VERONA', 'NÁPOLES', 'NÁPOLES_PLUS', 'APARTAMENTOS', 'IMPERIAL'];
  if (!rawModel) return 'VERONA'; // Default
  const formatted = rawModel.toUpperCase().trim();
  return models.includes(formatted) ? formatted : 'VERONA';
}

async function runETL() {
  console.log('🚀 Iniciando Pipeline ETL de Migração Master');
  try {
    const data = await fetchLegacyData();
    if (data.enderecos) {
      await migrateProperties(data.enderecos);
    }
    
    // [TODO] Implementar migrateOrdersAndChecklists()
    
    console.log('✅ Migração finalizada! Aborte com CTRL+C.');
  } catch(e) {
    console.error('❌ Falha Catastrófica no Pipeline ETL:', e);
  }
}

runETL();
