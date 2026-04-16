'use client';

import { useRouter } from 'next/navigation';
import React, { useState, useMemo, useRef } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useOrders } from '@/hooks/useOS';
import { useChecklists } from '@/hooks/useChecklists';
import {
  FileText,
  Search,
  Plus,
  ChevronRight,
  Clock,
  Activity,
  ShieldCheck,
  History,
  UploadCloud,
  Inbox,
  Download,
} from 'lucide-react';
import { useSandbox } from '@/context/SandboxContext';
import Link from 'next/link';
import { fetchPendingChecklists } from '@/app/actions/os.actions';
import { useQuery } from '@tanstack/react-query';
import { formatCurrency } from '@/lib/utils/currency';
import { exportOSToExcel, exportDashboardToExcel } from '@/lib/utils/excel.utils';
import { Skeleton } from '@/components/ui/Skeleton';
import { PremiumCSVImporter } from '@/components/ui/PremiumCSVImporter';
import { importOSBatch } from '@/app/actions/os.actions';

export default function OrdersPage() {
  const router = useRouter();
  const { isSandbox } = useSandbox();
  const { data, isLoading } = useOrders();
  const { data: allChecklists } = useChecklists();
  const [searchTerm, setSearchTerm] = useState('');
  const [isImporterOpen, setIsImporterOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'todos' | 'pendente' | 'andamento' | 'finalizada'>('todos');
  const [empresaFilter, setEmpresaFilter] = useState('');
  const parentElementRef = useRef<HTMLDivElement>(null);

  const { data: pendingChecklists } = useQuery({
    queryKey: ['pendingChecklists'],
    queryFn: () => fetchPendingChecklists()
  });

  const [selectedChecklistIds, setSelectedChecklistIds] = useState<string[]>([]);
  const toggleChecklistSelection = (id: string) =>
    setSelectedChecklistIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);

  const handleCreateBulkOS = () => {
    if (selectedChecklistIds.length === 0) return;
    router.push(`/os/novo?checklistIds=${selectedChecklistIds.join(',')}`);
  };

  const filteredData = useMemo(() => {
    if (!data) return [];
    return data.filter(os => {
      const complementoStr = Array.isArray(os.complemento) ? os.complemento.join(', ') : os.complemento;
      const matchSearch = !searchTerm ||
        os.numero_os?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        os.empresa?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        complementoStr?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchStatus = statusFilter === 'todos' || os.status === statusFilter;
      const matchEmpresa = !empresaFilter || os.empresa?.toLowerCase().includes(empresaFilter.toLowerCase());
      return matchSearch && matchStatus && matchEmpresa;
    });
  }, [data, searchTerm, statusFilter, empresaFilter]);

  const rowVirtualizer = useVirtualizer({
    count: filteredData?.length || 0,
    getScrollElement: () => parentElementRef.current,
    estimateSize: () => 60,
    overscan: 10,
  });

  const handleImportOSBatch = async (data: any[], updateProgress: (p: number) => void) => {
    const sanitizedData = data.slice(0, 500).map(row => ({
      numero_os: row.numero_os || row['O.S.'] || 'OS-N/A',
      empresa: row.empresa || 'N/A',
      complemento: row.complemento || 'N/A',
      valor: row.valor ? parseFloat(row.valor) : 0,
      status: 'pendente'
    }));
    try {
      const result = await importOSBatch(sanitizedData);
      updateProgress(100);
      return result.success;
    } catch { return false; }
  };

  const statusLabel = (s: string) => {
    if (s === 'andamento') return 'Em Execução';
    if (s === 'finalizada') return 'Finalizada';
    return 'Pendente';
  };

  const statusColor = (s: string) => {
    if (s === 'andamento') return 'bg-blue-500 animate-pulse';
    if (s === 'finalizada') return 'bg-[#10B981]';
    return 'bg-amber-500';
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
            <FileText className="w-5 h-5 text-[#10B981]" />
            Ordens de Serviço
            {isSandbox && (
              <span className="text-[11px] font-bold bg-rose-100 text-rose-600 px-2 py-0.5 rounded-full">
                Simulação
              </span>
            )}
          </h1>
          <p className="text-[12px] font-medium text-[#8E8E93]">Mobilização de recursos e cronogramas de engenharia</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => exportDashboardToExcel(data || [], allChecklists || [])}
            className="btn-secondary text-[12px] px-3 py-2 group relative"
            title="Baixar Dashboard Excel — 4 abas pré-configuradas: Imóveis, OS, Checklists e Itens"
          >
            <Download className="w-4 h-4 text-emerald-600" />
            <span className="hidden sm:inline">Dashboard XLSX</span>
          </button>
          <button onClick={() => setIsImporterOpen(true)} className="btn-secondary text-[12px] px-3 py-2">
            <UploadCloud className="w-4 h-4" />
            Importar
          </button>
          <Link href="/os/novo" className="btn-primary text-[12px] px-4 py-2">
            <Plus className="w-4 h-4" />
            Nova O.S.
          </Link>
        </div>
      </div>

      {/* STATS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Total',       value: data?.length || 0,                                         iconBg: 'bg-gray-100',     iconColor: 'text-gray-500',     Icon: History },
          { label: 'Pendentes',   value: data?.filter(os => os.status === 'pendente').length || 0,  iconBg: 'bg-amber-100',    iconColor: 'text-amber-600',    Icon: Clock },
          { label: 'Em Execução', value: data?.filter(os => os.status === 'andamento').length || 0, iconBg: 'bg-blue-100',     iconColor: 'text-blue-600',     Icon: Activity },
          { label: 'Finalizadas', value: data?.filter(os => os.status === 'finalizada').length || 0,iconBg: 'bg-emerald-100',  iconColor: 'text-emerald-600',  Icon: ShieldCheck },
        ].map((s, i) => (
          <div key={i} className="stat-card">
            <div className={`stat-card-icon ${s.iconBg}`}>
              <s.Icon className={`w-4 h-4 ${s.iconColor}`} />
            </div>
            <div>
              <p className="text-[11px] font-bold text-[#8E8E93] uppercase tracking-wider leading-none mb-1">{s.label}</p>
              <p className="text-[18px] font-bold text-gray-900 tabular-nums leading-none">{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* FILA DE CHECKLISTS PENDENTES */}
      {(pendingChecklists || []).length > 0 && (
        <div className="bg-white border border-gray-200/60 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-amber-100 rounded-xl">
                <Inbox className="w-4 h-4 text-amber-600" />
              </div>
              <h3 className="text-[14px] font-bold text-gray-900">
                Aguardando O.S.
                <span className="ml-2 text-[12px] font-semibold text-[#8E8E93]">({(pendingChecklists || []).length} inspeções)</span>
              </h3>
            </div>
            {selectedChecklistIds.length > 0 && (
              <button onClick={handleCreateBulkOS} className="btn-primary text-[12px] px-3 py-1.5">
                Criar O.S. em Lote ({selectedChecklistIds.length})
              </button>
            )}
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            {pendingChecklists?.map((cl: any) => (
              <div
                key={cl.id}
                onClick={() => toggleChecklistSelection(cl.id)}
                className={`min-w-[180px] p-3 rounded-xl border transition-all cursor-pointer shrink-0 ${
                  selectedChecklistIds.includes(cl.id)
                    ? 'bg-emerald-50 border-[#10B981]'
                    : 'bg-[#F2F2F7] border-gray-200 hover:border-gray-300'
                }`}
              >
                <p className="text-[11px] font-bold text-[#8E8E93] uppercase">{cl.num_checklist}</p>
                <p className="text-[13px] font-semibold text-gray-800 truncate mt-1">{cl.complemento}</p>
                <p className="text-[11px] text-[#8E8E93] mt-1">{new Date(cl.created_at).toLocaleDateString('pt-BR')}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* FILTROS */}
      <div className="flex flex-col md:flex-row gap-2.5">
        <div className="segment-control">
          {(['todos', 'pendente', 'andamento', 'finalizada'] as const).map(f => (
            <button
              key={f}
              onClick={() => setStatusFilter(f)}
              className={statusFilter === f ? 'segment-btn-active' : 'segment-btn'}
            >
              {f === 'andamento' ? 'Execução' : f === 'finalizada' ? 'Finalizadas' : f === 'todos' ? 'Todos' : 'Pendentes'}
            </button>
          ))}
        </div>
        <div className="flex-1 relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8E8E93]" />
          <input
            className="input pl-10 py-2"
            placeholder="Buscar por O.S., empresa ou endereço..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* TABELA */}
      <div className="bg-white border border-gray-200/60 rounded-2xl shadow-sm overflow-hidden">
        <div ref={parentElementRef} className="overflow-x-auto max-h-[580px] overflow-y-auto no-scrollbar">
          <table className="table-technical">
            <thead className="sticky top-0 z-20">
              <tr>
                <th className="px-5 text-left">Nº O.S. / Status</th>
                <th className="px-5 text-left">Empresa Executante</th>
                <th className="px-5">Avanço Físico</th>
                <th className="px-5">Valor (R$)</th>
                <th className="px-5 text-right">Ações</th>
              </tr>
            </thead>
            <tbody>
              {rowVirtualizer.getVirtualItems().length > 0 && (
                <tr><td style={{ height: `${rowVirtualizer.getVirtualItems()[0]?.start || 0}px` }} colSpan={5} /></tr>
              )}
              {rowVirtualizer.getVirtualItems().map((vRow) => {
                const os = filteredData[vRow.index];
                const progress = os.progresso_fisico || 0;
                return (
                  <tr key={os.id} data-index={vRow.index} ref={rowVirtualizer.measureElement}>
                    <td className="px-5 py-3.5">
                      <p className="text-[13px] font-bold text-gray-900 leading-none">{os.numero_os}</p>
                      <div className="flex items-center gap-2 mt-1.5">
                        <div className={`w-1.5 h-1.5 rounded-full ${statusColor(os.status)}`} />
                        <span className="text-[11px] font-medium text-[#8E8E93]">{statusLabel(os.status)}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="text-[13px] font-semibold text-gray-800 leading-none">{os.empresa || 'Não atribuído'}</p>
                      <p className="text-[11px] text-[#8E8E93] mt-1">{new Date(os.data_abertura).toLocaleDateString('pt-BR')}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden max-w-[80px]">
                          <div className="h-full bg-[#10B981] transition-all duration-700" style={{ width: `${progress}%` }} />
                        </div>
                        <span className="text-[12px] font-bold text-gray-900 tabular-nums">{progress}%</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="text-[13px] font-bold text-gray-900 tabular-nums">{formatCurrency(os.valor || 0)}</span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Link href={`/os/${os.id}`} className="p-2 text-[#8E8E93] hover:text-gray-900 hover:bg-gray-100 rounded-xl transition-all inline-flex">
                        <ChevronRight className="w-4 h-4" />
                      </Link>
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
                    <FileText className="w-10 h-10 mx-auto text-gray-200 mb-3" />
                    <p className="text-[13px] font-medium text-[#8E8E93]">Nenhuma O.S. encontrada</p>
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
        onImport={handleImportOSBatch}
        title="Importar Ordens de Serviço"
        expectedHeaders={['numero_os']}
      />
    </div>
  );
}
