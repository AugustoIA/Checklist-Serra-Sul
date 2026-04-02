'use client';

import React, { useState, useMemo, useRef } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useChecklists } from '@/hooks/useChecklists';
import { useOrders } from '@/hooks/useOS';
import { 
  ClipboardCheck, 
  Search, 
  Plus, 
  Filter, 
  ChevronRight, 
  Calendar, 
  User, 
  MapPin,
  FileText,
  AlertCircle,
  BarChart3,
  Pencil,
  Printer,
  Download,
  UploadCloud,
  Beaker
} from 'lucide-react';
import { useSandbox } from '@/context/SandboxContext';
import Link from 'next/link';
import { generateChecklistPDF } from '@/lib/utils/pdf.utils';
import { exportChecklistsToExcel } from '@/lib/utils/excel.utils';
import { Skeleton } from '@/components/ui/Skeleton';
import { PremiumCSVImporter } from '@/components/ui/PremiumCSVImporter';
import { importChecklistsBatch } from '@/app/actions/checklist.actions';

export default function ChecklistsPage() {
  const { isSandbox } = useSandbox();
  const now = new Date();

  // Helper to parse DD/MM/YYYY
  const parseBrazilianDate = (dateStr: string) => {
    if (!dateStr || typeof dateStr !== 'string') return null;
    const parts = dateStr.split('/');
    if (parts.length === 3) {
      const d = new Date(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0]));
      // IMPORTANT: return null if invalid so fallback || works
      return isNaN(d.getTime()) ? null : d;
    }
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? null : d;
  };
  const { data, isLoading, error: _error } = useChecklists();
  const { data: allOSs } = useOrders(); // Fetch OS data to cross-reference
  const [searchTerm, setSearchTerm] = useState('');
  const [isImporterOpen, setIsImporterOpen] = useState(false);

  const parentElementRef = useRef<HTMLDivElement>(null);
  const [statusFilter, setStatusFilter] = useState<'Todos' | 'Pendente' | 'Vinculado' | 'Alerta'>('Todos');
  const [periodFilter, setPeriodFilter] = useState<'Semana' | 'Mês' | 'Ano' | 'Tudo'>('Tudo');
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth());

  const months = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  const availableYears = useMemo(() => {
    if (!data) return [new Date().getFullYear()];
    const years = new Set<number>();
    years.add(new Date().getFullYear());
    data.forEach(cl => {
      const yr = new Date(cl.created_at).getFullYear();
      if (yr) years.add(yr);
    });
    return Array.from(years).sort((a, b) => b - a);
  }, [data]);

  const linkedOSMap = useMemo(() => {
    if (!data || !allOSs) return {};
    
    const map: Record<string, any> = {};
    
    // Pre-parse OS items and links
    const processedOSs = allOSs.map(os => {
      let items = os.itens_servico;
      if (typeof items === 'string' && items.length > 2) {
        try { items = JSON.parse(items); } catch { items = []; }
      }
      
      const links = os.checklist_vinculado 
        ? os.checklist_vinculado.split(',').map((s: string) => s.trim()).filter(Boolean)
        : [];
        
      return { ...os, parsedItems: Array.isArray(items) ? items : [], links };
    });

    data.forEach(cl => {
      const clId = cl.id?.toString();
      const clNum = cl.num_checklist;
      const clAddr = cl.complemento;

      const found = processedOSs.find(os => {
        if (os.status === 'finalizada') return false;

        // 1. Check checklist_vinculado
        if (os.links.includes(clId) || os.links.includes(`CK-${clId}`) || os.links.includes(clNum)) return true;

        // 2. Check items
        if (os.parsedItems.some((item: any) => item.checklistNum === clNum)) return true;

        // 3. Address fallback
        if (!clAddr) return false;
        if (os.complemento === clAddr || (Array.isArray(os.complemento) && os.complemento.includes(clAddr))) return true;
        if (os.escopo && (os.escopo.includes(`[${clAddr}]`) || (os.escopo.includes(clAddr) && os.escopo.length > 50))) return true;
        if (Array.isArray(os.rateio_imoveis) && os.rateio_imoveis.some((r: any) => r.complemento === clAddr)) return true;

        return false;
      });

      if (found) map[cl.id] = found;
    });
    
    return map;
  }, [data, allOSs]);

  const { filteredData, stats } = useMemo(() => {
    if (!data) return { filteredData: [], stats: { total: 0, vinculados: 0, alertas: 0 } };
    
    // Using 'now' from component scope
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfYear = new Date(now.getFullYear(), 0, 1);

    const filtered = data.filter(cl => {
      const clDate = parseBrazilianDate(cl.data_inspecao) || new Date(cl.created_at);
      
      // 1. Period Filter
      if (periodFilter === 'Semana' && clDate < oneWeekAgo) return false;
      if (periodFilter === 'Mês' && (clDate.getMonth() !== selectedMonth || clDate.getFullYear() !== selectedYear)) return false;
      if (periodFilter === 'Ano' && clDate.getFullYear() !== selectedYear) return false;

      // 2. Search
      const matchesSearch = 
        cl.num_checklist?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        cl.complemento?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        cl.fiscal?.toLowerCase().includes(searchTerm.toLowerCase());
      
      if (!matchesSearch) return false;

      // 3. Status
      const isLinked = !!linkedOSMap[cl.id];
      if (statusFilter === 'Pendente') return !isLinked;
      if (statusFilter === 'Vinculado') return isLinked;
      if (statusFilter === 'Alerta') {
        if (isLinked) return false;
        const ageInDays = (now.getTime() - clDate.getTime()) / (1000 * 60 * 60 * 24);
        return ageInDays > 7;
      }

      return true;
    });

    // Calculate stats based on period
    const statsResult = data.filter(cl => {
      const clDate = parseBrazilianDate(cl.data_inspecao) || new Date(cl.created_at);
      if (periodFilter === 'Semana' && clDate < oneWeekAgo) return false;
      if (periodFilter === 'Mês' && (clDate.getMonth() !== selectedMonth || clDate.getFullYear() !== selectedYear)) return false;
      if (periodFilter === 'Ano' && clDate.getFullYear() !== selectedYear) return false;
      return true;
    }).reduce((acc, cl) => {
      acc.total++;
      if (linkedOSMap[cl.id]) acc.vinculados++;
      
      // Alerta: Pendente há mais de 7 dias
      if (!linkedOSMap[cl.id]) {
        const clDate = parseBrazilianDate(cl.data_inspecao) || new Date(cl.created_at);
        const ageInDays = (now.getTime() - clDate.getTime()) / (1000 * 60 * 60 * 24);
        if (ageInDays > 7) acc.alertas++;
      }
      
      return acc;
    }, { total: 0, vinculados: 0, alertas: 0 });

    return { filteredData: filtered, stats: statsResult };
  }, [data, searchTerm, statusFilter, periodFilter, selectedYear, selectedMonth, linkedOSMap]);

  const rowVirtualizer = useVirtualizer({
    count: filteredData?.length || 0,
    getScrollElement: () => parentElementRef.current,
    estimateSize: () => 90, // Estimativa de altura por linha em pixels
    overscan: 5, // Renderiza 5 fora da tela para suavizar
  });

  const handleImportCSVBatch = async (data: any[], updateProgress: (p: number) => void) => {
    updateProgress(20);
    // Para Checklists, podemos limpar campos não usados facilmente
    const sanitizedData = data.map(row => ({
      num_checklist: row.num_checklist || row.Identificação || 'CL-N/A',
      complemento: row.complemento || row.Localização || row.Complemento || 'N/A',
      bairro: row.bairro || row.Bairro || null,
      modelo: row.modelo || row.Modelo || 'Outros',
      fiscal: row.fiscal || row.Fiscal || null,
      data_inspecao: row.data_inspecao || row['Data'] || new Date().toISOString(),
      itens_json: {} // Lógica raw simples, o engenheiro pode mapear antes no excel
    })).slice(0, 500); // Trava seguranca limite 500 por lote para não sobrecarregar
    updateProgress(60);
    
    try {
      const result = await importChecklistsBatch(sanitizedData);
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
            <Skeleton className="h-10 w-64" />
            <Skeleton className="h-4 w-96" />
          </div>
          <div className="flex gap-3">
            <Skeleton className="h-12 w-40 rounded-2xl" />
            <Skeleton className="h-12 w-40 rounded-2xl" />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Skeleton className="h-32 w-full rounded-3xl" />
          <Skeleton className="h-32 w-full rounded-3xl" />
          <Skeleton className="h-32 w-full rounded-3xl" />
          <Skeleton className="h-32 w-full rounded-3xl" />
        </div>
        <Skeleton className="h-96 w-full rounded-3xl mt-8" />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-10 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <h1 className={`text-3xl font-black tracking-tight flex items-center gap-3 ${isSandbox ? 'text-rose-600' : 'text-slate-800'}`}>
            {isSandbox ? <Beaker className="w-8 h-8" /> : <ClipboardCheck className="w-8 h-8 text-emerald-600" />}
            {isSandbox ? 'Ambiente de Testes: Inspeções' : 'Checklists de Inspeção'}
          </h1>
          <p className="text-slate-500 font-medium tracking-tight">
            {isSandbox 
              ? 'Área segura para treinamento. Dados criados aqui não afetam a obra real.' 
              : 'Gerencie e visualize todas as inspeções realizadas em campo.'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setIsImporterOpen(true)}
            className="flex items-center justify-center gap-2 bg-indigo-50/80 backdrop-blur-md border border-indigo-100 text-indigo-600 px-6 py-3 rounded-2xl font-bold hover:bg-indigo-100 hover:shadow-lg transition-all duration-300 active:scale-95"
          >
            <UploadCloud className="w-5 h-5" />
            <span className="hidden md:inline">Importar ETL</span>
          </button>
          <button 
            onClick={() => exportChecklistsToExcel(filteredData)}
            className="flex items-center justify-center gap-2 bg-white/60 backdrop-blur-md border border-slate-200/50 text-slate-700 px-6 py-3 rounded-2xl font-bold hover:bg-white hover:shadow-lg transition-all duration-300 active:scale-95"
          >
            <Download className="w-5 h-5 text-brand-gold" />
            <span className="hidden md:inline">Exportar Planilha</span>
          </button>
          <Link 
            href="/checklists/novo"
            className="flex items-center justify-center gap-2 bg-brand-green text-white px-6 py-3 rounded-2xl font-bold hover:bg-emerald-700 transition-all duration-300 hover:shadow-[0_8px_30px_rgb(5,150,105,0.3)] active:scale-95 hover:-translate-y-0.5"
          >
            <Plus className="w-5 h-5" />
            Novo Checklist
          </Link>
        </div>
      </div>

      {/* Stats Summary - Now at the Top */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-slate-900 rounded-3xl p-6 text-white flex items-center justify-between shadow-xl">
          <div>
            <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-1">Total de Inspeções</p>
            <p className="text-3xl font-black">{stats.total}</p>
          </div>
          <div className="p-4 bg-white/10 rounded-2xl">
            <ClipboardCheck className="w-6 h-6 text-brand-gold" />
          </div>
        </div>
        <div className="bg-white rounded-3xl p-6 border border-slate-200 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-1">Vinculados em O.S.</p>
            <p className="text-3xl font-black text-slate-800">{stats.vinculados}</p>
          </div>
          <div className="p-4 bg-blue-50 rounded-2xl">
            <FileText className="w-6 h-6 text-blue-600" />
          </div>
        </div>
        <button 
          onClick={() => setStatusFilter(statusFilter === 'Alerta' ? 'Todos' : 'Alerta')}
          className={`bg-white rounded-3xl p-6 border border-slate-200 flex items-center justify-between shadow-sm border-b-4 transition-all hover:scale-105 ${statusFilter === 'Alerta' ? 'border-b-rose-700 bg-rose-50/30' : 'border-b-rose-500'}`}
        >
          <div>
            <div className="flex items-center gap-2 mb-1">
              <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest text-left">Alertas</p>
              <div className="group relative">
                <AlertCircle className="w-3 h-3 text-slate-300 cursor-help" />
                <div className="absolute left-0 bottom-full mb-2 w-48 p-2 bg-slate-800 text-white text-[9px] rounded-lg opacity-0 group-hover:opacity-100 transition-opacity z-50 pointer-events-none shadow-xl text-left font-medium">
                  Checklists pendentes sem O.S. há mais de 7 dias. Clique para filtrar.
                </div>
              </div>
            </div>
            <p className={`text-3xl font-black ${statusFilter === 'Alerta' ? 'text-rose-700' : 'text-rose-600'}`}>{stats.alertas}</p>
          </div>
          <div className={`p-4 rounded-2xl ${statusFilter === 'Alerta' ? 'bg-rose-100 text-rose-700' : 'bg-rose-50 text-rose-600'}`}>
            <AlertCircle className="w-6 h-6" />
          </div>
        </button>
        <div className="bg-slate-50 rounded-3xl p-4 border border-slate-200 flex flex-col justify-center shadow-sm">
          <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-2 text-center uppercase">
            Período: <span className="text-slate-900 font-black">
              {periodFilter === 'Semana' ? 'Semana (7 dias)' : 
               periodFilter === 'Mês' ? `${months[selectedMonth]} ${selectedYear}` : 
               periodFilter === 'Ano' ? selectedYear : 'Todo Histórico'}
            </span>
          </p>
          <div className="flex flex-wrap gap-1 justify-center">
            {['Semana', 'Tudo'].map((p) => (
              <button
                key={p}
                onClick={() => setPeriodFilter(p as any)}
                className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase transition-all ${periodFilter === p ? 'bg-slate-900 text-white shadow-md scale-105' : 'bg-white text-slate-400 hover:bg-slate-100 border border-slate-100'}`}
              >
                {p}
              </button>
            ))}
            
            <div className="flex items-center gap-1">
               <select 
                value={periodFilter === 'Mês' || periodFilter === 'Ano' ? selectedYear : ''}
                onChange={(e) => {
                  setSelectedYear(Number(e.target.value));
                  if (periodFilter !== 'Mês') setPeriodFilter('Ano');
                }}
                className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase transition-all outline-none border cursor-pointer ${periodFilter === 'Ano' || periodFilter === 'Mês' ? 'bg-slate-800 text-white shadow-md' : 'bg-white text-slate-400 hover:bg-slate-100 border-slate-100'}`}
              >
                <option value="" disabled>Ano</option>
                {availableYears.map(yr => (
                  <option key={yr} value={yr} className="bg-white text-slate-800 font-bold">{yr}</option>
                ))}
              </select>

              <select 
                value={periodFilter === 'Mês' ? selectedMonth : ''}
                onChange={(e) => {
                  setSelectedMonth(Number(e.target.value));
                  setPeriodFilter('Mês');
                }}
                className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase transition-all outline-none border cursor-pointer ${periodFilter === 'Mês' ? 'bg-rose-600 text-white shadow-md' : 'bg-white text-slate-400 hover:bg-slate-100 border-slate-100'}`}
                disabled={!selectedYear}
              >
                <option value="" disabled>Mês</option>
                {months.map((m, i) => (
                  <option key={m} value={i} className="bg-white text-slate-800 font-bold">{m}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="bg-white p-2 rounded-2xl border border-slate-200 shadow-sm flex flex-1 gap-2">
          <button 
            onClick={() => setStatusFilter('Todos')}
            className={`flex-1 py-2 px-4 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${statusFilter === 'Todos' ? 'bg-slate-900 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            Todos
          </button>
          <button 
            onClick={() => setStatusFilter('Pendente')}
            className={`flex-1 py-2 px-4 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${statusFilter === 'Pendente' ? 'bg-amber-500 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            Pendentes
          </button>
          <button 
            onClick={() => setStatusFilter('Vinculado')}
            className={`flex-1 py-2 px-4 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${statusFilter === 'Vinculado' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            Em O.S.
          </button>
          <button 
            onClick={() => setStatusFilter('Alerta')}
            className={`flex-1 py-2 px-4 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${statusFilter === 'Alerta' ? 'bg-rose-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50 relative'}`}
          >
            Atrasados
            {stats.alertas > 0 && <span className="absolute -top-1 -right-1 w-4 h-4 bg-rose-500 text-white text-[9px] flex items-center justify-center rounded-full border-2 border-white">{stats.alertas}</span>}
          </button>
        </div>

        <div className="bg-white p-2 rounded-2xl border border-slate-200 shadow-sm flex-[2] flex items-center">
          <div className="relative flex-1 group">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-brand-green transition-colors">
              <Search className="w-5 h-5" />
            </div>
            <input
              type="text"
              className="w-full bg-slate-50 border-none rounded-xl py-3 pl-12 pr-4 text-sm focus:ring-2 focus:ring-brand-green/20 focus:bg-white transition-all outline-none"
              placeholder="Buscar por número, endereço ou fiscal..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* List / Table */}
      {filteredData?.length === 0 ? (
        <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-20 text-center flex flex-col items-center space-y-4">
          <div className="p-4 bg-slate-50 rounded-full text-slate-300">
            <FileText className="w-12 h-12" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-800">Nenhum checklist encontrado</h3>
            <p className="text-slate-500 max-w-xs mx-auto">Tente ajustar seus filtros ou crie um novo checklist para começar.</p>
          </div>
        </div>
      ) : (
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div ref={parentElementRef} className="overflow-x-auto max-h-[650px] overflow-y-auto custom-scrollbar">
            <table className="w-full text-left border-collapse relative">
              <thead className="sticky top-0 z-10 bg-white shadow-sm border-b border-slate-200">
                <tr className="bg-slate-50">
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Identificação</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Localização</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Modelo</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Vínculo O.S.</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider">Status/Data</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-wider text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rowVirtualizer.getVirtualItems().length > 0 && (
                  <tr>
                    <td style={{ height: `${rowVirtualizer.getVirtualItems()[0]?.start || 0}px` }} colSpan={6} />
                  </tr>
                )}
                {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                  const cl = filteredData[virtualRow.index];
                  const linkedOS = linkedOSMap[cl.id];
                  const parsedDate = parseBrazilianDate(cl.data_inspecao);
                  const createdAt = new Date(cl.created_at);
                  
                  // Garantir que clDate seja um objeto Date VÁLIDO ou null
                  const clDate = (parsedDate && !isNaN(parsedDate.getTime())) 
                    ? parsedDate 
                    : (createdAt && !isNaN(createdAt.getTime()) ? createdAt : null);
                  
                  const ageInDays = (clDate && !isNaN(clDate.getTime())) 
                    ? (now.getTime() - clDate.getTime()) / (1000 * 60 * 60 * 24) 
                    : 0;
                  const isDelayed = !linkedOS && ageInDays > 7;

                  return (
                    <tr 
                      key={cl.id} 
                      data-index={virtualRow.index} 
                      ref={rowVirtualizer.measureElement}
                      className={`hover:bg-slate-50/50 transition-colors group ${isDelayed ? 'bg-rose-50/20' : ''}`}
                    >
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-3">
                          <div className={linkedOS ? "p-2 bg-blue-50 text-blue-500 rounded-xl" : isDelayed ? "p-2 bg-rose-100 text-rose-600 rounded-xl animate-pulse" : "p-2 bg-brand-green/10 text-brand-green rounded-xl"}>
                            <ClipboardCheck className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-sm font-black text-slate-800 tracking-tight flex items-center gap-2">
                              {cl.num_checklist}
                              {isDelayed && <span className="px-1.5 py-0.5 bg-rose-600 text-white text-[8px] rounded uppercase">Atrasado</span>}
                            </p>
                            <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-bold uppercase">
                              <User className="w-3 h-3" />
                              {cl.fiscal || 'Não informado'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-2 text-sm font-bold text-slate-700">
                          <MapPin className="w-4 h-4 text-slate-400" />
                          {cl.complemento}
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <span className="px-3 py-1 bg-slate-50 text-slate-500 text-[10px] font-black rounded-full uppercase tracking-wider">
                          {cl.modelo || 'Outros'}
                        </span>
                      </td>
                      <td className="px-6 py-5">
                        {linkedOS ? (
                          <Link 
                            href={`/os/${linkedOS.id}`}
                            className="inline-flex items-center gap-2 px-3 py-1.5 bg-blue-50 text-blue-600 rounded-xl transition-all hover:bg-blue-100 group/link"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span className="text-[10px] font-black uppercase tracking-tight">Em {linkedOS.num_os}</span>
                            <ChevronRight className="w-3 h-3 opacity-0 group-hover/link:opacity-100 transition-opacity" />
                          </Link>
                        ) : (
                          <span className="px-3 py-1 bg-amber-50 text-amber-600 text-[10px] font-black rounded-full uppercase tracking-wider border border-amber-100/50 italic opacity-60">
                            Pendente
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-2 text-sm font-bold text-slate-500 opacity-80">
                          <Calendar className="w-4 h-4 opacity-50" />
                          {clDate ? clDate.toLocaleDateString('pt-BR') : 'Sem data'}
                        </div>
                      </td>
                      <td className="px-6 py-5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <div className="relative group/pdf w-fit">
                            <button 
                              onClick={() => generateChecklistPDF(cl, { withValues: false })}
                              className="flex items-center justify-center p-2 text-slate-400 hover:text-brand-gold hover:bg-brand-gold/5 rounded-xl transition-all"
                              title="Gerar PDF Simples (Clique) / Ver Opções (Hover)"
                            >
                              <Printer className="w-5 h-5" />
                            </button>
                            
                            {/* Simple Dropdown on Hover */}
                            <div className="absolute right-0 bottom-full mb-2 w-48 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 hidden group-hover/pdf:block z-20 animate-in fade-in slide-in-from-bottom-2 duration-200">
                              <button
                                onClick={() => generateChecklistPDF(cl, { withValues: false })}
                                className="w-full text-left px-4 py-2 text-[10px] font-black uppercase text-slate-600 hover:bg-slate-50 hover:text-brand-green transition-colors flex items-center gap-2"
                              >
                                <FileText className="w-3.5 h-3.5" />
                                PDF p/ Empresa (Sem Valor)
                              </button>
                              <button
                                onClick={() => generateChecklistPDF(cl, { withValues: true })}
                                className="w-full text-left px-4 py-2 text-[10px] font-black uppercase text-slate-600 hover:bg-slate-50 hover:text-brand-gold transition-colors flex items-center gap-2"
                              >
                                <BarChart3 className="w-3.5 h-3.5" />
                                PDF Interno (Com Valor)
                              </button>
                            </div>
                          </div>
                          <Link 
                            href={`/checklists/${cl.id}/editar`}
                            className="flex items-center justify-center p-2 text-slate-400 hover:text-indigo-500 hover:bg-indigo-50 rounded-xl transition-all"
                            title="Editar"
                          >
                            <Pencil className="w-5 h-5" />
                          </Link>
                          <Link 
                            href={`/checklists/${cl.id}`}
                            className="flex items-center justify-center p-2 text-slate-400 hover:text-brand-green hover:bg-brand-green/5 rounded-xl transition-all"
                            title="Ver Detalhes"
                          >
                            <ChevronRight className="w-5 h-5" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {rowVirtualizer.getVirtualItems().length > 0 && (
                  <tr>
                    <td style={{ height: `${rowVirtualizer.getTotalSize() - (rowVirtualizer.getVirtualItems()[rowVirtualizer.getVirtualItems().length - 1]?.end || 0)}px` }} colSpan={6} />
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pop-up do Importador CSV Nível Enterprise */}
      <PremiumCSVImporter 
        isOpen={isImporterOpen}
        onClose={() => setIsImporterOpen(false)}
        onImport={handleImportCSVBatch}
        title="Checklist Data Injector"
        expectedHeaders={['num_checklist']}
      />
    </div>
  );
}
