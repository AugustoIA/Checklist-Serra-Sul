'use server';

import { createSupabaseServerClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

export async function fetchChecklists(isSandbox: boolean = false) {
  const supabase = createSupabaseServerClient();
  const { data: checklists, error } = await supabase
    .from('checklists')
    .select('*')
    .eq('is_sandbox', isSandbox)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching checklists:', error);
    return { success: false, error: error.message };
  }

  // Buscar bairros dos imóveis para enriquecer os dados
  const { data: imoveis } = await supabase
    .from('imoveis')
    .select('Complemento, Bairro');
    
  const bairroMap = (imoveis || []).reduce((acc: any, curr: any) => {
    // Usar chave em lowercase e trim para melhor correspondência
    const key = curr.Complemento?.toLowerCase().trim();
    if (key) acc[key] = curr.Bairro;
    return acc;
  }, {});

  const enrichedData = checklists.map(cl => {
    const clKey = cl.complemento?.toLowerCase().trim();
    return {
      ...cl,
      bairro: cl.bairro || cl.itens_json?._bairro || bairroMap[clKey] || 'N/A'
    };
  });

  return { success: true, data: enrichedData };
}

export async function fetchChecklistById(id: string | number) {
  const supabase = createSupabaseServerClient();
  const { data: checklist, error } = await supabase
    .from('checklists')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    console.error('Error fetching checklist by ID:', error);
    return { success: false, error: error.message };
  }

  // Buscar bairro do imóvel usando ilike para evitar erros de case/espaços
  const { data: imovel } = await supabase
    .from('imoveis')
    .select('Bairro')
    .ilike('Complemento', checklist.complemento?.trim())
    .limit(1)
    .maybeSingle();

  const enrichedChecklist = {
    ...checklist,
    bairro: checklist.bairro || checklist.itens_json?._bairro || imovel?.Bairro || 'N/A'
  };

  return { success: true, data: enrichedChecklist };
}

export async function createChecklist(input: any) {
  const supabase = createSupabaseServerClient();
  
  const { data, error } = await supabase
    .from('checklists')
    .insert([{ ...input, is_sandbox: input.is_sandbox || false }])
    .select()
    .single();

  if (error) {
    console.error('Error creating checklist:', error);
    return { success: false, error: error.message };
  }

  // Automation: Update imovel status to 'AGUARDANDO O.S.' (ONLY REAL DATA)
  if (input.complemento && !input.is_sandbox) {
    try {
      // Find imovel ID first
      const { data: imovel } = await supabase
        .from('imoveis')
        .select('id, Status')
        .ilike('Complemento', input.complemento.trim())
        .limit(1)
        .maybeSingle();

      if (imovel) {
        // Update status
        await supabase
          .from('imoveis')
          .update({ 'Status': 'AGUARDANDO O.S.' })
          .eq('id', imovel.id);

        // Log history event
        await supabase
          .from('imoveis_historico')
          .insert([{
            imovel_id: imovel.id,
            tipo_evento: 'status',
            valor_antigo: imovel.Status,
            valor_novo: 'AGUARDANDO O.S.',
            descricao: `Checklist ${input.num_checklist} realizado. Aguardando Ordem de Serviço.`,
            usuario_nome: 'Sistema (Automático)'
          }]);
      }
    } catch (err) {
      console.error('Error in checklist automation:', err);
      // Don't fail the checklist creation if automation fails
    }
  }

  revalidatePath('/checklists');
  revalidatePath('/imoveis');
  return { success: true, data };
}

export async function updateChecklist(id: string | number, data: any) {
  const supabase = createSupabaseServerClient();
  const { data: result, error } = await supabase
    .from('checklists')
    .update(data)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    console.error('Error updating checklist:', error);
    return { success: false, error: error.message };
  }

  revalidatePath('/checklists');
  revalidatePath(`/checklists/${id}`);
  return { success: true, data: result };
}

export async function searchProperties(query: string) {
  const supabase = createSupabaseServerClient();
  
  // No Supabase, o campo na tabela 'imoveis' é "Complemento", "Endereço", etc.
  // Vamos buscar por Complemento ou Endereço.
  
  const { data, error } = await supabase
    .from('imoveis')
    .select('id, Complemento, Endereço, Bairro, "Modelo de Imóvel"')
    .or(`Complemento.ilike.%${query}%,Endereço.ilike.%${query}%`)
    .limit(10) as any;

  if (error) {
    console.error('Error searching properties:', error);
    return [];
  }

  return (data || []).map((item: any) => ({
    id: item.id,
    complemento: item.Complemento,
    endereco: item.Endereço,
    bairro: item.Bairro,
    modelo: item['Modelo de Imóvel']
  }));
}

export async function generateNextChecklistNumber() {
  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase
    .from('checklists')
    .select('num_checklist')
    .order('num_checklist', { ascending: false })
    .limit(1);

  if (error) return `CL${new Date().getFullYear()}001`;

  if (data && data.length > 0) {
    const lastNum = data[0].num_checklist;
    const match = lastNum.match(/CL(\d+)(\d{3})/);
    if (match) {
      const year = parseInt(match[1]);
      const currentYear = new Date().getFullYear();
      if (year === currentYear) {
        const nextSeq = parseInt(match[2]) + 1;
        return `CL${year}${nextSeq.toString().padStart(3, '0')}`;
      }
    }
  }

  return `CL${new Date().getFullYear()}001`;
}

export async function importChecklistsBatch(dataBatch: any[]) {
  const supabase = createSupabaseServerClient();
  
  // O batch vem formatado do Front-end ETL UI
  const { data, error } = await supabase
    .from('checklists')
    .insert(dataBatch)
    .select('id');

  if (error) {
    console.error('[Action] Error bulk inserting checklists:', error.message);
    return { success: false, error: error.message };
  }

  revalidatePath('/checklists');
  return { success: true, count: data?.length || 0 };
}
