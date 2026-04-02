'use client';

import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { 
  School, 
  Search, 
  Plus, 
  Filter, 
  ChevronRight, 
  Calendar, 
  Hash, 
  CheckCircle2, 
  Clock, 
  Download,
  AlertCircle
} from 'lucide-react';
import { useSchoolInspections } from '@/hooks/useSchools';
import Link from 'next/link';
import { Skeleton } from '@/components/ui/Skeleton';
import { exportSchoolToExcel } from '@/lib/utils/excel.utils';
import { fetchSchoolInspectionById } from '@/app/actions/school.actions';
import { generateSchoolInspectionPDF } from '@/lib/utils/school-pdf';
import { toast } from 'sonner';

export default function EscolasPage() {
  const router = useRouter();
  const { data, isLoading, error } = useSchoolInspections();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'todos' | 'pendente' | 'resolvido' | 'concluido'>('todos');

  const filteredData = useMemo(() => {
    if (!data) return [];
    return data.filter(ins => {
      const matchSearch = !searchTerm || 
        ins.num_inspeccao?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        ins.escola_nome?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        ins.sap_id?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchStatus = statusFilter === 'todos' || ins.status === statusFilter;

      return matchSearch && matchStatus;
    });
  }, [data, searchTerm, statusFilter]);

  const stats = useMemo(() => {
    if (!data) return { total: 0, pendentes: 0, resolvidos: 0, concluidos: 0 };
    return {
      total: data.length,
      pendentes: data.filter(i => i.status === 'pendente').length,
      resolvidos: data.filter(i => i.status === 'resolvido').length,
      concluidos: data.filter(i => i.status === 'concluido').length,
    };
  }, [data]);

  const getStatusBadge = (status: string) => {
    switch(status) {
      case 'pendente': 
        return <span className="px-3 py-1 bg-amber-50 text-amber-600 text-[10px] font-black rounded-full uppercase tracking-wider border border-amber-100 italic">Pendente</span>;
      case 'resolvido':
        return <span className="px-3 py-1 bg-blue-50 text-blue-600 text-[10px] font-black rounded-full uppercase tracking-wider border border-blue-100">Exige Aceite</span>;
      case 'concluido':
        return <span className="px-3 py-1 bg-emerald-50 text-emerald-600 text-[10px] font-black rounded-full uppercase tracking-wider border border-emerald-100">Concluído</span>;
      default:
        return <span className="px-3 py-1 bg-slate-50 text-slate-500 text-[10px] font-black rounded-full uppercase tracking-wider border border-slate-100">{status}</span>;
    }
  };

  const handleExportPDF = async (insId: string) => {
    toast.loading('Gerando PDF da inspeção...', { id: 'export-pdf' });
    try {
      const result = await fetchSchoolInspectionById(insId);
      if (result.success) {
        generateSchoolInspectionPDF(result.data);
        toast.success('PDF gerado com sucesso!', { id: 'export-pdf' });
      } else {
        toast.error('Erro ao buscar dados: ' + result.error, { id: 'export-pdf' });
      }
    } catch (err) {
      toast.error('Erro ao gerar PDF', { id: 'export-pdf' });
    }
  };

  const handleExportExcel = async () => {
    if (!data || data.length === 0) return;
    
    toast.loading('Preparando dados detalhados para exportação...', { id: 'export-excel' });
    
    try {
      // Para o Excel ser completo, precisamos buscar os ITENS de cada inspeção
      // O hook useSchoolInspections busca a lista (header), mas o Excel detalhado pede os itens.
      const detailedData = await Promise.all(
        data.map(async (ins) => {
          const result = await fetchSchoolInspectionById(ins.id);
          return result.success ? result.data : ins;
        })
      );
      
      exportSchoolToExcel(detailedData);
      toast.success('Excel exportado com sucesso!', { id: 'export-excel' });
    } catch (err) {
      toast.error('Erro ao exportar Excel', { id: 'export-excel' });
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
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Skeleton className="h-28 w-full rounded-3xl" />
          <Skeleton className="h-28 w-full rounded-3xl border-l-4 border-amber-500" />
          <Skeleton className="h-28 w-full rounded-3xl border-l-4 border-blue-500" />
          <Skeleton className="h-28 w-full rounded-3xl border-l-4 border-emerald-500" />
        </div>
        <Skeleton className="h-[400px] w-full rounded-3xl" />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-10 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mt-6">
        <div className="space-y-1">
          <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3 italic">
            <School className="w-10 h-10 text-brand-gold" />
            Inspeção Escolar
          </h1>
          <p className="text-slate-500 font-bold uppercase tracking-widest text-[10px]">Gestão de Ambientes e Manutenção Preditiva</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleExportExcel}
            className="flex items-center justify-center gap-2 bg-white border border-slate-200 text-slate-700 px-6 py-3 rounded-2xl font-bold hover:bg-slate-50 transition-all active:scale-95 shadow-sm"
          >
            <Download className="w-5 h-5 text-brand-gold" />
            <span className="hidden md:inline font-black uppercase tracking-tighter text-xs">Exportar Planilha</span>
          </button>
          <Link
            href="/escolas/nova"
            className="flex items-center justify-center gap-2 bg-brand-green text-white px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-xl hover:-translate-y-0.5 active:scale-95"
          >
            <Plus className="w-5 h-5" />
            Nova Inspeção
          </Link>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
         <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex items-center gap-4">
            <div className="p-3 bg-slate-900 text-white rounded-2xl"><School className="w-6 h-6" /></div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Total Geral</p>
              <h4 className="text-2xl font-black text-slate-800 leading-none">{stats.total}</h4>
            </div>
         </div>
         <div className="bg-white p-6 rounded-3xl border-l-4 border-l-amber-500 shadow-sm flex items-center gap-4">
            <div className="p-3 bg-amber-50 rounded-2xl text-amber-600"><AlertCircle className="w-6 h-6" /></div>
            <div>
              <p className="text-[10px] font-black text-amber-400 uppercase tracking-widest leading-none mb-1">Pendentes</p>
              <h4 className="text-2xl font-black text-slate-800 leading-none">{stats.pendentes}</h4>
            </div>
         </div>
         <div className="bg-white p-6 rounded-3xl border-l-4 border-l-blue-500 shadow-sm flex items-center gap-4">
            <div className="p-3 bg-blue-50 rounded-2xl text-blue-600"><Clock className="w-6 h-6" /></div>
            <div>
              <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest leading-none mb-1">Resolvidos</p>
              <h4 className="text-2xl font-black text-slate-800 leading-none">{stats.resolvidos}</h4>
            </div>
         </div>
         <div className="bg-white p-6 rounded-3xl border-l-4 border-l-emerald-500 shadow-sm flex items-center gap-4">
            <div className="p-3 bg-emerald-50 rounded-2xl text-emerald-600"><CheckCircle2 className="w-6 h-6" /></div>
            <div>
              <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest leading-none mb-1">Concluídos</p>
              <h4 className="text-2xl font-black text-slate-800 leading-none">{stats.concluidos}</h4>
            </div>
         </div>
      </div>

      {/* Filters & Table */}
      <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-2xl overflow-hidden min-h-[500px]">
        <div className="p-8 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Buscar por Escola, ID ou SAP..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-50 border-none rounded-2xl py-3.5 pl-12 pr-6 text-sm font-bold placeholder:text-slate-400 focus:ring-4 focus:ring-brand-gold/10 outline-none transition-all"
            />
          </div>
          <div className="flex items-center gap-4">
            <div className="flex bg-slate-100 p-1 rounded-2xl">
              {(['todos', 'pendente', 'resolvido', 'concluido'] as const).map(s => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-tighter transition-all ${
                    statusFilter === s ? 'bg-white text-brand-dark shadow-sm' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50">
                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Identificação</th>
                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Unidade Escolar</th>
                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Datas</th>
                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</th>
                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredData.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-8 py-20 text-center flex flex-col items-center justify-center">
                    <div className="p-4 bg-slate-50 rounded-full text-slate-300 mb-4">
                      <School className="w-12 h-12" />
                    </div>
                    <p className="text-slate-400 italic font-bold">Nenhuma inspeção encontrada nesta categoria.</p>
                  </td>
                </tr>
              ) : filteredData.map((ins) => (
                <tr key={ins.id} className="hover:bg-slate-50/50 transition-all group">
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 bg-brand-gold/10 text-brand-gold rounded-2xl group-hover:bg-brand-gold group-hover:text-white transition-all">
                        <Hash className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-sm font-black text-slate-800 tracking-tight transition-colors group-hover:text-brand-dark">{ins.num_inspeccao}</p>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-tighter">
                          SAP: {ins.sap_id || <span className="opacity-50 italic">Pendente</span>}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <h4 className="font-black text-slate-800 group-hover:text-brand-green transition-all">{ins.escola_nome}</h4>
                    <p className="text-[10px] text-slate-400 font-bold uppercase">Serra Sul - Unidade Central</p>
                  </td>
                  <td className="px-8 py-6">
                    <div className="space-y-1">
                      <p className="text-[11px] font-bold text-slate-600 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-brand-gold" />
                        {new Date(ins.data_inspecao).toLocaleDateString()}
                      </p>
                      <p className="text-[10px] text-slate-400 font-medium">Criado em {new Date(ins.created_at).toLocaleDateString()}</p>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    {getStatusBadge(ins.status)}
                  </td>
                  <td className="px-8 py-6 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleExportPDF(ins.id)}
                        className="inline-flex items-center justify-center p-3 text-brand-gold hover:text-white hover:bg-brand-gold rounded-2xl transition-all shadow-sm border border-brand-gold/20 hover:border-brand-gold"
                        title="Baixar PDF"
                      >
                        <Download className="w-5 h-5" />
                      </button>
                      <Link
                        href={`/escolas/inspeccao/${ins.id}`}
                        className="inline-flex items-center justify-center p-3 text-slate-400 hover:text-brand-green hover:bg-emerald-50 rounded-2xl transition-all shadow-sm border border-transparent hover:border-emerald-100"
                        title="Ver Detalhes"
                      >
                        <ChevronRight className="w-6 h-6" />
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Context help */}
      <div className="bg-brand-dark p-8 rounded-[2.5rem] flex items-center gap-8 shadow-2xl relative overflow-hidden">
         <div className="relative z-10 p-5 bg-white/10 rounded-3xl text-brand-gold border border-white/10">
            <School className="w-10 h-10" />
         </div>
         <div className="relative z-10 space-y-1">
            <h4 className="text-white text-xl font-black italic">Módulo de Inspeção Ativa</h4>
            <p className="text-slate-400 text-sm font-medium">Este módulo consolida o ID Interno com o ID SAP. Após abrir uma inspeção, utilize o Painel de Itens para gerenciar os blocos da escola.</p>
         </div>
         <div className="absolute top-0 right-0 w-64 h-64 bg-brand-green/10 blur-[100px] rounded-full -mr-32 -mt-20 opacity-40" />
      </div>
    </div>
  );
}
