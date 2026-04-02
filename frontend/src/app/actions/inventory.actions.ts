'use server';

import { createSupabaseServerClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

/**
 * Busca o catálogo completo de insumos com seus respectivos saldos
 */
export async function fetchInventory(isSandbox: boolean = false) {
  const supabase = createSupabaseServerClient();
  
  const { data, error } = await supabase
    .from('insumos')
    .select(`
      *,
      estoque ( quantidade, ultima_atualizacao )
    `)
    .eq('is_sandbox', isSandbox)
    .order('nome', { ascending: true });

  if (error) {
    console.error('Erro ao buscar inventário:', error);
    return { success: false, error: error.message };
  }

  return { success: true, data };
}

/**
 * Registra uma movimentação de estoque (Entrada, Saída ou Ajuste)
 */
export async function recordStockMovement(input: {
  insumo_id: string;
  tipo: 'ENTRADA' | 'SAIDA' | 'AJUSTE';
  quantidade: number;
  os_id?: number;
  rdo_id?: string;
  motivo?: string;
  valor_historico?: number;
  responsavel?: string;
  is_sandbox?: boolean;
}) {
  const supabase = createSupabaseServerClient();

  // 1. Inserir Log de Movimentação
  const { error: logError } = await supabase
    .from('movimentacao_estoque')
    .insert([input]);

  if (logError) {
    console.error('Erro ao logar movimentação:', logError);
    return { success: false, error: logError.message };
  }

  // 2. Atualizar Saldo na Tabela de Estoque
  // Nota: Usamos quantidade negativa para SAÍDA e positiva para ENTRADA
  const delta = input.tipo === 'SAIDA' ? -Math.abs(input.quantidade) : Math.abs(input.quantidade);

  // Busca saldo atual
  const { data: currentStock } = await supabase
    .from('estoque')
    .select('quantidade')
    .eq('insumo_id', input.insumo_id)
    .single();

  const newQuantity = (currentStock?.quantidade || 0) + delta;

  const { error: updateError } = await supabase
    .from('estoque')
    .upsert({
      insumo_id: input.insumo_id,
      quantidade: newQuantity,
      ultima_atualizacao: new Date().toISOString()
    }, { onConflict: 'insumo_id' });

  if (updateError) {
    console.error('Erro ao atualizar saldo de estoque:', updateError);
    return { success: false, error: updateError.message };
  }

  // 3. Se for ENTRADA (Compra), atualizar o preço médio no catálogo de insumos
  if (input.tipo === 'ENTRADA' && input.valor_historico) {
    await supabase
      .from('insumos')
      .update({ preco_unitario: input.valor_historico })
      .eq('id', input.insumo_id);
  }

  revalidatePath('/estoque');
  revalidatePath('/dashboard');
  return { success: true, newQuantity };
}

/**
 * Busca histórico de movimentações de um insumo específico
 */
export async function fetchStockHistory(insumoId: string) {
  const supabase = createSupabaseServerClient();
  
  const { data, error } = await supabase
    .from('movimentacao_estoque')
    .select('*')
    .eq('insumo_id', insumoId)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) return [];
  return data;
}

/**
 * Busca o custo total de materiais aplicados em uma O.S. específica
 */
export async function calculateOSMaterialCost(osId: number) {
  const supabase = createSupabaseServerClient();
  
  const { data, error } = await supabase
    .from('movimentacao_estoque')
    .select('quantidade, valor_historico')
    .eq('os_id', osId)
    .eq('tipo', 'SAIDA');

  if (error) return 0;

  const total = (data || []).reduce((acc, mov) => acc + (mov.quantidade * (mov.valor_historico || 0)), 0);
  return total;
}

/**
 * Cria um novo registro de material no catálogo de insumos
 */
export async function createInsumo(input: {
  nome: string;
  categoria: string;
  unidade_medida: string;
  preco_unitario: number;
  estoque_minimo?: number;
  is_sandbox?: boolean;
}) {
  const supabase = createSupabaseServerClient();
  
  const { data, error } = await supabase
    .from('insumos')
    .insert([input])
    .select()
    .single();

  if (error) {
    console.error('Erro ao cadastrar insumo:', error);
    return { success: false, error: error.message };
  }

  // Inicializa o estoque zerado para o novo insumo
  await supabase
    .from('estoque')
    .insert([{ 
      insumo_id: data.id, 
      quantidade: 0, 
      ultima_atualizacao: new Date().toISOString(),
      is_sandbox: input.is_sandbox || false
    }]);

  revalidatePath('/estoque');
  return { success: true, data };
}
