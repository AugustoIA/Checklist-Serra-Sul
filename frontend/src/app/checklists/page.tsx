'use client';

import React, { useState, useMemo, useRef } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useChecklists } from '@/hooks/useChecklists';
import { useOrders } from '@/hooks/useOS';
import {
  ClipboardCheck,
  Search,
  Plus,
  ChevronRight,
  AlertCircle,
  ShieldCheck,
  Activity,
  History,
  Pencil,
  Printer,
  UploadCloud,
} from 'lucide-react';
import { useSandbox } from '@/context/SandboxContext';
import Link from 'next/link';
import { generateChecklistPDF } from '@/lib/utils/pdf.utils';
import { Skeleton } from '@/components/ui/Skeleton';
import { PremiumCSVImporter } from '@/components/ui/PremiumCSVImporter';
import { importChecklistsBatch } from '@/app/actions/checklist.actions';

export default function ChecklistsPage() {
  const { isSandbox } = useSandbox();
  const now = new Date();

  const parseBrazilianDate = (dateStr: string) => {
    if (!dateStr || typeof dateStr !== 'string') return null;
    const parts = dateStr.split('/');
    if (parts.length === 3) {
      const d = new Date(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0]));
      return isNaN(d.getTime()) ? null : d;
    }
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? null : d;
  };

  const { data, isLoading } = useChecklists();
  const { data: allOSs } = useOrders();
  const [searchTerm, setSearchTerm] = useState('');
  const [isImporterOpen, setIsImporterOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'Todos' | 'Pendente' | 'Vinculado' | 'Alerta'>('Todos');
  const [periodFilter, setPeriodFilter] = useState<'Semana' | 'Mês' | 'Ano' | 'Tudo'>('Tudo');
  const [selectedYear] = useState<number>(new Date().getFullYear());
  const [selectedMonth] = useState<number>(new Date().getMonth());
  const parentElementRef = useRef<HTMLDivElement>(null);

  const linkedOSMap = useMemo(() => {
    if (!data || !allOSs) return {};
    const map: Record<string, any> = {};

    // Pre-process each OS: extract all CK-timestamps and addresses it covers
    const processedOSs = allOSs
      .filter(os => os.status !== 'finalizada')
      .map(os => {
        // 1. CK-[timestamp] links from checklist_vinculado field
        const ckIds = new Set<string>(
          (os.checklist_vinculado || '').split(',')
            .map((s: string) => s.trim())
            .filter(Boolean)
        );

        // 2. Address-based links from rateio_imoveis JSON array
        let addresses = new Set<string>();
        if (Array.isArray(os.rateio_imoveis)) {
          os.rateio_imoveis.forEach((r: any) => {
            const addr = r.complemento || r.Complemento;
            if (addr) addresses.add(addr.trim().toLowerCase());
          });
        }
        // Also try direct complemento if it's not a "Múltiplos Locais" summary
        if (os.complemento && !os.complemento.toLowerCase().includes('múltiplos')) {
          addresses.add(os.complemento.trim().toLowerCase());
        }

        // 3. Checklist numbers from itens_servico JSON items
        let items = os.itens_servico;
        if (typeof items === 'string' && items.length > 2) { try { items = JSON.parse(items); } catch { items = []; } }
        const linkedNums = new Set<string>(
          (Array.isArray(items) ? items : [])
            .map((i: any) => i.checklistNum)
            .filter(Boolean)
        );

        return { ...os, ckIds, addresses, linkedNums };
      });

    data.forEach(cl => {
      // Convert checklist created_at to CK-[timestamp] format for matching
      const clTimestamp = cl.created_at ? new Date(cl.created_at).getTime() : null;
      const clCkId = clTimestamp ? `CK-${clTimestamp}` : null;
      const clNum = cl.num_checklist;
      const clAddr = cl.complemento?.trim().toLowerCase();

      const found = processedOSs.find(os => {
        // Priority 1: Direct CK-timestamp match (most reliable)
        if (clCkId && os.ckIds.has(clCkId)) return true;

        // Priority 2: Checklist number in itens_servico
        if (clNum && os.linkedNums.has(clNum)) return true;

        // Priority 3: Address match
        if (clAddr && os.addresses.has(clAddr)) return true;

        return false;
      });

      if (found) map[cl.id] = found;
    });

    return map;
  }, [data, allOSs]);

  const { filteredData, stats } = useMemo(() => {
    if (!data) return { filteredData: [], stats: { total: 0, vinculados: 0, alertas: 0 } };
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const filtered = data.filter(cl => {
      const clDate = parseBrazilianDate(cl.data_inspecao) || new Date(cl.created_at);
      if (periodFilter === 'Semana' && clDate < oneWeekAgo) return false;
      if (periodFilter === 'Mês' && (clDate.getMonth() !== selectedMonth || clDate.getFullYear() !== selectedYear)) return false;
      const matchesSearch = cl.num_checklist?.toLowerCase().includes(searchTerm.toLowerCase()) || cl.complemento?.toLowerCase().includes(searchTerm.toLowerCase());
      if (!matchesSearch) return false;
      const isLinked = !!linkedOSMap[cl.id];
      if (statusFilter === 'Pendente') return !isLinked;
      if (statusFilter === 'Vinculado') return isLinked;
      if (statusFilter === 'Alerta') return !isLinked && (now.getTime() - clDate.getTime()) / (1000 * 60 * 60 * 24) > 7;
      return true;
    });
    const statsResult = data.reduce((acc, cl) => {
      acc.total++;
      if (linkedOSMap[cl.id]) acc.vinculados++;
      else if ((now.getTime() - (parseBrazilianDate(cl.data_inspecao)?.getTime() || new Date(cl.created_at).getTime())) / (1000 * 60 * 60 * 24) > 7) acc.alertas++;
      return acc;
    }, { total: 0, vinculados: 0, alertas: 0 });
    return { filteredData: filtered, stats: statsResult };
  }, [data, searchTerm, statusFilter, periodFilter, selectedYear, selectedMonth, linkedOSMap]);

  const rowVirtualizer = useVirtualizer({
    count: filteredData?.length || 0,
    getScrollElement: () => parentElementRef.current,
    estimateSize: () => 56,
    overscan: 10,
  });

  const handleImportCSVBatch = async (data: any[], updateProgress: (p: number) => void) => {
    const sanitizedData = data.slice(0, 500).map(row => ({
      num_checklist: row.num_checklist || row.Identificação || 'CL-N/A',
      complemento: row.complemento || row.Localização || 'N/A',
      data_inspecao: row.data_inspecao || new Date().toISOString(),
      itens_json: {}
    }));
    try {
      const result = await importChecklistsBatch(sanitizedData);
      updateProgress(100);
      return result.success;
    } catch { return false; }
  };

  if (isLoading) return (
    <div className="space-y-4 max-w-7xl mx-auto p-4">
      <Skeleton className="h-16 w-full rounded-2xl" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-2xl" />)}
      </div>
      <Skeleton className="h-96 w-full rounded-2xl" />
    </div>
  );

  return (
    <div className="space-y-4 max-w-7xl mx-auto pb-24 animate-in fade-in duration-500">

      {/* HEADER */}
      <div className="page-header">
        <div className="space-y-1">
          <h1 className="text-[17px] font-bold text-gray-900 tracking-tight flex items-center gap-2.5">
            <ClipboardCheck className="w-5 h-5 text-[#10B981]" />
            Inspeções Técnicas
            {isSandbox && (
              <span className="text-[11px] font-bold bg-rose-100 text-rose-600 px-2 py-0.5 rounded-full">
                Simulação
              </span>
            )}
          </h1>
          <p className="text-[12px] font-medium text-[#8E8E93]">Registros de conformidade e acompanhamento de campo</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsImporterOpen(true)}
            className="btn-secondary text-[12px] px-3 py-2"
          >
            <UploadCloud className="w-4 h-4" />
            Importar
          </button>
          <Link href="/checklists/novo" className="btn-primary text-[12px] px-4 py-2">
            <Plus className="w-4 h-4" />
            Nova Inspeção
          </Link>
        </div>
      </div>

      {/* STATS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Total',       value: stats.total,     icon: History,       iconBg: 'bg-gray-100',     iconColor: 'text-gray-500' },
          { label: 'Vinculadas',  value: stats.vinculados, icon: ShieldCheck,   iconBg: 'bg-emerald-100',  iconColor: 'text-emerald-600' },
          { label: 'Alertas 7d', value: stats.alertas,   icon: AlertCircle,   iconBg: 'bg-red-100',      iconColor: 'text-red-500' },
          { label: 'Período',     value: periodFilter,    icon: Activity,      iconBg: 'bg-blue-100',     iconColor: 'text-blue-600' },
        ].map((s, i) => (
          <div key={i} className="stat-card">
            <div className={`stat-card-icon ${s.iconBg}`}>
              <s.icon className={`w-4 h-4 ${s.iconColor}`} />
            </div>
            <div>
              <p className="text-[11px] font-bold text-[#8E8E93] uppercase tracking-wider leading-none mb-1">{s.label}</p>
              <p className="text-[18px] font-bold text-gray-900 tabular-nums leading-none">{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* FILTROS */}
      <div className="flex flex-col md:flex-row gap-2.5">
        {/* Segmented Control de Status */}
        <div className="segment-control">
          {(['Todos', 'Pendente', 'Vinculado', 'Alerta'] as const).map(f => (
            <button
              key={f}
              onClick={() => setStatusFilter(f)}
              className={statusFilter === f ? 'segment-btn-active' : 'segment-btn'}
            >
              {f}
            </button>
          ))}
        </div>

        {/* Período */}
        <div className="segment-control">
          {(['Semana', 'Mês', 'Ano', 'Tudo'] as const).map(f => (
            <button
              key={f}
              onClick={() => setPeriodFilter(f)}
              className={periodFilter === f ? 'segment-btn-active' : 'segment-btn'}
            >
              {f}
            </button>
          ))}
        </div>

        {/* Busca */}
        <div className="flex-1 relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8E8E93]" />
          <input
            className="input pl-10 py-2"
            placeholder="Buscar por endereço ou número..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* ─── WIDGET: CHECKLISTS PENDENTES (Carrossel Horizontal) ─── */}
      {(() => {
        const pendentes = filteredData.filter(cl => !linkedOSMap[cl.id]);
        if (pendentes.length === 0) return null;
        return (
          <div className="bg-white border border-gray-200/60 rounded-2xl shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100">
              <div className="flex items-center gap-2.5">
                <div className="w-2 h-2 rounded-full bg-[#ECB11F] animate-pulse" />
                <span className="text-[13px] font-bold text-gray-900">Aguardando O.S.</span>
                <span className="text-[11px] font-bold text-[#ECB11F] bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                  {pendentes.length} inspeções
                </span>
              </div>
              <div className="flex items-center gap-1 text-[11px] text-[#8E8E93] font-medium">
                <span>scroll</span>
                <ChevronRight className="w-3 h-3" />
              </div>
            </div>
            <div className="overflow-x-auto no-scrollbar py-3 px-4">
              <div className="flex gap-3 w-max">
                {pendentes.map((cl) => {
                  const clDate = parseBrazilianDate(cl.data_inspecao) || new Date(cl.created_at);
                  const diasAtraso = Math.floor((now.getTime() - clDate.getTime()) / (1000 * 60 * 60 * 24));
                  const isUrgente = diasAtraso > 7;
                  return (
                    <Link
                      key={cl.id}
                      href={`/checklists/${cl.id}`}
                      className={`flex flex-col gap-1.5 min-w-[140px] p-3 rounded-xl border transition-all hover:shadow-sm active:scale-[0.98] ${
                        isUrgente
                          ? 'bg-amber-50 border-amber-200 hover:border-amber-400'
                          : 'bg-[#F2F2F7] border-gray-200 hover:border-[#007E7A]'
                      }`}
                    >
                      <p className="text-[11px] font-bold text-[#919191] uppercase tracking-wide leading-none">
                        {cl.num_checklist}
                      </p>
                      <p className="text-[12px] font-bold text-gray-900 leading-tight line-clamp-2">
                        {cl.complemento || 'Sem endereço'}
                      </p>
                      <div className="flex items-center justify-between mt-1">
                        <span className="text-[10px] text-[#8E8E93] font-medium">
                          {clDate.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}
                        </span>
                        {isUrgente && (
                          <span className="text-[9px] font-bold text-amber-600 bg-amber-100 px-1.5 py-0.5 rounded-full">
                            {diasAtraso}d
                          </span>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })()}

      {/* TABELA */}
      <div className="bg-white border border-gray-200/60 rounded-2xl shadow-sm overflow-hidden">
        <div ref={parentElementRef} className="overflow-x-auto max-h-[580px] overflow-y-auto no-scrollbar">
          <table className="table-technical">
            <thead className="sticky top-0 z-20">
              <tr>
                <th className="px-5 text-left">Nº / Fiscal</th>
                <th className="px-5 text-left">Endereço</th>
                <th className="px-5">Modelo</th>
                <th className="px-5">O.S. Vinculada</th>
                <th className="px-5 text-right">Ações</th>
              </tr>
            </thead>
            <tbody>
              {rowVirtualizer.getVirtualItems().length > 0 && (
                <tr><td style={{ height: `${rowVirtualizer.getVirtualItems()[0]?.start || 0}px` }} colSpan={5} /></tr>
              )}
              {rowVirtualizer.getVirtualItems().map((vRow) => {
                const cl = filteredData[vRow.index];
                const linkedOS = linkedOSMap[cl.id];
                const clDate = parseBrazilianDate(cl.data_inspecao) || new Date(cl.created_at);
                return (
                  <tr key={cl.id} data-index={vRow.index} ref={rowVirtualizer.measureElement}>
                    <td className="px-5 py-3.5">
                      <p className="text-[13px] font-bold text-gray-900 leading-none">{cl.num_checklist}</p>
                      <p className="text-[11px] text-[#8E8E93] mt-1 font-medium">{cl.fiscal || 'Fiscal SST'}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="text-[13px] font-semibold text-gray-800 leading-none">{cl.complemento}</p>
                      <p className="text-[11px] text-[#8E8E93] mt-1">{clDate.toLocaleDateString('pt-BR')}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="badge-gray text-[11px]">{cl.modelo || 'N/D'}</span>
                    </td>
                    <td className="px-5 py-3.5">
                      {linkedOS ? (
                        <Link href={`/os/${linkedOS.id}`} className="badge-green hover:opacity-80 transition-opacity">
                          <ShieldCheck className="w-3 h-3" /> {linkedOS.num_os}
                        </Link>
                      ) : (
                        <span className="text-[#8E8E93] text-[12px] font-medium">Pendente</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => generateChecklistPDF(cl, { withValues: false })}
                          className="p-2 text-[#8E8E93] hover:text-gray-900 hover:bg-gray-100 rounded-xl transition-all"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                        <Link href={`/checklists/${cl.id}/editar`} className="p-2 text-[#8E8E93] hover:text-[#10B981] hover:bg-emerald-50 rounded-xl transition-all">
                          <Pencil className="w-4 h-4" />
                        </Link>
                        <Link href={`/checklists/${cl.id}`} className="p-2 text-[#8E8E93] hover:text-gray-900 hover:bg-gray-100 rounded-xl transition-all">
                          <ChevronRight className="w-4 h-4" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {rowVirtualizer.getVirtualItems().length > 0 && (
                <tr><td style={{ height: `${rowVirtualizer.getTotalSize() - (rowVirtualizer.getVirtualItems()[rowVirtualizer.getVirtualItems().length - 1]?.end || 0)}px` }} colSpan={5} /></tr>
              )}
              {filteredData.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-16 text-center">
                    <ClipboardCheck className="w-10 h-10 mx-auto text-gray-200 mb-3" />
                    <p className="text-[13px] font-medium text-[#8E8E93]">Nenhuma inspeção encontrada</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <PremiumCSVImporter
        isOpen={isImporterOpen}
        onClose={() => setIsImporterOpen(false)}
        onImport={handleImportCSVBatch}
        title="Importar Checklists"
        expectedHeaders={['num_checklist']}
      />
    </div>
  );
}
