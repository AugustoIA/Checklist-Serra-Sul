'use server';

import { createSupabaseServerClient } from '@/lib/supabase/server';
import { FinalizacaoInput } from '@/schemas/finalizacaoSchema';

export async function fetchFinalizacoes() {
  try {
    const supabase = createSupabaseServerClient();
    const { data, error } = await supabase
      .from('finalizacoes')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return { success: true, data };
  } catch (error: any) {
    console.error('Error fetching finalizacoes:', error);
    return { success: false, error: error.message };
  }
}

export async function createFinalizacao(data: FinalizacaoInput) {
  try {
    const supabase = createSupabaseServerClient();
    
    // 1. Create finalizacao record
    const { data: result, error } = await supabase
      .from('finalizacoes')
      .insert([data])
      .select()
      .single();

    if (error) throw error;

    // 2. Automação: Atualizar status da OS para 'finalizada'
    if (data.os_id) {
      await supabase
        .from('ordens_servico')
        .update({ status: 'finalizada', data_conclusao: data.data_termino })
        .eq('id', data.os_id);
    }

    // 3. Automação CRM: Atualizar status do imóvel para 'REFORMA FINALIZADA'
    if (data.localidade) {
      await supabase
        .from('imoveis')
        .update({ 'Status': 'REFORMA FINALIZADA' })
        .eq('Complemento', data.localidade);
    }

    return { success: true, data: result };
  } catch (error: any) {
    console.error('Error creating finalizacao:', error);
    return { success: false, error: error.message };
  }
}

export async function fetchActiveOS() {
  try {
    const supabase = createSupabaseServerClient();
    const { data, error } = await supabase
      .from('ordens_servico')
      .select('*')
      .neq('status', 'finalizada')
      .order('numero_os', { ascending: false });

    if (error) throw error;
    return { success: true, data };
  } catch (error: any) {
    console.error('Error fetching active OS:', error);
    return { success: false, error: error.message };
  }
}
