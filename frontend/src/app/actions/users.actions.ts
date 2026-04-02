'use server';

import { createClient } from '@supabase/supabase-js';
import { revalidatePath } from 'next/cache';

// Cliente Admin — bypassa RLS para operações de gestão de usuários
function getAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}

// ── Listar todos os usuários do sistema
export async function listAllUsers() {
  const admin = getAdminClient();
  const { data, error } = await admin.auth.admin.listUsers({ perPage: 200 });
  if (error) return { success: false, error: error.message };

  // Busca perfis para cruzar as roles
  const { data: profiles } = await admin.from('profiles').select('id, role, is_active, full_name');
  const profileMap = Object.fromEntries((profiles || []).map((p: any) => [p.id, p]));

  const users = data.users.map((u) => ({
    id: u.id,
    email: u.email || '',
    full_name: profileMap[u.id]?.full_name || u.user_metadata?.full_name || u.email?.split('@')[0] || '—',
    role: profileMap[u.id]?.role || 'FISCAL',
    is_active: profileMap[u.id]?.is_active ?? true,
    created_at: u.created_at,
    last_sign_in: u.last_sign_in_at,
  }));

  return { success: true, users };
}

// ── Criar novo usuário (Nome + Sobrenome + Senha → email gerado internamente)
export async function createSystemUser(data: {
  first_name: string;
  last_name: string;
  password: string;
  role: string;
}) {
  const admin = getAdminClient();
  const full_name = `${data.first_name.trim()} ${data.last_name.trim()}`;
  // Gera email interno automático: joao.silva@serrasul.interno
  const slug = `${data.first_name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '.')}.${data.last_name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '.')}`;
  const email = `${slug}@serrasul.interno`;

  // Cria no Auth
  const { data: newUser, error: createError } = await admin.auth.admin.createUser({
    email,
    password: data.password,
    email_confirm: true,
    user_metadata: { full_name },
  });

  if (createError) return { success: false, error: createError.message };

  // Insere/atualiza perfil com a role correta
  const { error: profileError } = await admin.from('profiles').upsert({
    id: newUser.user.id,
    email,
    full_name,
    role: data.role,
    is_active: true,
  }, { onConflict: 'id' });

  if (profileError) return { success: false, error: profileError.message };

  revalidatePath('/configuracoes');
  return { success: true, email };
}

// ── Alterar senha de qualquer usuário (pelo Admin) ou do próprio usuário
export async function changeUserPassword(userId: string, newPassword: string) {
  if (newPassword.length < 6) return { success: false, error: 'Senha deve ter pelo menos 6 caracteres.' };
  const admin = getAdminClient();
  const { error } = await admin.auth.admin.updateUserById(userId, { password: newPassword });
  if (error) return { success: false, error: error.message };
  revalidatePath('/configuracoes');
  return { success: true };
}

// ── Alterar role de um usuário
export async function changeUserRole(userId: string, role: string) {
  const admin = getAdminClient();
  const { error } = await admin.from('profiles').update({ role }).eq('id', userId);
  if (error) return { success: false, error: error.message };
  revalidatePath('/configuracoes');
  return { success: true };
}

// ── Revogar / Reativar acesso
export async function toggleUserAccess(userId: string, isActive: boolean) {
  const admin = getAdminClient();

  // 1. Atualiza o flag no perfil
  await admin.from('profiles').update({ is_active: isActive }).eq('id', userId);

  // 2. Se revogar, invalida todas as sessões ativas
  if (!isActive) {
    await admin.auth.admin.signOut(userId, 'global');
  }

  revalidatePath('/configuracoes');
  return { success: true };
}

// ── Deletar usuário permanentemente
export async function deleteUser(userId: string) {
  const admin = getAdminClient();
  await admin.from('profiles').delete().eq('id', userId);
  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error) return { success: false, error: error.message };
  revalidatePath('/configuracoes');
  return { success: true };
}
