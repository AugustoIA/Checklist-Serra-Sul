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
import { fetchSchoolInspectionById, updateSchoolInspectionStatus } from '@/app/actions/school.actions';
import { generateSchoolInspectionPDF } from '@/lib/utils/school-pdf';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';

export default function EscolasPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data, isLoading, error } = useSchoolInspections();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'todos' | 'pendente' | 'resolvido' | 'concluido'>('todos');
  const [aceitandoId, setAceitandoId] = useState<string | null>(null);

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
        return <span className="px-3 py-1 bg-amber-50 text-amber-600 text-[10px] font-bold rounded-full uppercase tracking-wider border border-amber-100 italic">Pendente</span>;
      case 'resolvido':
        return <span className="px-3 py-1 bg-blue-50 text-blue-600 text-[10px] font-bold rounded-full uppercase tracking-wider border border-blue-100">Exige Aceite</span>;
      case 'concluido':
        return <span className="px-3 py-1 bg-emerald-50 text-emerald-600 text-[10px] font-bold rounded-full uppercase tracking-wider border border-emerald-100">Concluído</span>;
      default:
        return <span className="px-3 py-1 bg-slate-50 text-slate-500 text-[10px] font-bold rounded-full uppercase tracking-wider border border-slate-100">{status}</span>;
    }
  };

  const handleExportPDF = async (insId: string) => {
    toast.loading('Gerando PDF da inspeção...', { id: 'export-pdf' });
    try {
      const result = await fetchSchoolInspectionById(insId);
      if (result.success) {
        await generateSchoolInspectionPDF(result.data);
        toast.success('PDF gerado com sucesso!', { id: 'export-pdf' });
      } else {
        toast.error('Erro ao buscar dados: ' + result.error, { id: 'export-pdf' });
      }
    } catch (err) {
      toast.error('Erro ao gerar PDF', { id: 'export-pdf' });
    }
  };

  const handleAceite = async (insId: string) => {
    setAceitandoId(insId);
    toast.loading('Validando resolução em campo...', { id: 'aceite-' + insId });
    try {
      const result = await updateSchoolInspectionStatus(insId, 'concluido');
      if (result.success) {
        toast.success('✅ Aceite confirmado — inspeção concluída!', { id: 'aceite-' + insId });
        queryClient.invalidateQueries({ queryKey: ['school-inspections'] });
      } else {
        toast.error('Erro ao confirmar aceite: ' + result.error, { id: 'aceite-' + insId });
      }
    } catch {
      toast.error('Erro ao confirmar aceite', { id: 'aceite-' + insId });
    } finally {
      setAceitandoId(null);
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
      <div className="space-y-6 max-w-7xl mx-auto pb-10 mt-6 animate-in fade-in duration-500">
        <div className="flex flex-col md:flex-row justify-between gap-4">
          <div className="space-y-2">
            <Skeleton className="h-8 w-60 rounded-sm" />
            <Skeleton className="h-3 w-80 rounded-sm" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-10 w-32 rounded-sm" />
            <Skeleton className="h-10 w-36 rounded-sm" />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Skeleton className="h-20 w-full rounded-sm" />
          <Skeleton className="h-20 w-full rounded-sm border-l-2 border-amber-500" />
          <Skeleton className="h-20 w-full rounded-sm border-l-2 border-blue-500" />
          <Skeleton className="h-20 w-full rounded-sm border-l-2 border-emerald-500" />
        </div>
        <Skeleton className="h-[400px] w-full rounded-sm" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-700 max-w-7xl mx-auto pb-10">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 border border-slate-200 rounded-sm mt-6">
        <div className="border-l-4 border-brand-green pl-4">
          <h1 className="text-xl font-bold text-slate-800 uppercase tracking-widest flex items-center gap-2">
            <School className="w-5 h-5 text-brand-gold" />
            Inspeção Escolar
          </h1>
          <p className="text-slate-400 font-bold uppercase tracking-widest text-[9px] mt-0.5">Gestão de Ambientes e Manutenção Preditiva</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportExcel}
            className="flex items-center justify-center gap-2 bg-white border border-slate-200 text-slate-700 px-4 py-2.5 rounded-sm font-black uppercase text-[10px] tracking-widest hover:bg-slate-50 transition-all shadow-sm"
          >
            <Download className="w-3.5 h-3.5 text-brand-gold" />
            <span className="hidden md:inline">Planilha</span>
          </button>
          <Link
            href="/escolas/nova"
            className="flex items-center justify-center gap-2 bg-brand-navy text-white px-5 py-2.5 rounded-sm font-black text-[10px] uppercase tracking-widest hover:bg-black transition-all shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            Nova Inspeção
          </Link>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
         <div className="bg-white p-4 rounded-sm border border-slate-200 shadow-sm flex items-center gap-4">
            <div className="p-2.5 bg-slate-100/50 rounded-sm text-slate-700 border border-slate-200"><School className="w-5 h-5" /></div>
            <div>
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Total Geral</p>
              <h4 className="text-xl font-black text-slate-800 leading-none">{stats.total}</h4>
            </div>
         </div>
         <div className="bg-white p-4 rounded-sm border border-slate-200 shadow-sm flex items-center gap-4 border-l-[3px] border-l-amber-500">
            <div className="p-2.5 bg-amber-50 rounded-sm text-amber-600"><AlertCircle className="w-5 h-5" /></div>
            <div>
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Pendentes</p>
              <h4 className="text-xl font-black text-slate-800 leading-none">{stats.pendentes}</h4>
            </div>
         </div>
         <div className="bg-white p-4 rounded-sm border border-slate-200 shadow-sm flex items-center gap-4 border-l-[3px] border-l-blue-500">
            <div className="p-2.5 bg-blue-50 rounded-sm text-blue-600"><Clock className="w-5 h-5" /></div>
            <div>
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Resolvidos</p>
              <h4 className="text-xl font-black text-slate-800 leading-none">{stats.resolvidos}</h4>
            </div>
         </div>
         <div className="bg-white p-4 rounded-sm border border-slate-200 shadow-sm flex items-center gap-4 border-l-[3px] border-l-emerald-500">
            <div className="p-2.5 bg-emerald-50 rounded-sm text-emerald-600"><CheckCircle2 className="w-5 h-5" /></div>
            <div>
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Concluídos</p>
              <h4 className="text-xl font-black text-slate-800 leading-none">{stats.concluidos}</h4>
            </div>
         </div>
      </div>

      {/* Filters & Table */}
      <div className="bg-white rounded-sm border border-slate-200 shadow-sm overflow-hidden min-h-[500px]">
        <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-6 bg-slate-50">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Buscar por Escola, ID ou SAP..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-sm py-2 pl-9 pr-4 text-xs font-bold placeholder:text-slate-400 focus:border-brand-gold/50 outline-none transition-all"
            />
          </div>
          <div className="flex bg-white border border-slate-200 p-0.5 rounded-sm">
            {(['todos', 'pendente', 'resolvido', 'concluido'] as const).map(s => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1.5 rounded-sm text-[9px] font-black uppercase tracking-widest transition-all ${
                  statusFilter === s ? 'bg-slate-100 text-brand-navy shadow-sm' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-100/50">
                <th className="px-6 py-4 text-[9px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-200">Identificação</th>
                <th className="px-6 py-4 text-[9px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-200">Unidade Escolar</th>
                <th className="px-6 py-4 text-[9px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-200">Datas</th>
                <th className="px-6 py-4 text-[9px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-200">Status</th>
                <th className="px-6 py-4 text-[9px] font-black text-slate-500 uppercase tracking-widest text-right border-b border-slate-200">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredData.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center flex flex-col items-center justify-center">
                    <div className="p-3 bg-slate-50 rounded-sm text-slate-300 border border-slate-200 mb-3">
                      <School className="w-8 h-8" />
                    </div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Nenhuma inspeção localizada.</p>
                  </td>
                </tr>
              ) : filteredData.map((ins) => (
                <tr key={ins.id} className="hover:bg-slate-50/70 transition-all group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-brand-gold/10 text-brand-gold rounded-sm group-hover:bg-brand-gold group-hover:text-white transition-all border border-brand-gold/20">
                        <Hash className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-800 tracking-tight transition-colors group-hover:text-brand-dark uppercase">{ins.num_inspeccao}</p>
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-0.5">
                          SAP: {ins.sap_id || <span className="opacity-50">S/ REGISTRO</span>}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <h4 className="text-[11px] font-bold text-slate-800 uppercase tracking-tight group-hover:text-brand-green transition-all">{ins.escola_nome}</h4>
                    <p className="text-[9px] text-slate-400 font-black uppercase tracking-widest mt-0.5">S.S. Unidade Central</p>
                  </td>
                  <td className="px-6 py-4">
                    <div className="space-y-1">
                      <p className="text-[10px] font-bold text-slate-600 flex items-center gap-1.5 uppercase tracking-tighter">
                        <Calendar className="w-3.5 h-3.5 text-brand-gold" />
                        {new Date(ins.data_inspecao).toLocaleDateString()}
                      </p>
                      <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">Abertura: {new Date(ins.created_at).toLocaleDateString()}</p>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    {getStatusBadge(ins.status)}
                  </td>
                  <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {ins.status === 'resolvido' && (
                          <button
                            onClick={() => handleAceite(ins.id)}
                            disabled={aceitandoId === ins.id}
                            className="flex items-center gap-1 px-2 py-1 text-[9px] font-black uppercase tracking-widest bg-blue-50 text-blue-700 border border-blue-200 rounded-sm hover:bg-blue-100 transition-all disabled:opacity-50"
                            title="Confirmar resolução em campo e concluir"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            Aceite
                          </button>
                        )}
                        <button
                          onClick={() => handleExportPDF(ins.id)}
                          className="p-1.5 text-slate-400 hover:text-brand-navy hover:bg-slate-100 rounded-sm border border-transparent hover:border-slate-200 transition-all"
                          title="Baixar PDF"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                        <Link
                          href={`/escolas/inspeccao/${ins.id}`}
                          className="p-1.5 text-slate-400 hover:text-brand-green hover:bg-brand-green/10 rounded-sm border border-transparent hover:border-brand-green/30 transition-all"
                          title="Abrir"
                        >
                          <ChevronRight className="w-4 h-4" />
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
      <div className="bg-brand-navy p-5 rounded-sm flex flex-col md:flex-row items-center justify-between gap-6 border border-slate-200">
         <div className="flex items-center gap-4">
           <div className="p-2.5 bg-brand-gold/10 rounded-sm text-brand-gold border border-brand-gold/20 flex-shrink-0">
              <School className="w-6 h-6" />
           </div>
           <div>
              <h4 className="text-white text-[13px] font-black uppercase tracking-widest leading-none">Módulo de Inspeção Ativa</h4>
              <p className="text-slate-400 text-[10px] font-bold uppercase tracking-tight mt-1">Sinfonização de IDs Internos com matriz SAP para gestão de obras escolares.</p>
           </div>
         </div>
      </div>
    </div>
  );
}
