'use server';

import { createSupabaseServerClient } from '@/lib/supabase/server';
import { diarioFiscalSchema, DiarioFiscal } from '@/schemas/diario-fiscal.schema';
import { revalidatePath } from 'next/cache';

/**
 * Busca o diário de bordo de um fiscal para uma data específica (padrão hoje).
 */
export async function getDiarioDoDia(fiscalId: string, dataStr?: string) {
  const supabase = createSupabaseServerClient();
  const date = dataStr || new Date().toISOString().split('T')[0];

  const { data, error } = await supabase
    .from('diario_bordo_fiscal')
    .select('*')
    .eq('fiscal_id', fiscalId)
    .eq('data', date)
    .single();

  if (error && error.code !== 'PGRST116') {
    return { success: false, error: error.message };
  }

  return { success: true, data };
}

/**
 * Salva ou atualiza um registro do diário de bordo.
 */
export async function upsertDiario(input: Partial<DiarioFiscal>) {
  const supabase = createSupabaseServerClient();
  
  // Garantir que temos o ID do fiscal logado
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { success: false, error: 'Usuário não autenticado' };

  const fiscal_id = user.id;
  const data_hoje = new Date().toISOString().split('T')[0];

  const payload = {
    ...input,
    fiscal_id,
    data: input.data || data_hoje,
  };

  const { data, error } = await supabase
    .from('diario_bordo_fiscal')
    .upsert(payload, { onConflict: 'fiscal_id, data' })
    .select()
    .single();

  if (error) return { success: false, error: error.message };

  revalidatePath('/diario-fiscal');
  return { success: true, data };
}

/**
 * Registra o início do expediente.
 */
export async function registrarInicio() {
  const hora = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  return await upsertDiario({ hora_inicio: hora });
}

/**
 * Registra o fim do expediente.
 */
export async function registrarFim() {
  const hora = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  return await upsertDiario({ hora_fim: hora });
}

/**
 * Atualiza o status de uma atividade específica.
 */
export async function toggleAtividade(atividade: string, status: boolean, currentStatus: any) {
  const newStatus = { ...currentStatus, [atividade]: status };
  return await upsertDiario({ status_atividades: newStatus });
}
