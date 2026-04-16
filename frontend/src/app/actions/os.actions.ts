'use server';

import { createSupabaseServerClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { notifyAllAdmins } from './notifications.actions';
import { createOSSchema } from '@/schemas/os.schema';
import { parseServiceItems, calculatePhysicalProgress } from '@/lib/utils/parse-items';
import { buildLinkContext, isChecklistLinked } from '@/lib/utils/checklist-linking';

export async function fetchOrders(isSandbox: boolean = false) {
  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase
    .from('ordens_servico')
    .select('*')
    .eq('is_sandbox', isSandbox)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching orders:', error);
    return { success: false, error: error.message };
  }

  // Mapear num_os para numero_os para manter compatibilidade com o frontend
  const mappedData = (data || []).map(os => ({
    ...os,
    numero_os: os.num_os
  }));

  return { success: true, data: mappedData };
}

export async function fetchOrderById(id: string | number) {
  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase
    .from('ordens_servico')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    console.error('Error fetching order by ID:', error);
    return { success: false, error: error.message };
  }

  // Mapear num_os para numero_os
  const mappedData = data ? { ...data, numero_os: data.num_os } : null;

  return { success: true, data: mappedData };
}

export async function createOrder(input: any) {
  // Validação Zod antes de qualquer operação no banco
  const parsed = createOSSchema.safeParse(input);
  if (!parsed.success) {
    const firstError = parsed.error.errors[0];
    return { success: false, error: `Validação: ${firstError.path.join('.')} — ${firstError.message}` };
  }

  const supabase = createSupabaseServerClient();
  const { numero_os, ...rest } = parsed.data;
  const dbData = { ...rest, num_os: numero_os };
  
  const { data, error } = await supabase
    .from('ordens_servico')
    .insert([dbData])
    .select()
    .single();

  if (error) {
    console.error('Error creating OS:', error);
    return { success: false, error: error.message };
  }

  revalidatePath('/os');
  revalidatePath('/dashboard');

  // Notificar criação (Fase 6)
  await notifyAllAdmins(
    'Nova O.S. Gerada 📝',
    `Uma nova Ordem de Serviço (${data?.num_os || 'S/N'}) foi registrada no sistema.`,
    'info',
    `/os`
  );

  return { success: true, data };
}

export async function updateOrder(id: string | number, input: any) {
  const supabase = createSupabaseServerClient();
  
  // A. Se itens_servico for atualizado, recalcular o progresso_fisico automaticamente
  const items = parseServiceItems(input.itens_servico);
  if (items.length > 0) {
    input.progresso_fisico = calculatePhysicalProgress(items);
  }

  const { numero_os, ...rest } = input;
  const dbData = numero_os ? { ...rest, num_os: numero_os } : rest;

  const { data, error } = await supabase
    .from('ordens_servico')
    .update(dbData)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    console.error('Error updating OS:', error);
    return { success: false, error: error.message };
  }

  revalidatePath('/os');
  revalidatePath(`/os/${id}`);

  // Notificar Progresso (Fase 6)
  if (input.progresso_fisico !== undefined) {
    const isComplete = input.progresso_fisico === 100;
    await notifyAllAdmins(
      isComplete ? 'Obra Concluída! 🎉' : 'Avanço de Obra 🏗️',
      `O.S. #${data?.num_os || id} atingiu ${input.progresso_fisico}% de conclusão física.`,
      isComplete ? 'success' : 'info',
      `/os/${id}`
    );
  }

  return { success: true, data };
}

export async function generateNextOSNumber() {
  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase
    .from('ordens_servico')
    .select('num_os')
    .order('num_os', { ascending: false })
    .limit(1);

  if (error) return `OS${new Date().getFullYear()}001`;

  if (data && data.length > 0) {
    const lastNum = data[0].num_os;
    const match = lastNum.match(/OS(\d+)(\d{3})/);
    if (match) {
      const year = parseInt(match[1]);
      const currentYear = new Date().getFullYear();
      if (year === currentYear) {
        const nextSeq = parseInt(match[2]) + 1;
        return `OS${year}${nextSeq.toString().padStart(3, '0')}`;
      }
    }
  }

  return `OS${new Date().getFullYear()}001`;
}

export async function fetchChecklistsByLocal(localizacao: string) {
  const supabase = createSupabaseServerClient();
  
  const { data, error } = await supabase
    .from('checklists')
    .select('num_checklist, complemento, modelo, itens_json, observacoes, id')
    .eq('complemento', localizacao)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching checklists for OS:', error);
    return [];
  }

  return data;
}

// Nova função: busca TODOS os checklists de TODAS as OS em andamento
export async function fetchAllActiveOSWithChecklists() {
  const supabase = createSupabaseServerClient();

  // 1. Buscar todas as OS em andamento
  const { data: osData, error: osError } = await supabase
    .from('ordens_servico')
    .select('id, numero_os:num_os, status, complemento, checklist_vinculado, empresa, prazo_estimado, valor')
    .neq('status', 'finalizada')
    .eq('is_sandbox', false)
    .order('created_at', { ascending: false });

  if (osError || !osData) return [];

  // 2. Para cada OS, buscar checklists vinculados (por complemento)
  const result = await Promise.all(osData.map(async (os) => {
    const locations = Array.isArray(os.complemento) ? os.complemento : [os.complemento].filter(Boolean);
    
    let checklists: any[] = [];
    if (locations.length > 0) {
      const { data: cls } = await supabase
        .from('checklists')
        .select('id, num_checklist, complemento, modelo, created_at, itens_json')
        .in('complemento', locations)
        .order('created_at', { ascending: false });
      checklists = cls || [];
    }

    // Também incluir checklists vinculados manualmente por ID
    if (os.checklist_vinculado) {
      const ids = os.checklist_vinculado.split(',').map((s: string) => s.trim()).filter(Boolean);
      if (ids.length > 0) {
        const { data: manualCls } = await supabase
          .from('checklists')
          .select('id, num_checklist, complemento, modelo, created_at, itens_json')
          .in('id', ids);
        // Merge sem duplicados
        const existingIds = new Set(checklists.map((c: any) => c.id));
        (manualCls || []).forEach((c: any) => { if (!existingIds.has(c.id)) checklists.push(c); });
      }
    }

    return { ...os, checklists };
  }));

  return result;
}


export async function fetchPendingChecklists() {
  const supabase = createSupabaseServerClient();
  
  // 1. Buscar dados de vinculação das OSs ativas
  const { data: osData } = await supabase
    .from('ordens_servico')
    .select('itens_servico, checklist_vinculado, complemento, escopo, rateio_imoveis')
    .eq('is_sandbox', false)
    .neq('status', 'finalizada');

  // 2. Construir contexto de vinculação usando helper centralizado
  const linkCtx = buildLinkContext(osData || []);

  // 3. Buscar todos os checklists reais
  const { data: checklists, error } = await supabase
    .from('checklists')
    .select('id, num_checklist, complemento, created_at, fiscal')
    .eq('is_sandbox', false)
    .order('created_at', { ascending: false });

  if (error) return [];

  // 4. Retornar apenas os NÃO vinculados (pendentes)
  return (checklists || []).filter(cl => !isChecklistLinked(cl, linkCtx));
}
export async function fetchChecklistsByIds(ids: string[]) {
  const supabase = createSupabaseServerClient();
  
  const { data, error } = await supabase
    .from('checklists')
    .select('num_checklist, complemento, modelo, itens_json, observacoes, id, created_at')
    .in('id', ids);

  if (error) {
    console.error('Error fetching checklists by IDs:', error);
    return [];
  }

  return data;
}

export async function fetchOrderHistory(osId: string) {
  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase
    .from('os_historico')
    .select('*')
    .eq('os_id', osId)
    .order('data_alteracao', { ascending: false });

  if (error) {
    console.error('Error fetching OS history:', error);
    return [];
  }

  return data;
}

export async function logOrderChange(input: {
  os_id: string;
  usuario_nome: string;
  campo_alterado: string;
  valor_antigo: string;
  valor_novo: string;
  motivo: string;
}) {
  const supabase = createSupabaseServerClient();
  const { error } = await supabase
    .from('os_historico')
    .insert([input]);

  if (error) {
    console.error('Error logging OS change:', error);
    return { success: false, error: error.message };
  }

  return { success: true };
}

export async function importOSBatch(dataBatch: any[]) {
  const supabase = createSupabaseServerClient();
  
  const { data, error } = await supabase
    .from('ordens_servico')
    .insert(dataBatch.map(({ numero_os, ...rest }) => ({ ...rest, num_os: numero_os })))
    .select('id');

  if (error) {
    console.error('[Action] Error bulk inserting OS:', error.message);
    return { success: false, error: error.message };
  }

  revalidatePath('/os');
  revalidatePath('/dashboard');
  return { success: true, count: data?.length || 0 };
}
