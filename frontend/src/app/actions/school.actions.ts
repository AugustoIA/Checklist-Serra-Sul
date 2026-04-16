'use server';

import { createSupabaseServerClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { ISchoolInspection, ISchoolInspectionItem } from '@/types/database.types';

/**
 * BUSCAR TODAS AS INSPEÇÕES ESCOLARES
 */
export async function fetchSchoolInspections() {
  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase
    .from('school_inspections')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching school inspections:', error);
    return { success: false, error: error.message };
  }

  return { success: true, data: data as ISchoolInspection[] };
}

/**
 * BUSCAR DETALHES DE UMA INSPEÇÃO (HEADER + ITENS)
 */
export async function fetchSchoolInspectionById(id: string) {
  const supabase = createSupabaseServerClient();
  
  const { data: header, error: headerError } = await supabase
    .from('school_inspections')
    .select('*')
    .eq('id', id)
    .single();

  if (headerError) return { success: false, error: headerError.message };

  const { data: items, error: itemsError } = await supabase
    .from('school_inspection_items')
    .select('*')
    .eq('inspeccao_id', id)
    .order('created_at', { ascending: true });

  if (itemsError) return { success: false, error: itemsError.message };

  return { 
    success: true, 
    data: { 
      ...(header as ISchoolInspection), 
      items: items as ISchoolInspectionItem[] 
    } 
  };
}

/**
 * CRIAR NOVA INSPEÇÃO ATÔMICA (HEADER + MULTI-ITENS)
 */
export async function createSchoolInspection(header: Partial<ISchoolInspection>, items: Partial<ISchoolInspectionItem>[]) {
  const supabase = createSupabaseServerClient();
  
  // 1. Inserir Cabeçalho
  const { data: newHeader, error: headerError } = await supabase
    .from('school_inspections')
    .insert([header])
    .select()
    .single();

  if (headerError) {
    console.error('Error creating school inspection header:', headerError);
    return { success: false, error: headerError.message };
  }

  // 2. Inserir Itens vinculados
  const itemsWithHeaderId = items.map(item => ({
    ...item,
    inspeccao_id: newHeader.id
  }));

  const { error: itemsError } = await supabase
    .from('school_inspection_items')
    .insert(itemsWithHeaderId);

  if (itemsError) {
    console.error('Error creating school inspection items:', itemsError);
    // Cleanup manual (rollback fake)
    await supabase.from('school_inspections').delete().eq('id', newHeader.id);
    return { success: false, error: itemsError.message };
  }

  revalidatePath('/escolas');
  return { success: true, data: newHeader };
}

/**
 * RESOLVER UM ITEM ESPECÍFICO (FOTOS DEPOIS + DESCRIÇÃO)
 */
export async function resolveInspectionItem(itemId: string, resolutionData: Partial<ISchoolInspectionItem>) {
  const supabase = createSupabaseServerClient();
  
  const { data: updatedItem, error } = await supabase
    .from('school_inspection_items')
    .update({
      ...resolutionData,
      concluido: true,
      data_solucao: new Date().toISOString().split('T')[0]
    })
    .eq('id', itemId)
    .select()
    .single();

  if (error) return { success: false, error: error.message };

  // Lógica: Se todos os itens da inspeção pai agora são 'concluido', marcar o pai como 'resolvido'
  const { data: allItems } = await supabase
    .from('school_inspection_items')
    .select('concluido')
    .eq('inspeccao_id', updatedItem.inspeccao_id);

  const allResolved = allItems?.every(item => item.concluido === true);
  
  if (allResolved) {
    await supabase
      .from('school_inspections')
      .update({ status: 'resolvido' })
      .eq('id', updatedItem.inspeccao_id);
  }

  revalidatePath('/escolas');
  return { success: true, data: updatedItem };
}

/**
 * GERAR PRÓXIMO NÚMERO DE INSPEÇÃO (ESC-YYYY-XXX)
 */
export async function generateNextSchoolInspectionNumber() {
  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase
    .from('school_inspections')
    .select('num_inspeccao')
    .order('num_inspeccao', { ascending: false })
    .limit(1);

  const currentYear = new Date().getFullYear();

  if (error || !data || data.length === 0) {
    return `ESC-${currentYear}-001`;
  }

  const lastNum = data[0].num_inspeccao;
  const match = lastNum.match(/ESC-(\d+)-(\d{3})/);
  
  if (match) {
    const year = parseInt(match[1]);
    const seq = parseInt(match[2]);
    if (year === currentYear) {
      return `ESC-${year}-${(seq + 1).toString().padStart(3, '0')}`;
    }
  }

  return `ESC-${currentYear}-001`;
}

/**
 * ATUALIZAR O ID SAP MANUALMENTE
 */
export async function updateSchoolSapId(id: string, sapId: string) {
  const supabase = createSupabaseServerClient();
  const { error } = await supabase
    .from('school_inspections')
    .update({ sap_id: sapId })
    .eq('id', id);

  if (error) return { success: false, error: error.message };
  
  revalidatePath('/escolas');
  return { success: true };
}

/**
 * ATUALIZAR STATUS DE UMA INSPEÇÃO ESCOLAR
 * Usado para o fluxo de Aceite: resolvido → concluido
 */
export async function updateSchoolInspectionStatus(
  id: string,
  status: 'pendente' | 'resolvido' | 'concluido'
) {
  const supabase = createSupabaseServerClient();

  const { error } = await supabase
    .from('school_inspections')
    .update({ status })
    .eq('id', id);

  if (error) {
    console.error('Erro ao atualizar status da inspeção:', error);
    return { success: false, error: error.message };
  }

  revalidatePath('/escolas');
  return { success: true };
}
