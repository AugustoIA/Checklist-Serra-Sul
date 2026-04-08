'use server';

import { createSupabaseServerClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { notifyAllAdmins } from './notifications.actions';
import { recordStockMovement } from './inventory.actions';

export type RDOFormData = {
  os_id: number;
  data: string;
  clima: string;
  condicao_solo: string;
  efetivo_proprio: number;
  efetivo_terceiro: number;
  desvio_clima: boolean;
  atividades_realizadas: string;
  ocorrencias_obs: string;
  responsavel_nome: string;
  assinatura_url?: string;
  assinatura_lat?: number;
  assinatura_lng?: number;
  is_sandbox?: boolean;
};

// 1. Criar RDO e Vincular Fotos + Consumo de Material
export async function createRelatorioDiario(data: RDOFormData, fotos: string[] = [], insumos: any[] = []) {
  const supabase = createSupabaseServerClient();

  // A. Inserir o Relatório (Cabeçalho)
  const { data: rdo, error } = await supabase
    .from('relatorios_diarios')
    .insert([data])
    .select()
    .single();

  if (error) return { success: false, error: error.message };

  // B. Se houver fotos, inserir na tabela de fotos
  if (fotos && fotos.length > 0) {
    const fotoRows = fotos.map(url => ({
      rdo_id: rdo.id,
      url_foto: url,
      is_sandbox: data.is_sandbox || false
    }));
    
    const { error: fotoError } = await supabase
      .from('rdo_fotos')
      .insert(fotoRows);

    if (fotoError) console.error('Erro ao salvar metadados de fotos:', fotoError);
  }

  // C. Se houver consumo de insumos, registrar as saídas de estoque (Fase 7)
  if (insumos && insumos.length > 0) {
    const consumptionPromises = insumos.map(insumo => 
      recordStockMovement({
        insumo_id: insumo.id,
        tipo: 'SAIDA',
        quantidade: Number(insumo.quantidade),
        os_id: data.os_id,
        rdo_id: rdo.id,
        motivo: `Consumo via RDO #${rdo.id}`,
        responsavel: data.responsavel_nome
      })
    );
    await Promise.all(consumptionPromises);
  }

  revalidatePath('/rdo');

  // C. Disparar Notificação para os Gestores (Fase 6)
  const osNum = rdo.os_id;
  await notifyAllAdmins(
    'Novo RDO de Campo! 🏗️',
    `Responsável ${data.responsavel_nome} finalizou um relatório na O.S. #${osNum}.`,
    'info',
    `/rdo`
  );

  return { success: true, id: rdo.id };
}

// 2. Upload de Foto (Exclusivo via Storage)
export async function uploadRDOPhoto(fileBase64: string, fileName: string, contentType: string) {
  const supabase = createSupabaseServerClient();
  
  try {
    const base64Data = fileBase64.split('base64,')[1] || fileBase64;
    const buffer = Buffer.from(base64Data, 'base64');
    const filePath = `obras/rdo/${Date.now()}_${fileName}`;

    // Upload para o bucket 'checklists' (ou 'rdo-fotos' se preferir manter separado)
    // Vamos centralizar no 'checklists' para facilitar a gestão de políticas de acesso
    const { error } = await supabase.storage
      .from('checklists')
      .upload(filePath, buffer, { contentType, upsert: true });

    if (error) throw error;

    const { data: { publicUrl } } = supabase.storage
      .from('checklists')
      .getPublicUrl(filePath);

    return { success: true, url: publicUrl };
  } catch (error: any) {
    console.error('[RDO] Erro no upload Storage:', error.message);
    return { success: false, error: error.message };
  }
}

// 3. Buscar Relatórios
export async function fetchRelatoriosDiarios(osId?: number, isSandbox: boolean = false) {
  const supabase = createSupabaseServerClient();
  let query = supabase
    .from('relatorios_diarios')
    .select(`
      *,
      ordens_servico ( num_os, numero_os, empresa ),
      rdo_fotos ( url_foto, legenda )
    `)
    .eq('is_sandbox', isSandbox)
    .order('data', { ascending: false });

  if (osId) query = query.eq('os_id', osId);

  const { data, error } = await query;
  if (error) return { success: false, error: error.message };
  return { success: true, data };
}
