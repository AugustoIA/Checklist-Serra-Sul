'use client';

import { useRouter } from 'next/navigation';
import React, { useState, useMemo, useRef } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useOrders } from '@/hooks/useOS';
import {
  FileText,
  Search,
  Plus,
  Filter,
  ChevronRight,
  Calendar,
  Building2,
  DollarSign,
  Clock,
  Inbox,
  ArrowRight,
  Download,
  UploadCloud,
  Beaker
} from 'lucide-react';
import { useSandbox } from '@/context/SandboxContext';
import Link from 'next/link';
import { fetchPendingChecklists } from '@/app/actions/os.actions';
import { useQuery } from '@tanstack/react-query';
import { formatCurrency } from '@/lib/utils/currency';
import { exportOSToExcel } from '@/lib/utils/excel.utils';
import { Skeleton } from '@/components/ui/Skeleton';
import { PremiumCSVImporter } from '@/components/ui/PremiumCSVImporter';
import { importOSBatch } from '@/app/actions/os.actions';

export default function OrdersPage() {
  const router = useRouter();
  const { isSandbox } = useSandbox();
  const { data, isLoading, error: _error } = useOrders();
  const [searchTerm, setSearchTerm] = useState('');
  const [isImporterOpen, setIsImporterOpen] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'todos' | 'pendente' | 'andamento' | 'finalizada'>('todos');
  const [empresaFilter, setEmpresaFilter] = useState('');

  const parentElementRef = useRef<HTMLDivElement>(null);

  const { data: pendingChecklists } = useQuery({
    queryKey: ['pendingChecklists'],
    queryFn: () => fetchPendingChecklists()
  });

  const [selectedChecklistIds, setSelectedChecklistIds] = useState<string[]>([]);

  const toggleChecklistSelection = (id: string) => {
    setSelectedChecklistIds(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleCreateBulkOS = () => {
    if (selectedChecklistIds.length === 0) return;
    const ids = selectedChecklistIds.join(',');
    router.push(`/os/novo?checklistIds=${ids}`);
  };

  // Memoize progress information for all OSs
  const osProgressMap = useMemo(() => {
    if (!data) return {};
    const map: Record<string, any> = {};

    data.forEach(os => {
      // Se já temos o progresso calculado no banco, usamos ele (Fase 4)
      if (os.progresso_fisico !== undefined && os.progresso_fisico !== null) {
        map[os.id] = { percent: os.progresso_fisico, text: `${os.progresso_fisico}%` };
        return;
      }

      let items = [];
      if (Array.isArray(os.itens_servico)) {
        items = os.itens_servico;
      } else if (typeof os.itens_servico === 'string' && os.itens_servico.length > 2) {
        try {
          items = JSON.parse(os.itens_servico);
          if (!Array.isArray(items)) items = [];
        } catch {
          items = [];
        }
      }

      if (items.length === 0) {
        map[os.id] = { percent: 0, text: 'Sem itens' };
        return;
      }

      const total = items.length;
      const completed = items.filter((item: any) => item.concluido).length;
      const percent = Math.round((completed / total) * 100);

      map[os.id] = { percent, text: `${percent}%` };
    });

    return map;
  }, [data]);

  const filteredData = useMemo(() => {
    if (!data) return [];
    return data.filter(os => {
      // Filtro por texto
      const complementoStr = Array.isArray(os.complemento) ? os.complemento.join(', ') : os.complemento;
      const matchSearch = !searchTerm ||
        os.numero_os?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        os.empresa?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        complementoStr?.toLowerCase().includes(searchTerm.toLowerCase());

      // Filtro por status
      const matchStatus = statusFilter === 'todos' || os.status === statusFilter;

      // Filtro por empresa
      const matchEmpresa = !empresaFilter ||
        os.empresa?.toLowerCase().includes(empresaFilter.toLowerCase());

      return matchSearch && matchStatus && matchEmpresa;
    });
  }, [data, searchTerm, statusFilter, empresaFilter]);

  // Lista de empresas únicas para o filtro
  const empresasList = useMemo(() => {
    if (!data) return [];
    return [...new Set(data.map(os => os.empresa).filter(Boolean))] as string[];
  }, [data]);

  const rowVirtualizer = useVirtualizer({
    count: filteredData?.length || 0,
    getScrollElement: () => parentElementRef.current,
    estimateSize: () => 105, // Altura estimada para UX de OS (maior)
    overscan: 5,
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pendente':
        return <span className="px-3 py-1 bg-amber-50 text-amber-600 text-[10px] font-black rounded-full uppercase tracking-wider border border-amber-100 italic">Pendente</span>;
      case 'andamento':
        return <span className="px-3 py-1 bg-blue-50 text-blue-600 text-[10px] font-black rounded-full uppercase tracking-wider border border-blue-100 italic animate-pulse">Em Andamento</span>;
      case 'finalizada':
        return <span className="px-3 py-1 bg-emerald-50 text-emerald-600 text-[10px] font-black rounded-full uppercase tracking-wider border border-emerald-100">Finalizada</span>;
      default:
        return <span className="px-3 py-1 bg-slate-50 text-slate-500 text-[10px] font-black rounded-full uppercase tracking-wider border border-slate-100">{status}</span>;
    }
  };

  const handleImportOSBatch = async (data: any[], updateProgress: (p: number) => void) => {
    updateProgress(20);
    // Para OS, podemos mapear os defaults exigindo campos críticos
    const sanitizedData = data.map(row => ({
      numero_os: row.numero_os || row['O.S.'] || row.Identificação || 'OS-N/A',
      empresa: row.empresa || row.Empresa || 'N/A',
      complemento: row.complemento || row.Localização || row.Escopo || 'N/A',
      valor: row.valor || row.Valor ? parseFloat(row.valor || row.Valor) : 0,
      prazo_estimado: row.prazo_estimado || row.Prazo || null,
      status: row.status || row.Status || 'pendente',
      itens_servico: row.itens_servico ? JSON.parse(row.itens_servico) : [],
    })).slice(0, 500); // 500 por lote para segurança de memória

    updateProgress(60);
    
    try {
      const result = await importOSBatch(sanitizedData);
      updateProgress(100);
      return result.success;
    } catch {
      return false;
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-8 max-w-7xl mx-auto pb-10 mt-6 animate-in fade-in duration-500">
        <div className="flex flex-col md:flex-row justify-between gap-6">
          <div className="space-y-4">
            <Skeleton className="h-10 w-80" />
            <Skeleton className="h-4 w-96" />
          </div>
          <div className="flex gap-3">
            <Skeleton className="h-12 w-44 rounded-2xl" />
            <Skeleton className="h-12 w-32 rounded-2xl" />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Skeleton className="h-28 w-full rounded-3xl" />
          <Skeleton className="h-28 w-full rounded-3xl border-l-4 border-amber-500/20" />
          <Skeleton className="h-28 w-full rounded-3xl border-l-4 border-blue-500/20" />
          <Skeleton className="h-28 w-full rounded-3xl border-l-4 border-emerald-500/20" />
        </div>
        <Skeleton className="h-[400px] w-full rounded-3xl" />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-10 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <h1 className={`text-3xl font-black tracking-tight flex items-center gap-3 ${isSandbox ? 'text-rose-600' : 'text-slate-800'}`}>
            {isSandbox ? <Beaker className="w-8 h-8" /> : <FileText className="w-8 h-8 text-indigo-600" />}
            {isSandbox ? 'Ambiente de Testes: O.S.' : 'Ordens de Serviço (O.S.)'}
          </h1>
          <p className="text-slate-500 font-medium tracking-tight">
            {isSandbox 
              ? 'Área segura para treinamento sem risco aos dados reais da obra.' 
              : 'Gestão de cronogramas e execução de manutenção.'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setShowFilters(v => !v)}
            className={`flex items-center justify-center gap-2 backdrop-blur-md border px-6 py-3 rounded-2xl font-bold transition-all duration-300 active:scale-95 ${
              showFilters || statusFilter !== 'todos' || empresaFilter
                ? 'bg-brand-green/10 border-brand-green/30 text-brand-green'
                : 'bg-white/60 border-slate-200/50 text-slate-700 hover:bg-white hover:shadow-lg'
            }`}
          >
            <Filter className="w-5 h-5" />
            <span className="hidden md:inline">Filtros</span>
            {(statusFilter !== 'todos' || empresaFilter) && (
              <span className="w-5 h-5 bg-brand-green text-white rounded-full text-[9px] font-black flex items-center justify-center">
                {(statusFilter !== 'todos' ? 1 : 0) + (empresaFilter ? 1 : 0)}
              </span>
            )}
          </button>
          <button 
            onClick={() => setIsImporterOpen(true)}
            className="flex items-center justify-center gap-2 bg-indigo-50/80 backdrop-blur-md border border-indigo-100 text-indigo-600 px-6 py-3 rounded-2xl font-bold hover:bg-indigo-100 hover:shadow-lg transition-all duration-300 active:scale-95"
          >
            <UploadCloud className="w-5 h-5" />
            <span className="hidden md:inline">Importar Lote</span>
          </button>
          <button
            onClick={() => exportOSToExcel(filteredData)}
            className="flex items-center justify-center gap-2 bg-white/60 backdrop-blur-md border border-slate-200/50 text-slate-700 px-6 py-3 rounded-2xl font-bold hover:bg-white hover:shadow-lg transition-all duration-300 active:scale-95"
          >
            <Download className="w-5 h-5 text-brand-gold" />
            <span className="hidden md:inline">Exportar Planilha</span>
          </button>
          <Link
            href="/os/novo"
            className="flex items-center justify-center gap-2 bg-brand-green text-white px-6 py-3 rounded-2xl font-bold hover:bg-emerald-700 transition-all duration-300 hover:shadow-[0_8px_30px_rgb(5,150,105,0.3)] active:scale-95 hover:-translate-y-0.5"
          >
            <Plus className="w-5 h-5" />
            Nova O.S.
          </Link>
        </div>
      </div>

      {/* Painel de Filtros */}
      {showFilters && (
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm animate-in slide-in-from-top-2 duration-200">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</label>
              <div className="flex flex-wrap gap-2">
                {(['todos', 'pendente', 'andamento', 'finalizada'] as const).map(s => (
                  <button
                    key={s}
                    onClick={() => setStatusFilter(s)}
                    className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all ${
                      statusFilter === s
                        ? 'bg-brand-green text-white border-brand-green shadow-md'
                        : 'bg-slate-50 text-slate-500 border-slate-100 hover:border-slate-300'
                    }`}
                  >
                    {s === 'todos' ? 'Todos' : s === 'andamento' ? 'Em Andamento' : s.charAt(0).toUpperCase() + s.slice(1)}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Empresa Executante</label>
              <select
                value={empresaFilter}
                onChange={e => setEmpresaFilter(e.target.value)}
                className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-2 text-sm font-bold text-slate-700 focus:ring-2 focus:ring-brand-green/20 outline-none"
              >
                <option value="">Todas as empresas</option>
                {empresasList.map(emp => (
                  <option key={emp} value={emp}>{emp}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Resultados</label>
              <p className="text-3xl font-black text-slate-800">{filteredData.length} <span className="text-sm font-bold text-slate-400">de {data?.length || 0}</span></p>
              {(statusFilter !== 'todos' || empresaFilter) && (
                <button
                  onClick={() => { setStatusFilter('todos'); setEmpresaFilter(''); }}
                  className="text-[10px] font-black text-rose-500 uppercase tracking-widest hover:underline"
                >
                  Limpar Filtros
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Stats Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
          <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-1">Total</p>
          <p className="text-3xl font-black text-slate-800">{data?.length || 0}</p>
        </div>
        <div className="bg-white rounded-3xl p-6 border-l-4 border-l-amber-500 shadow-sm">
          <p className="text-amber-500 text-[10px] font-black uppercase tracking-widest mb-1">Pendentes</p>
          <p className="text-3xl font-black text-slate-800">
            {data?.filter(os => os.status === 'pendente').length || 0}
          </p>
        </div>
        <div className="bg-white rounded-3xl p-6 border-l-4 border-l-blue-500 shadow-sm">
          <p className="text-blue-500 text-[10px] font-black uppercase tracking-widest mb-1">Em Andamento</p>
          <p className="text-3xl font-black text-slate-800">
            {data?.filter(os => os.status === 'andamento').length || 0}
          </p>
        </div>
        <div className="bg-white rounded-3xl p-6 border-l-4 border-l-emerald-500 shadow-sm">
          <p className="text-emerald-500 text-[10px] font-black uppercase tracking-widest mb-1">Finalizadas</p>
          <p className="text-3xl font-black text-slate-800">
            {data?.filter(os => os.status === 'finalizada').length || 0}
          </p>
        </div>
      </div>

      {/* Checklists Pendentes (Inbox) */}
      {(pendingChecklists || []).length > 0 && (
        <div className="bg-brand-green/5 border border-brand-green/20 p-6 rounded-3xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-black text-brand-green flex items-center gap-2">
              <Inbox className="w-5 h-5" />
              Checklists Pendentes ({(pendingChecklists || []).length})
            </h3>
            <div className="flex items-center gap-4">
              {selectedChecklistIds.length > 0 && (
                <button
                  onClick={handleCreateBulkOS}
                  className="bg-brand-green text-white px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 hover:bg-emerald-700 transition-all animate-in zoom-in"
                >
                  <Plus className="w-4 h-4" />
                  Criar O.S. com Selecionados ({selectedChecklistIds.length})
                </button>
              )}
              <p className="hidden md:block text-[10px] font-bold text-brand-green/60 uppercase">
                Selecione um ou mais para abrir a O.S.
              </p>
            </div>
          </div>
          <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
            {pendingChecklists?.map((cl: any) => (
              <div
                key={cl.id}
                className={`min-w-[280px] bg-white border-2 p-4 rounded-2xl shadow-sm space-y-3 transition-all cursor-pointer relative ${selectedChecklistIds.includes(cl.id) ? 'border-brand-green ring-4 ring-brand-green/5' : 'border-slate-100'
                  }`}
                onClick={() => toggleChecklistSelection(cl.id)}
              >
                <div className="absolute top-4 right-4">
                  <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all ${selectedChecklistIds.includes(cl.id) ? 'bg-brand-green border-brand-green' : 'border-slate-300'
                    }`}>
                    {selectedChecklistIds.includes(cl.id) && <ArrowRight className="w-3 h-3 text-white" />}
                  </div>
                </div>
                <div className="flex items-center justify-between pr-8">
                  <span className="text-[10px] font-black text-brand-gold uppercase tracking-widest">{cl.num_checklist}</span>
                  <span className="text-[10px] text-slate-400 font-bold">{new Date(cl.created_at).toLocaleDateString()}</span>
                </div>
                <p className="text-sm font-bold text-slate-800 truncate">{cl.complemento}</p>
                <Link
                  href={`/os/novo?checklistId=${cl.id}&complemento=${encodeURIComponent(cl.complemento)}`}
                  onClick={(e) => e.stopPropagation()}
                  className="flex items-center justify-center gap-2 w-full py-2 bg-brand-green/10 text-brand-green rounded-xl text-xs font-black hover:bg-brand-green hover:text-white transition-all"
                >
                  Abrir Individual
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters & Search */}
      <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4">
        <div className="relative flex-1 group">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-brand-green transition-colors">
            <Search className="w-5 h-5" />
          </div>
          <input
            type="text"
            className="w-full bg-slate-50 border-none rounded-2xl py-3.5 pl-12 pr-4 text-sm focus:ring-2 focus:ring-brand-green/20 focus:bg-white transition-all outline-none font-medium"
            placeholder="Buscar por número, empresa ou localização..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <button className="flex items-center justify-center gap-2 px-6 py-3 bg-white border border-slate-200 rounded-2xl font-bold text-slate-600 hover:bg-slate-50 transition-colors">
          <Filter className="w-5 h-5" />
          Filtros
        </button>
      </div>

      {/* Table */}
      {filteredData?.length === 0 ? (
        <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-20 text-center flex flex-col items-center space-y-4">
          <div className="p-4 bg-slate-50 rounded-full text-slate-300">
            <FileText className="w-12 h-12" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-800">Nenhuma O.S. encontrada</h3>
            <p className="text-slate-500 max-w-xs mx-auto">Tente ajustar seus filtros ou crie uma nova ordem de serviço para começar.</p>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div ref={parentElementRef} className="overflow-x-auto max-h-[650px] overflow-y-auto custom-scrollbar">
            <table className="w-full text-left border-collapse relative">
              <thead className="sticky top-0 z-10 bg-white shadow-sm border-b border-slate-200">
                <tr className="bg-slate-50">
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Identificação</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Empresa / Execução</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Localização</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Valor / Prazo</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rowVirtualizer.getVirtualItems().length > 0 && (
                  <tr>
                    <td style={{ height: `${rowVirtualizer.getVirtualItems()[0]?.start || 0}px` }} colSpan={5} />
                  </tr>
                )}
                {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                  const os = filteredData[virtualRow.index];
                  return (
                    <tr 
                      key={os.id} 
                      data-index={virtualRow.index}
                      ref={rowVirtualizer.measureElement}
                      className="hover:bg-slate-50/50 transition-colors group"
                    >
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-3">
                          <div className="p-2.5 bg-brand-green/10 text-brand-green rounded-xl group-hover:bg-brand-green group-hover:text-white transition-all">
                            <FileText className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-sm font-black text-slate-800 tracking-tight">{os.numero_os}</p>
                            <div className="mt-1 flex items-center gap-2">
                              {getStatusBadge(os.status)}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <div className="space-y-1">
                          <p className="text-sm font-bold text-slate-800 flex items-center gap-2">
                            <Building2 className="w-3.5 h-3.5 text-slate-400" />
                            {os.empresa || 'N/A'}
                          </p>
                          <p className="text-[11px] text-slate-500 font-medium flex items-center gap-1.5 opacity-70">
                            <Calendar className="w-3.5 h-3.5" />
                            Aberta em {new Date(os.data_abertura).toLocaleDateString('pt-BR')}
                          </p>
                        </div>
                      </td>
                      <td className="px-6 py-5 border-l border-slate-50/50">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-tight">
                            <span className="text-slate-400">Progresso</span>
                            <span className={osProgressMap[os.id].percent === 100 ? 'text-emerald-500' : 'text-brand-green'}>
                              {osProgressMap[os.id].text}
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full transition-all duration-1000 ${osProgressMap[os.id].percent === 100 ? 'bg-emerald-500' : 'bg-brand-green'}`}
                              style={{ width: `${osProgressMap[os.id].percent}%` }}
                            />
                          </div>
                          <p className="text-[10px] font-bold text-slate-500 truncate" title={Array.isArray(os.complemento) ? os.complemento.join(', ') : os.complemento}>
                            {Array.isArray(os.complemento) ? os.complemento.join(', ') : os.complemento}
                          </p>
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <div className="space-y-1">
                          <p className="text-sm font-black text-slate-800 flex items-center gap-1.5">
                            <DollarSign className="w-3.5 h-3.5 text-emerald-500" />
                            {formatCurrency(os.valor)}
                          </p>
                          <p className="text-[11px] text-slate-500 font-bold flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-brand-gold" />
                            Até {os.prazo_estimado ? new Date(os.prazo_estimado).toLocaleDateString('pt-BR') : 'Sem prazo'}
                          </p>
                        </div>
                      </td>
                      <td className="px-6 py-5 text-right">
                        <Link
                          href={`/os/${os.id}`}
                          className="inline-flex items-center justify-center p-2.5 text-slate-400 hover:text-brand-green hover:bg-brand-green/5 rounded-xl transition-all border border-transparent hover:border-brand-green/20"
                        >
                          <ChevronRight className="w-6 h-6" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
                {rowVirtualizer.getVirtualItems().length > 0 && (
                  <tr>
                    <td style={{ height: `${rowVirtualizer.getTotalSize() - (rowVirtualizer.getVirtualItems()[rowVirtualizer.getVirtualItems().length - 1]?.end || 0)}px` }} colSpan={5} />
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pop-up do Importador CSV Nível Enterprise para O.S. */}
      <PremiumCSVImporter 
        isOpen={isImporterOpen}
        onClose={() => setIsImporterOpen(false)}
        onImport={handleImportOSBatch}
        title="O.S. Data Injector"
        expectedHeaders={['numero_os']}
      />
    </div>
  );
}
