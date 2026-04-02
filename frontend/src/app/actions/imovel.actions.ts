'use server';

import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function fetchImoveis(filters?: { status?: string; modelo?: string; search?: string; page?: number; pageSize?: number }) {
  try {
    const supabase = createSupabaseServerClient();
    const page = filters?.page || 1;
    const pageSize = filters?.pageSize || 50;
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = supabase.from('imoveis').select('*', { count: 'exact' });

    if (filters?.status && filters.status !== 'Todos') {
      if (filters.status === 'EM REFORMA' || filters.status === 'EM OBRAS') {
        const { data: activeOS } = await supabase
          .from('ordens_servico')
          .select('complemento, rateio_imoveis')
          .neq('status', 'finalizada');
        
        const osPropertyIds = new Set<string>();
        (activeOS || []).forEach((os: any) => {
          if (os.complemento) osPropertyIds.add(os.complemento);
          if (Array.isArray(os.rateio_imoveis)) {
            os.rateio_imoveis.forEach((r: any) => {
              if (r.complemento) osPropertyIds.add(r.complemento);
            });
          }
        });
        
        const osList = Array.from(osPropertyIds);
        
        if (osList.length > 0) {
          const osListStr = osList.map(id => `"${id}"`).join(',');
          query = query.or(`Status.ilike.%REFORMA%,Status.ilike.%AGUARDANDO O.S.%,Complemento.in.(${osListStr})`);
        } else {
          query = query.or('Status.ilike.%REFORMA%,Status.ilike.%AGUARDANDO O.S.%');
        }
      } else if (filters.status === 'JURÍDICO' || filters.status === 'JURIDICO') {
        query = query.or('Status.ilike.%JURIDICO%,Status.ilike.%JURÍDICO%');
      } else if (filters.status === 'DISPONÍVEL' || filters.status === 'DISPONIVEL') {
        query = query.or('Status.ilike.%DISPONIVEL%,Status.ilike.%DISPONÍVEL%,Status.ilike.%DESOCUPADA%');
      } else if (filters.status === 'OCUPADA' || filters.status === 'OCUPADO') {
        query = query.ilike('Status', '%OCUPADA%');
      } else if (filters.status === 'REFORMA FINALIZADA' || filters.status === 'FINALIZADA') {
        query = query.ilike('Status', '%FINALIZADA%');
      } else {
        query = query.ilike('Status', `%${filters.status}%`);
      }
    }

    if (filters?.modelo && filters.modelo !== 'Todos') {
      query = query.eq('Modelo de Imóvel', filters.modelo);
    }

    if (filters?.search) {
      query = query.or(`Complemento.ilike.%${filters.search}%,Endereço.ilike.%${filters.search}%`);
    }

    const { data, error, count } = await query
      .order('Complemento', { ascending: true })
      .range(from, to);

    if (error) throw error;
    
    // Map database fields to our schema
    const mapped = (data || []).map((item: any) => ({
      id: item.id,
      complemento: item.Complemento,
      endereco: item.Endereço,
      bairro: item.Bairro,
      modelo: item['Modelo de Imóvel'],
      status: item.Status,
      ocupacao: item['Status da Ocupação (2)'],
      created_at: item.created_at
    }));

    return { success: true, data: mapped, total: count };
  } catch (error: any) {
    console.error('Error fetching imoveis:', error);
    return { success: false, error: error.message };
  }
}

export async function fetchImovelById(id: string) {
  try {
    const supabase = createSupabaseServerClient();
    const { data, error } = await supabase
      .from('imoveis')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw error;
    
    // Transform to camelCase match
    return {
      id: data.id,
      modelo: data['Modelo de Imóvel'],
      complemento: data['Complemento'],
      bairro: data['Bairro'],
      rua: data['Rua'],
      numero: data['Número'],
      status: data['Status'],
      ocupacao: data['Status da Ocupação (2)'],
      empresa: data['Empresa Responsável'],
      dataAquisicao: data['Data de Aquisição']
    };
  } catch (error: any) {
    console.error('Error fetching imovel by id:', error);
    return null;
  }
}

export async function updateImovelStatus(id: string, status: string, motivo?: string) {
  try {
    const supabase = createSupabaseServerClient();
    
    // 1. Get current status for audit
    const { data: current } = await supabase
      .from('imoveis')
      .select('Status')
      .eq('id', id)
      .single();

    // 2. Update status
    const { data, error } = await supabase
      .from('imoveis')
      .update({ 'Status': status })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    // 3. Log event
    if (current && current.Status !== status) {
      await logImovelEvent({
        imovel_id: id,
        tipo_evento: 'status',
        valor_antigo: current.Status,
        valor_novo: status,
        descricao: motivo || 'Alteração manual de status via CRM'
      });
    }

    return { success: true, data };
  } catch (error: any) {
    console.error('Error updating imovel status:', error);
    return { success: false, error: error.message };
  }
}

export async function updateImovelOcupacao(id: string, ocupacao: string, motivo?: string) {
  try {
    const supabase = createSupabaseServerClient();
    
    // 1. Get current
    const { data: current } = await supabase
      .from('imoveis')
      .select('"Status da Ocupação (2)"')
      .eq('id', id)
      .single();

    // 2. Update
    const { data, error } = await supabase
      .from('imoveis')
      .update({ 'Status da Ocupação (2)': ocupacao })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    // 3. Log event
    if (current && current['Status da Ocupação (2)'] !== ocupacao) {
      await logImovelEvent({
        imovel_id: id,
        tipo_evento: 'ocupacao',
        valor_antigo: current['Status da Ocupação (2)'],
        valor_novo: ocupacao,
        descricao: motivo || 'Alteração de ocupação (Troca de Morador)'
      });
    }

    return { success: true, data };
  } catch (error: any) {
    console.error('Error updating imovel ocupacao:', error);
    return { success: false, error: error.message };
  }
}

export async function logImovelEvent(input: {
  imovel_id: string;
  tipo_evento: string;
  valor_antigo?: string;
  valor_novo?: string;
  descricao?: string;
  usuario_nome?: string;
}) {
  try {
    const supabase = createSupabaseServerClient();
    const { data, error } = await supabase
      .from('imoveis_historico')
      .insert([{
        ...input,
        usuario_nome: input.usuario_nome || 'Gestor'
      }]);

    if (error) throw error;
    return { success: true, data };
  } catch (error: any) {
    console.error('Error logging imovel event:', error);
    return { success: false, error: error.message };
  }
}

export async function fetchImovelHistory(imovelId: string) {
  try {
    const supabase = createSupabaseServerClient();
    const { data, error } = await supabase
      .from('imoveis_historico')
      .select('*')
      .eq('imovel_id', imovelId)
      .order('data_evento', { ascending: false });

    if (error) throw error;
    return { success: true, data };
  } catch (error: any) {
    console.error('Error fetching imovel history:', error);
    return { success: false, error: error.message };
  }
}

export async function fetchImoveisStats() {
  try {
    const supabase = createSupabaseServerClient();
    
    // 1. Fetch total count
    const { count: totalCount } = await supabase
      .from('imoveis')
      .select('*', { count: 'exact', head: true });

    // 2. Fetch all properties to categorize correctly (need Complemento to avoid duplication)
    const { data: imoveisData } = await supabase
      .from('imoveis')
      .select('Status, Complemento');

    // 3. Fetch Active OS
    const { data: activeOS } = await supabase
      .from('ordens_servico')
      .select('complemento, rateio_imoveis')
      .neq('status', 'finalizada');

    const emObrasSet = new Set<string>();
    let disponiveisCount = 0;

    // A. Add properties with active OS to the set first
    activeOS?.forEach(os => {
      if (os.complemento) emObrasSet.add(os.complemento);
      if (Array.isArray(os.rateio_imoveis)) {
        os.rateio_imoveis.forEach((r: any) => {
          if (r.complemento) emObrasSet.add(r.complemento);
        });
      }
    });

    // B. Analyze properties
    imoveisData?.forEach(i => {
      const s = (i.Status || '').toUpperCase();
      const complemento = i.Complemento;
      
      // If status implies works, add to set
      if (s.includes('REFORMA') || s.includes('AGUARDANDO O.S.')) {
        emObrasSet.add(complemento);
      }

      // If it's available BUT NOT in emObrasSet (no active OS and no Reforma status)
      const isAvailableStatus = s.includes('DESOCUPADA') || s.includes('DISPONÍVEL');
      if (isAvailableStatus && !emObrasSet.has(complemento)) {
        disponiveisCount++;
      }
    });

    return {
      success: true,
      data: {
        total: totalCount || 0,
        emObras: emObrasSet.size,
        disponiveis: disponiveisCount
      }
    };
  } catch (error: any) {
    console.error('Error fetching imoveis stats:', error);
    return { success: false, error: error.message };
  }
}
export async function fetchImoveisForFilter() {
  try {
    const supabase = createSupabaseServerClient();
    const { data, error } = await supabase
      .from('imoveis')
      .select('id, Complemento, "Modelo de Imóvel"')
      .order('Modelo de Imóvel', { ascending: true })
      .order('Complemento', { ascending: true });

    if (error) throw error;
    
    return { 
      success: true, 
      data: (data || []).map((item: any) => ({
        id: item.id,
        complemento: item.Complemento,
        modelo: item['Modelo de Imóvel']
      }))
    };
  } catch (error: any) {
    console.error('Error fetching imoveis for filter:', error);
    return { success: false, error: error.message, data: [] };
  }
}
