'use server';

import { createSupabaseServerClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { createRequisicaoSchema, requisicaoItemSchema, createCotacaoSchema } from '@/schemas/supply.schema';

// Tipagens simples baseadas nas tabelas criadas
export type RequisicaoMaterial = {
  id?: string;
  numero_requisicao: string;
  os_id?: number | null;
  imovel_destino?: string;
  solicitante: string;
  urgencia?: string;
  status?: string;
  observacoes?: string;
  created_at?: string;
};

export type RequisicaoItem = {
  id?: string;
  requisicao_id?: string;
  descricao: string;
  quantidade: number;
  unidade: string;
  aplicacao?: string;
};

// 1. Criar uma nova requisição (Vem do celular/obra)
export async function createRequisicao(
  data: Omit<RequisicaoMaterial, 'id' | 'numero_requisicao' | 'status' | 'created_at'>, 
  itens: RequisicaoItem[]
) {
  // Validação Zod — header da requisição
  const parsed = createRequisicaoSchema.safeParse(data);
  if (!parsed.success) {
    const firstError = parsed.error.errors[0];
    return { success: false, error: `Validação: ${firstError.path.join('.')} — ${firstError.message}` };
  }

  // Validação Zod — cada item
  for (const item of itens) {
    const itemParsed = requisicaoItemSchema.safeParse(item);
    if (!itemParsed.success) {
      const err = itemParsed.error.errors[0];
      return { success: false, error: `Item inválido: ${err.path.join('.')} — ${err.message}` };
    }
  }

  const supabase = createSupabaseServerClient();
  
  // A. Gerar Número Automático Seguro
  const nextNum = await generateNextReqNumber();
  
  // B. Inserir a Cabeça (Master)
  const { data: reqData, error: reqError } = await supabase
    .from('requisicoes_material')
    .insert([{
      ...parsed.data,
      numero_requisicao: nextNum,
      status: 'PENDENTE_COTACAO'
    }])
    .select()
    .single();

  if (reqError) return { success: false, error: reqError.message };

  // C. Inserir os Itens (Filhos)
  if (itens && itens.length > 0) {
    const itensToInsert = itens.map(i => ({
      ...i,
      requisicao_id: reqData.id
    }));
    const { error: itemError } = await supabase.from('requisicao_itens').insert(itensToInsert);
    if (itemError) {
      // Rollback manual
      await supabase.from('requisicoes_material').delete().eq('id', reqData.id);
      return { success: false, error: 'Erro ao salvar itens. Requisição cancelada.' };
    }
  }

  // D. Logar a ação
  await supabase.from('log_compras').insert([{
    requisicao_id: reqData.id,
    usuario_nome: data.solicitante,
    acao: 'Requisição Criada no Canteiro',
    motivo: `Múltiplos itens (Qtd: ${itens.length}) para ${data.imovel_destino || 'Geral'}`
  }]);

  revalidatePath('/suprimentos');
  return { success: true, id: reqData.id };
}

// 2. Localizar as Requisições para o Painel de Compras
export async function fetchRequisicoes(filtros?: { status?: string, urgen?: string }) {
  const supabase = createSupabaseServerClient();
  let query = supabase
    .from('requisicoes_material')
    .select(`
      *,
      ordens_servico ( numero_os:num_os, empresa, valor ),
      requisicao_itens ( id, descricao, quantidade, unidade )
    `)
    .order('created_at', { ascending: false });
    
  if (filtros?.status) query = query.eq('status', filtros.status);
  
  const { data, error } = await query;
  if (error) return { success: false, error: error.message };
  return { success: true, data };
}

// 2.1 Buscar uma única requisição detalhada
export async function fetchRequisicaoById(id: string) {
  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase
    .from('requisicoes_material')
    .select(`
      *,
      ordens_servico ( id, numero_os:num_os, empresa, valor, rateio_imoveis ),
      requisicao_itens ( * ),
      log_compras ( * )
    `)
    .eq('id', id)
    .single();

  if (error) return { success: false, error: error.message };
  return { success: true, data };
}

// 2.2 Buscar todas as cotações de uma requisição
export async function fetchCotacoes(requisicao_id: string) {
  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase
    .from('cotacoes_fornecedor')
    .select('*')
    .eq('requisicao_id', requisicao_id)
    .order('valor_total', { ascending: true }); // Menor preço primeiro por padrão

  if (error) return { success: false, error: error.message };
  return { success: true, data };
}

// 3. Adicionar uma cotação feita no mercado (Ex: Preço Cimento Votoran / R$ 42 na Telhanorte)
export async function createCotacao(data: {
  requisicao_id: string;
  fornecedor_nome: string;
  valor_total: number;
  prazo_entrega_dias: number;
  condicao_pagamento: string;
  comprador_nome: string;
}) {
  // Validação Zod
  const parsed = createCotacaoSchema.safeParse(data);
  if (!parsed.success) {
    const firstError = parsed.error.errors[0];
    return { success: false, error: `Validação: ${firstError.path.join('.')} — ${firstError.message}` };
  }

  const supabase = createSupabaseServerClient();
  const { comprador_nome, ...cotacaoData } = data;
  
  const { error } = await supabase.from('cotacoes_fornecedor').insert([cotacaoData]);
  if (error) return { success: false, error: error.message };

  // Atualiza o status para Em Cotação
  await supabase.from('requisicoes_material')
    .update({ status: 'EM_COTACAO' })
    .eq('id', data.requisicao_id)
    .eq('status', 'PENDENTE_COTACAO'); // Só atualiza se for a primeira cotação

  await supabase.from('log_compras').insert([{
    requisicao_id: data.requisicao_id,
    usuario_nome: comprador_nome,
    acao: `Cotação Adicionada: ${data.fornecedor_nome}`,
    motivo: `R$ ${data.valor_total.toLocaleString('pt-br')} | Prazo: ${data.prazo_entrega_dias}d`
  }]);

  revalidatePath('/suprimentos');
  return { success: true };
}

// 4. Bater o Martelo (Aprovar uma e Gerar Pedido)
export async function aprovarVencedor(requisicao_id: string, cotacao_id: string, aprovador_nome: string) {
  const supabase = createSupabaseServerClient();
  
  // Zera todas e marca só uma
  await supabase.from('cotacoes_fornecedor').update({ vencedora: false }).eq('requisicao_id', requisicao_id);
  const { error } = await supabase.from('cotacoes_fornecedor').update({ vencedora: true }).eq('id', cotacao_id);
  
  if (error) return { success: false, error: error.message };

  await supabase.from('requisicoes_material').update({ status: 'AGUARDANDO_COMPRA' }).eq('id', requisicao_id);

  await supabase.from('log_compras').insert([{
    requisicao_id: requisicao_id,
    usuario_nome: aprovador_nome,
    acao: 'Fornecedor Aprovado',
    motivo: 'Iniciando confecção de N.F e Faturamento'
  }]);

  revalidatePath('/suprimentos');
  return { success: true };
}

// Helper: Numeração REQ-2026001
async function generateNextReqNumber() {
  const supabase = createSupabaseServerClient();
  const year = new Date().getFullYear();
  const prefix = `REQ${year}`;

  const { data } = await supabase
    .from('requisicoes_material')
    .select('numero_requisicao')
    .like('numero_requisicao', `${prefix}%`)
    .order('numero_requisicao', { ascending: false })
    .limit(1)
    .single();

  if (data?.numero_requisicao) {
    const currentNum = parseInt(data.numero_requisicao.replace(prefix, ''), 10);
    return `${prefix}${(currentNum + 1).toString().padStart(3, '0')}`;
  }
  return `${prefix}001`;
}
