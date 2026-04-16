'use server';

import { createSupabaseServerClient } from '@/lib/supabase/server';
import { buildLinkContext, isChecklistLinked } from '@/lib/utils/checklist-linking';
import { parseMoney } from '@/lib/utils/parse-items';

export async function fetchDashboardStats(filters?: { year?: number; month?: number; imovelId?: string }) {
  try {
    const supabase = createSupabaseServerClient();
    
    // Configurar filtros de data baseados nos parâmetros
    const now = new Date();
    const targetYear = filters?.year || now.getFullYear();
    const targetMonth = filters?.month; // 0-11
    
    let checklistQuery = supabase.from('checklists').select('*', { count: 'exact' }).eq('is_sandbox', false);
    let osQuery = supabase.from('ordens_servico').select('*', { count: 'exact' }).eq('is_sandbox', false);

    if (targetMonth !== undefined) {
      const startOfTargetMonth = new Date(targetYear, targetMonth, 1).toISOString();
      const endOfTargetMonth = new Date(targetYear, targetMonth + 1, 0, 23, 59, 59).toISOString();
      checklistQuery = checklistQuery.gte('created_at', startOfTargetMonth).lte('created_at', endOfTargetMonth);
      osQuery = osQuery.gte('created_at', startOfTargetMonth).lte('created_at', endOfTargetMonth);
    } else {
      const startOfTargetYear = new Date(targetYear, 0, 1).toISOString();
      const endOfTargetYear = new Date(targetYear, 11, 31, 23, 59, 59).toISOString();
      checklistQuery = checklistQuery.gte('created_at', startOfTargetYear).lte('created_at', endOfTargetYear);
      osQuery = osQuery.gte('created_at', startOfTargetYear).lte('created_at', endOfTargetYear);
    }

    if (filters?.imovelId) {
      // Aqui teremos que buscar o complemento do imóvel para filtrar
      const { data: imovel } = await supabase.from('imoveis').select('Complemento').eq('id', filters.imovelId).single();
      if (imovel) {
        checklistQuery = checklistQuery.ilike('complemento', `%${imovel.Complemento}%`);
        osQuery = osQuery.ilike('complemento', `%${imovel.Complemento}%`);
      }
    }

    // 1. Estatísticas de OS
    const { data: osData, error: osError } = await osQuery.select('status, valor, created_at, tipo_escopo, data_abertura, prazo_estimado, data_conclusao, complemento, numero_os:num_os');
    if (osError) throw osError;

    const totalOS = osData.length;
    const finalizadas = osData.filter(os => os.status?.toLowerCase() === 'finalizada').length;
    const pendentes = osData.filter(os => os.status?.toLowerCase() === 'pendente').length;
    const andamento = osData.filter(os => os.status?.toLowerCase() === 'andamento').length;

    // 2. Estatísticas de Checklists
    const { data: checklistsAll, error: ckError } = await checklistQuery.select('id, num_checklist, complemento, data_inspecao, fiscal, created_at, tipo_escopo');
    if (ckError) throw ckError;

    const { count: checklistsHoje } = await supabase.from('checklists').select('*', { count: 'exact', head: true }).gte('created_at', new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString());

    // Cruzamento Robusto para Checklists sem OS (Sincronizado com fetchPendingChecklists)
    const { data: osLinks } = await supabase.from('ordens_servico').select('checklist_vinculado, itens_servico, complemento, escopo, rateio_imoveis').eq('is_sandbox', false);
    
    // Usar helper centralizado para construção de contexto de vínculo
    const linkCtx = buildLinkContext(osLinks || []);

    const linkedChecklists = (checklistsAll || []).filter(ck => isChecklistLinked(ck, linkCtx));
    const checklistsSemOS = (checklistsAll || []).length - linkedChecklists.length;

    // 2.1 Buscar últimos 5 checklists para o Dashboard
    const { data: recentChecklistsRaw } = await supabase
      .from('checklists')
      .select('id, num_checklist, complemento, data_inspecao, fiscal, created_at')
      .order('created_at', { ascending: false })
      .limit(5);

    const recentChecklists = (recentChecklistsRaw || []).map(ck => ({
      ...ck,
      isLinked: isChecklistLinked(ck, linkCtx)
    }));

    // 3. Classificação de Imóveis
    const { data: imoveisData, error: imovError } = await supabase
      .from('imoveis')
      .select('"Modelo de Imóvel", Status, "Status da Ocupação (2)"');

    if (imovError) throw imovError;

    const uniqueModels = [...new Set((imoveisData as any[]).map(i => i['Modelo de Imóvel']).filter(Boolean))];
    const imoveisStats: Record<string, any> = {};

    uniqueModels.forEach(modelName => {
      const items = (imoveisData as any[]).filter(i => i['Modelo de Imóvel'] === modelName);
      const total = items.length;
      const ocupados = items.filter(i => i['Status da Ocupação (2)'] === 'OCUPADO').length;
      
      imoveisStats[modelName] = {
        total,
        ocupacao: total > 0 ? Math.round((ocupados / total) * 100) : 0,
        aguardando: items.filter(i => (i.Status || '').toUpperCase().includes('AGUARDANDO')).length,
        reforma: items.filter(i => (i.Status || '').toUpperCase().includes('REFORMA')).length,
        juridico: items.filter(i => (i.Status || '').toUpperCase().includes('JURIDICO') || (i.Status || '').toUpperCase().includes('JURÍDICO')).length
      };
    });

    return { 
      success: true, 
      data: { 
        totalOS, 
        finalizadas, 
        pendentes, 
        andamento,
        checklists: {
          hoje: checklistsHoje || 0,
          total: checklistsAll.length,
          semOS: checklistsSemOS
        },
        recentChecklists,
        sCurveData: calculateSCurveFromData(osData, targetYear, targetMonth),
        scopeDistribution: calculateScopeDistributionFromData(checklistsAll),
        imoveis: imoveisStats,
        conversionFlow: {
          total: (checklistsAll || []).length,
          vinculados: linkedChecklists.length,
          pendentes: checklistsSemOS
        },
        financialComparison: calculateFinancialComparison(osData),
        supplyStats: await calculateSupplyStats(supabase, filters),
        fieldStats: await calculateFieldStats(supabase, filters),
        avgProgressFisico: calculateAvgProgress(osData),
        sectorStats: calculateSectorStats(osData),
        pipelineStats: calculatePipeline(checklistsAll, osData),
        criticalAlerts: calculateCriticalAlerts(osData),
        performanceData: calculateExecutionPerformance(osData)
      } 
    };
  } catch (error: any) {
    console.error('SERVER ACTION ERROR:', error);
    return { success: false, error: error.message || 'Falha ao conectar ao Supabase.', data: null };
  }
}

function calculatePipeline(checklists: any[], osData: any[]) {
  return {
    vistorias: (checklists || []).length,
    agendadas: (osData || []).filter(os => os.status === 'pendente').length,
    emObra: (osData || []).filter(os => os.status === 'andamento').length,
    entregues: (osData || []).filter(os => os.status === 'finalizada').length
  };
}

function calculateCriticalAlerts(osData: any[]) {
  const now = new Date();
  const atrasadas = (osData || []).filter(os => {
    if (os.status === 'finalizada') return false;
    // Mock simples: O.S. abertas há mais de 20 dias e não finalizadas entram em alerta
    const created = new Date(os.created_at);
    const diffDays = Math.floor((now.getTime() - created.getTime()) / (1000 * 3600 * 24));
    return diffDays > 20;
  });

  return {
    atrasos: atrasadas.length,
    orcamentoEstourado: 0, // Mock for interface
    climaDelay: 0 // Fetch do RDO já existe em fieldStats.diasDesvio
  };
}

function calculateSectorStats(osData: any[]) {
  const sectors: Record<string, { total: number, progress: number, count: number }> = {};
  
  osData.forEach(os => {
    const sector = (os.tipo_escopo || 'DIVERSOS').toUpperCase();
    if (!sectors[sector]) {
      sectors[sector] = { total: 0, progress: 0, count: 0 };
    }
    sectors[sector].count += 1;
    sectors[sector].progress += (os.progresso_fisico || 0);
  });

  return Object.entries(sectors).map(([name, stats]) => ({
    name,
    avgProgress: Math.round(stats.progress / stats.count),
    count: stats.count
  }));
}

function calculateAvgProgress(osData: any[]) {
  const activeOS = osData.filter(os => os.status !== 'finalizada');
  if (activeOS.length === 0) return 0;
  
  const totalProgress = activeOS.reduce((acc, os) => acc + (os.progresso_fisico || 0), 0);
  return Math.round(totalProgress / activeOS.length);
}

// Helpers para Suprimentos e RDO
async function calculateSupplyStats(supabase: any, filters?: any) {
  const targetYear = filters?.year || new Date().getFullYear();
  const targetMonth = filters?.month;

  let query = supabase
    .from('cotacoes_fornecedor')
    .select('valor_total, created_at')
    .eq('vencedora', true);

  if (targetMonth !== undefined) {
    const start = new Date(targetYear, targetMonth, 1).toISOString();
    const end = new Date(targetYear, targetMonth + 1, 0, 23, 59, 59).toISOString();
    query = query.gte('created_at', start).lte('created_at', end);
  } else {
    const start = new Date(targetYear, 0, 1).toISOString();
    const end = new Date(targetYear, 11, 31, 23, 59, 59).toISOString();
    query = query.gte('created_at', start).lte('created_at', end);
  }

  const { data: approvedQuotes } = await query;
    
  const totalGasto = (approvedQuotes || []).reduce((acc: number, val: any) => acc + (val.valor_total || 0), 0);
  
  return {
    totalGasto,
    countAprovados: approvedQuotes?.length || 0
  };
}

async function calculateFieldStats(supabase: any, filters?: any) {
  const targetYear = filters?.year || new Date().getFullYear();
  const targetMonth = filters?.month;

  let query = supabase
    .from('relatorios_diarios')
    .select('efetivo_proprio, efetivo_terceiro, data');

  if (targetMonth !== undefined) {
    const start = new Date(targetYear, targetMonth, 1).toISOString();
    const end = new Date(targetYear, targetMonth + 1, 0, 23, 59, 59).toISOString();
    query = query.gte('data', start).lte('data', end);
  } else {
    const start = new Date(targetYear, 0, 1).toISOString();
    const end = new Date(targetYear, 11, 31, 23, 59, 59).toISOString();
    query = query.gte('data', start).lte('data', end);
  }

  const { data: rdos } = await query;
    
  const totalEfetivo = (rdos || []).reduce((acc: number, val: any) => acc + (val.efetivo_proprio || 0) + (val.efetivo_terceiro || 0), 0);
  const mediaEfetivo = rdos?.length ? Math.round(totalEfetivo / rdos.length) : 0;

  // Estatísticas de Clima (Fase 9)
  const climaStats = (rdos || []).reduce((acc: any, curr: any) => {
    const key = curr.clima || '☀️ Sol';
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  const diasDesvio = (rdos || []).filter((r: any) => r.desvio_clima === true).length;

  return {
    mediaEfetivo,
    totalRDOs: rdos?.length || 0,
    history: rdos?.map((r:any) => ({ date: r.data, value: (r.efetivo_proprio || 0) + (r.efetivo_terceiro || 0) })) || [],
    climaStats,
    diasDesvio,
    taxaImpacto: rdos?.length ? Math.round((diasDesvio / rdos.length) * 100) : 0
  };
}

// parseMoney agora vem de @/lib/utils/parse-items (importado acima)

function calculateSCurveFromData(ordensRaw: any[], year: number, month?: number) {
  if (!ordensRaw || ordensRaw.length === 0) return [];

  const ordens = ordensRaw.map((os: any) => ({
    date: new Date(os.created_at),
    valor: parseMoney(os.valor),
    isFinalizada: os.status?.toLowerCase() === 'finalizada'
  }));

  // Definir o range temporal baseado no filtro
  let startDate: Date;
  let endDate: Date;

  if (month !== undefined) {
    startDate = new Date(year, month, 1);
    endDate = new Date(year, month + 1, 0);
  } else {
    startDate = new Date(year, 0, 1);
    endDate = new Date(year + 1, 0, 0);
  }

  // Se o período for futuro, ajustar para "hoje" ou retornar vazio
  const now = new Date();
  if (startDate > now) return [];
  if (endDate > now) endDate = now;

  // Criar 8 pontos de amostragem no tempo
  const interval = (endDate.getTime() - startDate.getTime()) / 7;
  const points = [];
  for (let i = 0; i < 8; i++) {
    points.push({
      date: new Date(startDate.getTime() + (i * interval)),
      name: month !== undefined ? `Semana ${i + 1}` : `Mês ${Math.floor(i * 1.7) + 1}` // Ajuste visual de label
    });
  }

  return points.map(point => {
    let totalRealizedValue = 0;
    ordens.forEach((os: any) => {
      if (os.date <= point.date && os.isFinalizada) {
        totalRealizedValue += os.valor;
      }
    });

    return {
      name: point.name,
      previsto: totalRealizedValue * 1.15,
      valorAcumulado: totalRealizedValue
    };
  });
}

function calculateScopeDistributionFromData(checklists: any[]) {
  const rawScopes = (checklists || []).map(c => (c.tipo_escopo || 'OUTROS').toUpperCase());
  const uniqueScopes = [...new Set(rawScopes)];
  
  return uniqueScopes.map(scope => ({
    name: scope,
    value: rawScopes.filter(s => s === scope).length
  }));
}

function calculateFinancialComparison(osData: any[]) {
  const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  
  // Agrupar por mês do ano corrente
  const results = months.map((name, i) => {
    const monthOS = osData.filter(os => new Date(os.created_at).getMonth() === i);
    const total = monthOS.reduce((acc, os) => acc + parseMoney(os.valor), 0);
    
    // Simulação de planejado (15% acima do realizado para visualização)
    return {
      name,
      realizado: total,
      planejado: total > 0 ? total * 1.15 : 0
    };
  });
  
  return results;
}

function calculateExecutionPerformance(osData: any[]) {
  // Apenas OS finalizadas entram no cálculo de performance histórica
  const finalizedOS = osData.filter(os => 
    os.status?.toLowerCase() === 'finalizada' && 
    os.data_abertura && 
    os.data_conclusao
  );

  const performanceList = finalizedOS.map(os => {
    const start = new Date(os.data_abertura);
    const end = new Date(os.data_conclusao);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    let isWithinDeadline = true;
    if (os.prazo_estimado) {
      const deadline = new Date(os.prazo_estimado);
      isWithinDeadline = end <= deadline;
    }

    return {
      id: os.id,
      numero_os: os.numero_os,
      imovel: os.complemento || 'N/A',
      dias: diffDays,
      status: isWithinDeadline ? 'No Prazo' : 'Em Atraso',
      isWithinDeadline
    };
  });

  // Calcular média global
  const totalDays = performanceList.reduce((acc, curr) => acc + curr.dias, 0);
  const avgDays = performanceList.length > 0 ? Math.round(totalDays / performanceList.length) : 0;

  return {
    avgDays,
    items: performanceList.sort((a, b) => b.dias - a.dias).slice(0, 10) // Top 10 mais demoradas
  };
}
