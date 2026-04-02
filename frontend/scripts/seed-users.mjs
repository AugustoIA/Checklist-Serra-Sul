/**
 * SEED SCRIPT - Usuários Padrão do Sistema
 * ==========================================
 * Usa a Admin API do Supabase (service_role) para criar usuários
 * sem os problemas de inserção direta na tabela auth.users.
 * 
 * Como usar:
 *   1. Adicione SUPABASE_SERVICE_ROLE_KEY no seu .env.local
 *   2. Execute: node scripts/seed-users.mjs
 */

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { readFileSync } from 'fs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const envPath = join(__dirname, '..', '.env.local');

// Carrega manualmente o .env.local
const envContent = readFileSync(envPath, 'utf8');
const env = {};
envContent.split('\n').forEach(line => {
  const [key, ...rest] = line.split('=');
  if (key && rest.length > 0) {
    env[key.trim()] = rest.join('=').trim().replace(/^"|"$/g, '');
  }
});

const SUPABASE_URL = env['NEXT_PUBLIC_SUPABASE_URL'];
const SERVICE_ROLE_KEY = env['SUPABASE_SERVICE_ROLE_KEY'];

if (!SERVICE_ROLE_KEY) {
  console.error('\x1b[31m❌ ERRO: SUPABASE_SERVICE_ROLE_KEY não encontrada no .env.local\x1b[0m');
  console.log('\n📋 Como obter:');
  console.log('   1. Acesse: https://supabase.com/dashboard/project/ijmulxlvjdsaxxezxxhx/settings/api');
  console.log('   2. Copie a chave "service_role" (secret)');
  console.log('   3. Adicione no .env.local: SUPABASE_SERVICE_ROLE_KEY="sua-chave-aqui"');
  process.exit(1);
}

// Cliente ADMIN - Bypassa RLS completamente
const supabaseAdmin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false }
});

// ==========================================
// USUÁRIOS PADRÃO DO SISTEMA
// ==========================================
const DEFAULT_USERS = [
  {
    email: 'admin@serrasul.com',
    password: 'Admin@2026',
    full_name: 'Administrador Master',
    role: 'ADMIN',
    description: '🔴 Admin - Controle total do sistema'
  },
  {
    email: 'engenheiro@serrasul.com',
    password: 'Eng@2026',
    full_name: 'Engenheiro Padrão',
    role: 'ENGENHEIRO',
    description: '🔵 Engenheiro - Dashboard BI, OS, RDO e Estoque'
  },
  {
    email: 'staff@serrasul.com',
    password: 'Staff@2026',
    full_name: 'Staff Operacional',
    role: 'STAFF',
    description: '🟢 Staff - Acesso operacional e suprimentos'
  },
  {
    email: 'inspetor@serrasul.com',
    password: 'Insp@2026',
    full_name: 'Inspetor de Campo',
    role: 'FISCAL',
    description: '🟡 Inspetor - Checklists e inspeções de campo'
  },
  {
    email: 'comprador@serrasul.com',
    password: 'Comp@2026',
    full_name: 'Comprador Suprimentos',
    role: 'COMPRADOR',
    description: '🟠 Comprador - Requisições, cotações e aprovações'
  }
];

async function seedUsers() {
  console.log('\n\x1b[36m🚀 INICIANDO SEED DE USUÁRIOS - Serra Sul\x1b[0m\n');
  console.log('─'.repeat(55));

  for (const userData of DEFAULT_USERS) {
    process.stdout.write(`Criando ${userData.description}... `);
    
    try {
      // Tenta criar o usuário via Admin API
      const { data: authData, error: createError } = await supabaseAdmin.auth.admin.createUser({
        email: userData.email,
        password: userData.password,
        email_confirm: true, // Confirma o email automaticamente (sem precisar de e-mail)
        user_metadata: {
          full_name: userData.full_name
        }
      });

      if (createError) {
        // Se o erro for que o usuário já existe, tenta só atualizar o perfil
        if (createError.message.includes('already been registered') || createError.message.includes('duplicate')) {
          process.stdout.write('\x1b[33m(já existe, atualizando role)\x1b[0m ');
          
          // Busca o usuario existente
          const { data: listData } = await supabaseAdmin.auth.admin.listUsers();
          const existingUser = listData?.users.find(u => u.email === userData.email);
          
          if (existingUser) {
            await supabaseAdmin
              .from('profiles')
              .upsert({ 
                id: existingUser.id,
                email: userData.email,
                full_name: userData.full_name,
                role: userData.role,
                is_active: true
              }, { onConflict: 'email' });
            
            console.log('\x1b[32m✅ Role atualizado!\x1b[0m');
          }
          continue;
        }
        throw createError;
      }

      // Usuário criado com sucesso - Insere/Atualiza o Perfil
      if (authData?.user) {
        const { error: profileError } = await supabaseAdmin
          .from('profiles')
          .upsert({
            id: authData.user.id,
            email: userData.email,
            full_name: userData.full_name,
            role: userData.role,
            is_active: true
          }, { onConflict: 'email' });

        if (profileError) {
          console.log(`\x1b[33m⚠️  Usuário criado mas perfil com erro: ${profileError.message}\x1b[0m`);
        } else {
          console.log('\x1b[32m✅ Criado!\x1b[0m');
        }
      }
    } catch (err) {
      console.log(`\x1b[31m❌ Erro: ${err.message}\x1b[0m`);
    }
  }

  console.log('\n' + '─'.repeat(55));
  console.log('\x1b[36m📋 CREDENCIAIS DE ACESSO:\x1b[0m\n');
  
  const table = DEFAULT_USERS.map(u => ({
    'Email': u.email,
    'Senha': u.password,
    'Role': u.role
  }));
  
  console.table(table);
  console.log('\n\x1b[32m✅ Seed concluído! Acesse: http://localhost:3000/login\x1b[0m\n');
}

seedUsers();
