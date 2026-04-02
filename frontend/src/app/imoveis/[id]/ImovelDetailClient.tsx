'use client';

import React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useImovel, useImovelHistory } from '@/hooks/useImoveis';
import { 
  ChevronLeft, 
  MapPin, 
  History, 
  Calendar, 
  User, 
  CheckCircle2, 
  AlertTriangle,
  Building,
  DollarSign,
  FileText,
  Clock,
  ArrowRight
} from 'lucide-react';
import Link from 'next/link';
import { formatCurrency } from '@/lib/utils/currency';
import { Skeleton } from '@/components/ui/Skeleton';

export default function ImovelDetailClient() {
  const { id } = useParams();
  const router = useRouter();
  const { data: imovel, isLoading, error } = useImovel(id as string);
  const { data: history, isLoading: isLoadingHistory } = useImovelHistory(id as string);

  if (isLoading) {
    return (
      <div className="space-y-8 max-w-5xl mx-auto pb-10 mt-6 animate-in fade-in duration-500">
        <Skeleton className="h-24 w-full rounded-3xl" />
        <Skeleton className="h-[400px] w-full rounded-3xl" />
        <Skeleton className="h-[300px] w-full rounded-3xl" />
      </div>
    );
  }

  if (error || !imovel) return <div className="p-20 text-center font-black text-rose-500 uppercase tracking-widest">Imóvel não encontrado.</div>;

  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Header Actions */}
      <div className="flex items-center justify-between">
        <Link 
          href="/imoveis"
          className="flex items-center gap-2 text-slate-500 hover:text-slate-800 font-bold transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
          Voltar para Portfólio
        </Link>
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-5 py-2.5 bg-white border border-slate-200 rounded-xl font-bold text-slate-700 hover:bg-slate-50 transition-colors shadow-sm">
            <FileText className="w-4 h-4" />
            Matrícula Atualizada
          </button>
        </div>
      </div>

      {/* Main Stats Card */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden border-t-[8px] border-t-brand-green">
        <div className="p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-50 text-brand-green rounded-full text-[10px] font-black uppercase tracking-widest">
                <CheckCircle2 className="w-3 h-3" />
                Ativo no Inventário
              </div>
              <h1 className="text-4xl font-black text-slate-800 tracking-tight">{imovel.Complemento || 'Imóvel Sem Nome'}</h1>
              <p className="text-slate-500 font-medium flex items-center gap-2 italic">
                Localizado em <span className="text-slate-800 font-bold">Serra Sul, Canaã dos Carajás</span>
              </p>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
               <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Valor Patrimonial</p>
                  <p className="text-xl font-black text-emerald-600 leading-none">{formatCurrency(imovel.Valor_Estimado || imovel.valor_estimado || 0)}</p>
               </div>
               <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Tipo / Uso</p>
                  <p className="text-sm font-black text-slate-800 uppercase">{imovel.tipo_uso || 'Residencial'}</p>
               </div>
            </div>
          </div>

          <div className="mt-8 pt-8 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-indigo-50 rounded-2xl text-indigo-500">
                <Building className="w-6 h-6" />
              </div>
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Área Construída</p>
                <p className="text-lg font-bold text-slate-800">{imovel.area_m2 || 'N/A'} m²</p>
              </div>
            </div>
            
            <div className="flex items-start gap-4">
              <div className="p-3 bg-amber-50 rounded-2xl text-amber-500">
                <Calendar className="w-6 h-6" />
              </div>
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Última Inspecção</p>
                <p className="text-lg font-bold text-slate-800">{imovel.data_ultima_inspecao ? new Date(imovel.data_ultima_inspecao).toLocaleDateString('pt-BR') : 'Sem registros'}</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="p-3 bg-emerald-50 rounded-2xl text-emerald-500">
                <DollarSign className="w-6 h-6" />
              </div>
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Status de Ocupação</p>
                <p className="text-lg font-bold text-slate-800">{imovel.status_ocupacao || 'Disponível'}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* History / Audit Log */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-black text-slate-800 flex items-center gap-3">
              <History className="w-6 h-6 text-brand-green" />
              Livro de Ocorrências (Histórico)
            </h3>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 relative">
            <div className="absolute left-[47px] top-12 bottom-12 w-[2px] bg-slate-100" />
            
            {history && history.length > 0 ? (
              <div className="space-y-12 relative">
                {history.map((log: any) => (
                  <div key={log.id} className="flex gap-6 group">
                    <div className="w-10 h-10 rounded-2xl bg-white border border-slate-100 flex items-center justify-center relative z-10 shadow-sm group-hover:border-brand-green group-hover:scale-110 transition-all">
                      <Clock className="w-4 h-4 text-slate-400" />
                    </div>
                    <div className="flex-1 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="px-3 py-1 bg-slate-100 rounded-full text-[9px] font-black text-slate-500 uppercase tracking-widest">
                          {log.tipo_evento || 'MANUTENÇÃO'}
                        </span>
                        <span className="text-[10px] font-bold text-slate-400 uppercase italic">
                          {new Date(log.data_referencia || log.created_at).toLocaleDateString('pt-BR')}
                        </span>
                      </div>
                      <p className="text-slate-800 font-bold leading-snug">{log.descricao}</p>
                      {log.valor_novo && (
                        <p className="text-emerald-600 font-black text-xs">
                          Custo Registrado: {formatCurrency(log.valor_novo)}
                        </p>
                      )}
                      <div className="flex items-center gap-2 opacity-60">
                        <User className="w-3 h-3" />
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-tight">Responsável: {log.usuario_nome || 'Sistema (Automático)'}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-20 text-center space-y-4">
                <AlertTriangle className="w-12 h-12 text-slate-200 mx-auto" />
                <p className="text-slate-400 font-bold uppercase text-[10px] tracking-[0.2em]">Nenhum registro histórico associado a este imóvel.</p>
              </div>
            )}
          </div>
        </div>

        {/* Action Sidebar */}
        <div className="space-y-6">
           <div className="bg-slate-900 p-8 rounded-[2.5rem] text-white shadow-2xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-8 opacity-10">
                <Building className="w-32 h-32" />
              </div>
              <div className="relative z-10 space-y-8">
                 <div className="space-y-2">
                    <h3 className="text-brand-gold text-[10px] font-black uppercase tracking-widest">Acção Rápida</h3>
                    <p className="text-2xl font-black leading-tight text-white/90">Gestão Patrimonial</p>
                 </div>
                 
                 <div className="space-y-3">
                    <Link href={`/escolas/novo?local=${imovel.Complemento}`} className="w-full flex items-center justify-between bg-white/10 hover:bg-white/20 transition-all p-4 rounded-2xl group/link">
                       <span className="text-xs font-black uppercase tracking-widest">Agendar Vistoria</span>
                       <ArrowRight className="w-4 h-4 text-brand-gold group-hover/link:translate-x-1 transition-transform" />
                    </Link>
                    <button className="w-full flex items-center justify-between bg-white/10 hover:bg-white/20 transition-all p-4 rounded-2xl group/link">
                       <span className="text-xs font-black uppercase tracking-widest">Abrir O.S de Reparo</span>
                       <ArrowRight className="w-4 h-4 text-brand-gold group-hover/link:translate-x-1 transition-transform" />
                    </button>
                 </div>

                 <div className="pt-6 border-t border-white/10">
                    <p className="text-[9px] font-black text-white/30 uppercase tracking-widest mb-4">Métricas de Ocupação</p>
                    <div className="flex items-center gap-4">
                       <div className="flex-1 space-y-1">
                          <div className="flex justify-between text-[10px] font-black mb-1">
                             <span className="text-white/60">CONSERVAÇÃO</span>
                             <span className="text-brand-gold">85%</span>
                          </div>
                          <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                             <div className="h-full bg-brand-gold w-[85%]" />
                          </div>
                       </div>
                    </div>
                 </div>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}
