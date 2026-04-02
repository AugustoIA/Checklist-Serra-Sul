'use client';

import * as XLSX from 'xlsx';

/**
 * EXPORT CHECKLISTS TO EXCEL
 */
export const exportChecklistsToExcel = (data: any[]) => {
  if (!data || data.length === 0) return;

  // 1. Prepare data rows
  const rows = data.map(cl => {
    // Basic counting of conform items from itens_json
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

  // 2. Create worksheet
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Checklists");

  // 3. Style (Basic column widths)
  const wscols = [
    {wch: 10}, {wch: 15}, {wch: 15}, {wch: 35}, {wch: 15}, {wch: 20}, {wch: 15}, {wch: 15}, {wch: 20}, {wch: 50}
  ];
  worksheet['!cols'] = wscols;

  // 4. Download
  XLSX.writeFile(workbook, `Relatorio_Checklists_${new Date().toISOString().split('T')[0]}.xlsx`);
};

/**
 * EXPORT ORDERS OF SERVICE (OS) TO EXCEL
 */
export const exportOSToExcel = (data: any[]) => {
  if (!data || data.length === 0) return;

  const rows = data.map(os => {
    // Calculate progress from items
    let items = os.itens_servico || [];
    if (typeof items === 'string') {
        try { items = JSON.parse(items); } catch { items = []; }
    }
    const total = Array.isArray(items) ? items.length : 0;
    const completed = Array.isArray(items) ? items.filter((i: any) => i.concluido).length : 0;
    const progress = total > 0 ? Math.round((completed / total) * 100) : 0;

    // Properties list
    const properties = Array.isArray(os.complemento) ? os.complemento.join(', ') : os.complemento;
    
    // Linked Checklists (could be in checklist_vinculado or checklistNum in items)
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
      // Caso não tenha itens, adiciona apenas o cabeçalho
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
