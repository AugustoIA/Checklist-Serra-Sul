'use client';

import * as XLSX from 'xlsx';

/**
 * EXPORT CHECKLISTS TO EXCEL
 */
export const exportChecklistsToExcel = (data: any[]) => {
  if (!data || data.length === 0) return;

  const rows = data.map(cl => {
    let items = cl.itens_json || [];
    if (typeof items === 'string') {
      try { items = JSON.parse(items); } catch { items = []; }
    }
    
    const totalItens = Array.isArray(items) ? items.length : 0;
    const itensConformes = Array.isArray(items) ? items.filter((i: any) => i.status === 'Conforme').length : 0;
    const progressText = totalItens > 0 ? `${itensConformes}/${totalItens} (${Math.round((itensConformes/totalItens)*100)}%)` : '0/0';

    return {
      'ID': cl.id,
      'Número': cl.num_checklist,
      'Site': cl.site || 'Serra Sul',
      'Localidade': cl.complemento,
      'Modelo': cl.modelo || 'Outros',
      'Fiscal': cl.fiscal || 'Não informado',
      'Data Inspeção': cl.data_inspecao || '---',
      'Data Criação': new Date(cl.created_at).toLocaleDateString(),
      'Conformidade': progressText,
      'Observações': cl.observacoes || ''
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Checklists");

  const wscols = [
    {wch: 10}, {wch: 15}, {wch: 15}, {wch: 35}, {wch: 15}, {wch: 20}, {wch: 15}, {wch: 15}, {wch: 20}, {wch: 50}
  ];
  worksheet['!cols'] = wscols;

  XLSX.writeFile(workbook, `Relatorio_Checklists_${new Date().toISOString().split('T')[0]}.xlsx`);
};

/**
 * EXPORT DASHBOARD GERENCIAL COMPLETO
 * Workbook com 4 abas pré-configuradas para análise e Tabela Dinâmica no Excel.
 * Cruza dados de OS + Checklists + Imóveis.
 */
export const exportDashboardToExcel = (osList: any[], checklists: any[]) => {
  if ((!osList || osList.length === 0) && (!checklists || checklists.length === 0)) return;

  const workbook = XLSX.utils.book_new();
  const now = new Date();
  const today = now.toLocaleDateString('pt-BR');

  // ─── HELPERS ───────────────────────────────────────────────
  const parseItems = (raw: any): any[] => {
    if (Array.isArray(raw)) return raw;
    if (raw && typeof raw === 'object') return [];   // plain object, not array
    if (typeof raw === 'string' && raw.length > 2) {
      try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];  // guard: only accept arrays
      } catch { return []; }
    }
    return [];
  };

  const safePct = (done: number, total: number) =>
    total > 0 ? Math.round((done / total) * 100) : 0;

  // Map: CK-timestamp -> checklist (primary linkage mechanism)
  const ckTimestampMap = new Map<string, any>();
  (checklists || []).forEach(cl => {
    if (cl.created_at) {
      ckTimestampMap.set(`CK-${new Date(cl.created_at).getTime()}`, cl);
    }
  });

  // Map: complemento lowercased -> list of checklists (address fallback)
  const ckAddrMap = new Map<string, any[]>();
  (checklists || []).forEach(cl => {
    const addr = cl.complemento?.trim().toLowerCase();
    if (addr) {
      const existing = ckAddrMap.get(addr) || [];
      ckAddrMap.set(addr, [...existing, cl]);
    }
  });

  const getLinkedChecklists = (os: any): any[] => {
    const linked: any[] = [];
    const seen = new Set<string>();
    const add = (cl: any) => {
      if (cl && !seen.has(String(cl.id))) {
        seen.add(String(cl.id));
        linked.push(cl);
      }
    };
    // Via CK-timestamp
    if (os.checklist_vinculado) {
      os.checklist_vinculado.split(',').map((s: string) => s.trim()).filter(Boolean).forEach((ckId: string) => {
        add(ckTimestampMap.get(ckId));
      });
    }
    // Via rateio_imoveis address
    if (Array.isArray(os.rateio_imoveis)) {
      os.rateio_imoveis.forEach((r: any) => {
        const addr = (r.complemento || r.Complemento || '').trim().toLowerCase();
        if (addr) (ckAddrMap.get(addr) || []).forEach(add);
      });
    }
    // Via direct complemento (single property)
    if (os.complemento && !os.complemento.toLowerCase().includes('múltiplos')) {
      (ckAddrMap.get(os.complemento.trim().toLowerCase()) || []).forEach(add);
    }
    return linked;
  };

  // ─── ABA 1: DASHBOARD POR IMÓVEL ─────────────────────────────
  const dashboardRows: any[] = [];

  (osList || []).forEach(os => {
    const osItems = parseItems(os.itens_servico);
    const osDone = osItems.filter((i: any) => i.concluido).length;
    const osProgress = os.progresso_fisico || safePct(osDone, osItems.length);
    const linkedCks = getLinkedChecklists(os);

    const imoveis: string[] = Array.isArray(os.rateio_imoveis) && os.rateio_imoveis.length > 0
      ? os.rateio_imoveis.map((r: any) => r.complemento || r.Complemento || '').filter(Boolean)
      : [os.complemento || '---'];

    imoveis.forEach(imovel => {
      const imovelCks = linkedCks.filter(cl =>
        cl.complemento?.trim().toLowerCase() === imovel.trim().toLowerCase()
      );
      const lastCk = imovelCks.sort((a: any, b: any) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      )[0];

      let ckConformes = 0, ckNaoConformes = 0, ckTotal = 0;
      if (lastCk) {
        const ckItems = parseItems(lastCk.itens_json);
        ckTotal = ckItems.length;
        ckConformes = ckItems.filter((i: any) => i.status === 'Conforme').length;
        ckNaoConformes = ckItems.filter((i: any) => i.status === 'Não Conforme').length;
      }

      dashboardRows.push({
        'EXPORTADO EM': today,
        'NÚMERO O.S.': os.num_os || os.numero_os || '---',
        'STATUS O.S.': os.status === 'andamento' ? 'EM EXECUÇÃO' : os.status === 'finalizada' ? 'FINALIZADA' : 'PENDENTE',
        'EMPRESA EXECUTANTE': os.empresa || '---',
        'IMÓVEL / COMPLEMENTO': imovel,
        'ESCOPO SERVIÇO': os.escopo || os.tipo_escopo || '---',
        'PRAZO O.S.': os.prazo_estimado ? new Date(os.prazo_estimado).toLocaleDateString('pt-BR') : '---',
        'VALOR O.S. (R$)': os.valor || 0,
        'AVANÇO FÍSICO (%)': osProgress,
        'CHECKLISTS VINCULADOS': imovelCks.length,
        'ÚLTIMO CHECKLIST Nº': lastCk?.num_checklist || 'Pendente',
        'DATA ÚLTIMA INSPEÇÃO': lastCk ? new Date(lastCk.created_at).toLocaleDateString('pt-BR') : '---',
        'FISCAL': lastCk?.fiscal || '---',
        'MODELO IMÓVEL': lastCk?.modelo || '---',
        'CONFORMIDADE (%)': safePct(ckConformes, ckTotal),
        'ITENS CONFORMES': ckConformes,
        'ITENS NÃO CONFORMES': ckNaoConformes,
        'TOTAL ITENS': ckTotal,
        'OBSERVAÇÕES': lastCk?.observacoes || '---',
      });
    });
  });

  // Checklists sem OS vinculada
  const linkedTimestamps = new Set<string>();
  (osList || []).forEach(os => {
    if (os.checklist_vinculado) {
      os.checklist_vinculado.split(',').map((s: string) => s.trim()).filter(Boolean)
        .forEach((id: string) => linkedTimestamps.add(id));
    }
  });

  (checklists || []).filter(cl => {
    const ts = cl.created_at ? `CK-${new Date(cl.created_at).getTime()}` : null;
    return !ts || !linkedTimestamps.has(ts);
  }).forEach(cl => {
    const ckItems = parseItems(cl.itens_json);
    const ckTotal = ckItems.length;
    const ckConformes = ckItems.filter((i: any) => i.status === 'Conforme').length;
    const ckNaoConformes = ckItems.filter((i: any) => i.status === 'Não Conforme').length;
    dashboardRows.push({
      'EXPORTADO EM': today,
      'NÚMERO O.S.': 'SEM O.S.',
      'STATUS O.S.': 'AGUARDANDO O.S.',
      'EMPRESA EXECUTANTE': '---',
      'IMÓVEL / COMPLEMENTO': cl.complemento || '---',
      'ESCOPO SERVIÇO': '---',
      'PRAZO O.S.': '---',
      'VALOR O.S. (R$)': 0,
      'AVANÇO FÍSICO (%)': 0,
      'CHECKLISTS VINCULADOS': 1,
      'ÚLTIMO CHECKLIST Nº': cl.num_checklist,
      'DATA ÚLTIMA INSPEÇÃO': new Date(cl.created_at).toLocaleDateString('pt-BR'),
      'FISCAL': cl.fiscal || '---',
      'MODELO IMÓVEL': cl.modelo || '---',
      'CONFORMIDADE (%)': safePct(ckConformes, ckTotal),
      'ITENS CONFORMES': ckConformes,
      'ITENS NÃO CONFORMES': ckNaoConformes,
      'TOTAL ITENS': ckTotal,
      'OBSERVAÇÕES': cl.observacoes || '---',
    });
  });

  const ws1 = XLSX.utils.json_to_sheet(dashboardRows);
  ws1['!cols'] = [
    {wch:12},{wch:14},{wch:14},{wch:25},{wch:25},{wch:28},{wch:12},
    {wch:14},{wch:16},{wch:20},{wch:20},{wch:20},{wch:20},{wch:15},
    {wch:16},{wch:14},{wch:18},{wch:12},{wch:40}
  ];
  XLSX.utils.book_append_sheet(workbook, ws1, 'Dashboard Imoveis');

  // ─── ABA 2: ORDENS DE SERVIÇO ─────────────────────────────────
  const osRows = (osList || []).map(os => {
    const items = parseItems(os.itens_servico);
    const done = items.filter((i: any) => i.concluido).length;
    const linkedCks = getLinkedChecklists(os);
    const imoveis = Array.isArray(os.rateio_imoveis) && os.rateio_imoveis.length > 0
      ? os.rateio_imoveis.map((r: any) => r.complemento || r.Complemento || '').filter(Boolean).join(' | ')
      : (os.complemento || '---');

    return {
      'NÚMERO O.S.': os.num_os || os.numero_os,
      'STATUS': os.status === 'andamento' ? 'EM EXECUÇÃO' : os.status === 'finalizada' ? 'FINALIZADA' : 'PENDENTE',
      'EMPRESA': os.empresa || '---',
      'IMÓVEIS VINCULADOS': imoveis,
      'QTD IMÓVEIS': Array.isArray(os.rateio_imoveis) ? os.rateio_imoveis.length : 1,
      'QTD CHECKLISTS': linkedCks.length,
      'Nºs CHECKLISTS': linkedCks.map((c: any) => c.num_checklist).join(', ') || '---',
      'ESCOPO': os.escopo || os.tipo_escopo || '---',
      'DATA ABERTURA': os.data_abertura ? new Date(os.data_abertura).toLocaleDateString('pt-BR') : '---',
      'PRAZO': os.prazo_estimado ? new Date(os.prazo_estimado).toLocaleDateString('pt-BR') : '---',
      'VALOR (R$)': os.valor || 0,
      'AVANÇO FÍSICO (%)': os.progresso_fisico || safePct(done, items.length),
      'SERVIÇOS CONCLUÍDOS': done,
      'TOTAL SERVIÇOS': items.length,
    };
  });

  const ws2 = XLSX.utils.json_to_sheet(osRows);
  ws2['!cols'] = [
    {wch:14},{wch:14},{wch:25},{wch:45},{wch:12},{wch:14},{wch:35},
    {wch:30},{wch:14},{wch:14},{wch:14},{wch:16},{wch:18},{wch:14}
  ];
  XLSX.utils.book_append_sheet(workbook, ws2, 'Ordens de Servico');

  // ─── ABA 3: CHECKLISTS ────────────────────────────────────────
  const ckRows = (checklists || []).map(cl => {
    const items = parseItems(cl.itens_json);
    const total = items.length;
    const conformes = items.filter((i: any) => i.status === 'Conforme').length;
    const nao_conformes = items.filter((i: any) => i.status === 'Não Conforme').length;
    const ckId = cl.created_at ? `CK-${new Date(cl.created_at).getTime()}` : null;
    const osVinculada = (osList || []).find(os => ckId && (os.checklist_vinculado || '').includes(ckId));

    return {
      'CHECKLIST Nº': cl.num_checklist,
      'IMÓVEL': cl.complemento || '---',
      'MODELO': cl.modelo || '---',
      'FISCAL': cl.fiscal || '---',
      'DATA INSPEÇÃO': cl.data_inspecao || new Date(cl.created_at).toLocaleDateString('pt-BR'),
      'O.S. VINCULADA': osVinculada?.num_os || osVinculada?.numero_os || 'SEM O.S.',
      'CONFORMIDADE (%)': safePct(conformes, total),
      'CONFORMES': conformes,
      'NÃO CONFORMES': nao_conformes,
      'TOTAL ITENS': total,
      'OBSERVAÇÕES': cl.observacoes || '---',
    };
  });

  const ws3 = XLSX.utils.json_to_sheet(ckRows);
  ws3['!cols'] = [
    {wch:16},{wch:28},{wch:15},{wch:20},{wch:14},{wch:16},
    {wch:16},{wch:12},{wch:14},{wch:12},{wch:50}
  ];
  XLSX.utils.book_append_sheet(workbook, ws3, 'Checklists');

  // ─── ABA 4: ITENS GRANULARES ──────────────────────────────────
  const itemRows: any[] = [];
  (checklists || []).forEach(cl => {
    const items = parseItems(cl.itens_json);
    const ckId = cl.created_at ? `CK-${new Date(cl.created_at).getTime()}` : null;
    const osVinculada = (osList || []).find(os => ckId && (os.checklist_vinculado || '').includes(ckId));

    if (items.length === 0) {
      itemRows.push({
        'CHECKLIST Nº': cl.num_checklist,
        'IMÓVEL': cl.complemento || '---',
        'O.S.': osVinculada?.num_os || 'SEM O.S.',
        'ITEM Nº': '---',
        'DESCRIÇÃO ITEM': 'Nenhum item registrado',
        'STATUS ITEM': '---',
        'OBSERVAÇÃO': '---',
      });
    } else {
      items.forEach((item: any, idx: number) => {
        itemRows.push({
          'CHECKLIST Nº': cl.num_checklist,
          'IMÓVEL': cl.complemento || '---',
          'O.S.': osVinculada?.num_os || 'SEM O.S.',
          'ITEM Nº': idx + 1,
          'DESCRIÇÃO ITEM': item.descricao || item.label || item.name || `Item ${idx + 1}`,
          'STATUS ITEM': item.status || (item.concluido ? 'Conforme' : 'Pendente'),
          'OBSERVAÇÃO': item.observacao || item.obs || '---',
        });
      });
    }
  });

  const ws4 = XLSX.utils.json_to_sheet(itemRows);
  ws4['!cols'] = [
    {wch:16},{wch:28},{wch:14},{wch:8},{wch:55},{wch:18},{wch:50}
  ];
  XLSX.utils.book_append_sheet(workbook, ws4, 'Itens Checklist');

  XLSX.writeFile(workbook, `Dashboard_SerraReSul_${now.toISOString().split('T')[0]}.xlsx`);
};

/**
 * EXPORT ORDERS OF SERVICE (OS) TO EXCEL — legado, mantido para compatibilidade
 */
export const exportOSToExcel = (data: any[]) => {
  if (!data || data.length === 0) return;

  const rows = data.map(os => {
    let items = os.itens_servico || [];
    if (typeof items === 'string') {
        try { items = JSON.parse(items); } catch { items = []; } 
    }
    const total = Array.isArray(items) ? items.length : 0;
    const completed = Array.isArray(items) ? items.filter((i: any) => i.concluido).length : 0;
    const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
    const properties = Array.isArray(os.complemento) ? os.complemento.join(', ') : os.complemento;
    const linkedCKs = os.checklist_vinculado || '';

    return {
        'Número OS': os.numero_os,
        'Status': (os.status || '').toUpperCase(),
        'Empresa': os.empresa || '---',
        'Cliente': os.cliente || 'Vanessa Porto',
        'Localidades': properties,
        'Checklists Vinculados': linkedCKs,
        'Escopo': os.tipo_escopo || os.escopo || '---',
        'Data Abertura': os.data_abertura ? new Date(os.data_abertura).toLocaleDateString() : '---',
        'Prazo': os.prazo_estimado ? new Date(os.prazo_estimado).toLocaleDateString() : '---',
        'Valor Total (R$)': os.valor || 0,
        'Progresso (%)': progress,
        'ID': os.id
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Ordens de Serviço");

  const wscols = [
    {wch: 15}, {wch: 15}, {wch: 25}, {wch: 25}, {wch: 40}, {wch: 30}, {wch: 30}, {wch: 15}, {wch: 15}, {wch: 15}, {wch: 15}, {wch: 10}
  ];
  worksheet['!cols'] = wscols;

  XLSX.writeFile(workbook, `Relatorio_OS_${new Date().toISOString().split('T')[0]}.xlsx`);
};

/**
 * EXPORTAÇÃO DE INSPEÇÕES ESCOLARES PARA EXCEL
 * Formato: Uma linha por ambiente (item) para detalhamento total.
 */
export const exportSchoolToExcel = (data: any[]) => {
  if (!data || data.length === 0) return;

  const rows: any[] = [];

  data.forEach(ins => {
    const items = ins.items || [];
    
    if (items.length === 0) {
      rows.push({
        'ID Sistema': ins.num_inspeccao,
        'ID SAP': ins.sap_id || '---',
        'Escola': ins.escola_nome,
        'Data Inspeção': new Date(ins.data_inspecao).toLocaleDateString(),
        'Status Geral': ins.status.toUpperCase(),
        'Bloco': '---',
        'Local': '---',
        'Problema': 'Nenhum item registrado',
        'Data Limite': '---',
        'Situação Item': '---',
        'Solução': '---',
        'Data Solução': '---'
      });
    } else {
      items.forEach((item: any) => {
        rows.push({
          'ID Sistema': ins.num_inspeccao,
          'ID SAP': ins.sap_id || '---',
          'Escola': ins.escola_nome,
          'Data Inspeção': new Date(ins.data_inspecao).toLocaleDateString(),
          'Status Geral': ins.status.toUpperCase(),
          'Bloco': item.bloco,
          'Local': item.local,
          'Problema': item.descricao_problema,
          'Data Limite': new Date(item.data_limite).toLocaleDateString(),
          'Situação Item': item.concluido ? 'RESOLVIDO' : 'PENDENTE',
          'Solução': item.descricao_solucao || '---',
          'Data Solução': item.data_solucao ? new Date(item.data_solucao).toLocaleDateString() : '---'
        });
      });
    }
  });

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Inspeções Escolares");

  const wscols = [
    {wch: 15}, {wch: 15}, {wch: 30}, {wch: 15}, {wch: 15}, {wch: 20}, {wch: 25}, {wch: 40}, {wch: 15}, {wch: 15}, {wch: 40}, {wch: 15}
  ];
  worksheet['!cols'] = wscols;

  XLSX.writeFile(workbook, `Relatorio_Escolas_${new Date().toISOString().split('T')[0]}.xlsx`);
};
