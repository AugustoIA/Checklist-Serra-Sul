'use server';

import { createSupabaseServerClient } from '@/lib/supabase/server';
import { UserRole } from '@/hooks/useAuth';

export async function getProfiles() {
  const supabase = createSupabaseServerClient();
  
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Erro ao buscar perfis:', error);
    return [];
  }

  return data;
}

export async function updateProfileRole(id: string, role: UserRole) {
  const supabase = createSupabaseServerClient();
  
  const { error } = await supabase
    .from('profiles')
    .update({ role })
    .eq('id', id);

  if (error) {
    console.error('Erro ao atualizar cargo:', error);
    return { success: false, error: error.message };
  }

  return { success: true };
}

export async function toggleProfileStatus(id: string, isActive: boolean) {
  const supabase = createSupabaseServerClient();
  
  const { error } = await supabase
    .from('profiles')
    .update({ is_active: isActive })
    .eq('id', id);

  if (error) {
    console.error('Erro ao alternar status:', error);
    return { success: false, error: error.message };
  }

  return { success: true };
}

export async function createProfile(data: { email: string, full_name: string, role: UserRole }) {
  const supabase = createSupabaseServerClient();
  
  const { error } = await supabase
    .from('profiles')
    .insert([data]);

  if (error) {
    console.error('Erro ao criar perfil:', error);
    return { success: false, error: error.message };
  }

  return { success: true };
}

export async function updateProfilePermissions(id: string, tabs: string[]) {
  const supabase = createSupabaseServerClient();
  
  const { error } = await supabase
    .from('profiles')
    .update({ allowed_tabs: tabs })
    .eq('id', id);

  if (error) {
    console.error('Erro ao atualizar permissões:', error);
    return { success: false, error: error.message };
  }

  return { success: true };
}
