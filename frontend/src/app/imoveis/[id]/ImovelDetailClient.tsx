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

  if (error || !imovel) return <div className="p-20 text-center font-bold text-rose-500 uppercase tracking-widest">Imóvel não encontrado.</div>;

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-10 animate-in fade-in slide-in-from-bottom-4 duration-700 mt-6">
      {/* Header Actions */}
      <div className="flex items-center justify-between bg-white p-4 border border-slate-200 rounded-sm">
        <Link 
          href="/imoveis"
          className="flex items-center gap-2 text-slate-500 hover:text-brand-navy text-[10px] uppercase font-black tracking-widest transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          Voltar a Lista
        </Link>
        <div className="flex items-center gap-2">
          <button className="flex items-center gap-2 px-4 py-2 bg-slate-50 border border-slate-200 rounded-sm font-black text-[9px] uppercase tracking-widest text-slate-700 hover:bg-slate-100 transition-colors shadow-sm">
            <FileText className="w-3.5 h-3.5" />
            Matrícula Atualizada
          </button>
        </div>
      </div>

      {/* Main Stats Card */}
      <div className="bg-white rounded-sm border border-slate-200 shadow-sm overflow-hidden p-6 relative">
        <div className="absolute top-0 left-0 w-1 h-full bg-brand-green" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-brand-green/10 text-brand-green rounded-sm text-[9px] font-black uppercase tracking-widest border border-brand-green/20">
              <CheckCircle2 className="w-3 h-3" />
              Ativo no Inventário
            </div>
            <h1 className="text-xl font-black text-slate-800 tracking-widest uppercase">{imovel.Complemento || 'Imóvel Sem Nome'}</h1>
            <p className="text-slate-400 font-bold text-[10px] uppercase tracking-widest flex items-center gap-1.5">
              <MapPin className="w-3 h-3 text-brand-gold" />
              <span className="text-slate-600 font-black">Serra Sul, Canaã dos Carajás</span>
            </p>
          </div>
          
          <div className="grid grid-cols-2 gap-3">
             <div className="p-4 bg-slate-50 rounded-sm border border-slate-200">
                <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Valor Patrimonial</p>
                <p className="text-lg font-black text-emerald-600 leading-none">{formatCurrency(imovel.Valor_Estimado || imovel.valor_estimado || 0)}</p>
             </div>
             <div className="p-4 bg-slate-50 rounded-sm border border-slate-200">
                <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Tipo / Uso</p>
                <p className="text-xs font-black text-slate-800 uppercase tracking-widest leading-none mt-2">{imovel.tipo_uso || 'Residencial'}</p>
             </div>
          </div>
        </div>

        <div className="mt-6 pt-6 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="flex items-start gap-4">
            <div className="p-2.5 bg-indigo-50 border border-indigo-100 rounded-sm text-indigo-600">
              <Building className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Área Construída</p>
              <p className="text-sm font-black text-slate-800 uppercase tracking-tight">{imovel.area_m2 || 'N/A'} m²</p>
            </div>
          </div>
          
          <div className="flex items-start gap-4">
            <div className="p-2.5 bg-amber-50 border border-amber-100 rounded-sm text-amber-500">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Última Inspeção</p>
              <p className="text-sm font-black text-slate-800 uppercase tracking-tight">{imovel.data_ultima_inspecao ? new Date(imovel.data_ultima_inspecao).toLocaleDateString('pt-BR') : 'Sem registros'}</p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="p-2.5 bg-emerald-50 border border-emerald-100 rounded-sm text-emerald-600">
              <DollarSign className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Status de Ocupação</p>
              <p className="text-sm font-black text-slate-800 uppercase tracking-tight">{imovel.status_ocupacao || 'Disponível'}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* History / Audit Log */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white p-4 rounded-sm border border-slate-200 shadow-sm flex items-center gap-3">
            <History className="w-5 h-5 text-brand-green" />
            <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest">
              Livro de Ocorrências (Auditoria)
            </h3>
          </div>

          <div className="bg-white rounded-sm border border-slate-200 shadow-sm p-6 relative min-h-[300px]">
            <div className="absolute left-[39px] top-6 bottom-6 w-[1px] bg-slate-200" />
            
            {history && history.length > 0 ? (
              <div className="space-y-8 relative">
                {history.map((log: any) => (
                  <div key={log.id} className="flex gap-6 group">
                    <div className="w-6 h-6 rounded-sm bg-white border-2 border-slate-200 flex items-center justify-center relative z-10 shadow-sm group-hover:border-brand-green transition-all mt-1">
                      <Clock className="w-3 h-3 text-slate-400" />
                    </div>
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center justify-between bg-slate-50 p-2 rounded-sm border border-slate-100">
                        <span className="text-[9px] font-black text-emerald-600 uppercase tracking-widest">
                          {log.tipo_evento || 'MANUTENÇÃO'}
                        </span>
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                          {new Date(log.data_referencia || log.created_at).toLocaleDateString('pt-BR')}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-slate-700 tracking-tight pl-2 border-l-2 border-slate-100">{log.descricao}</p>
                      {log.valor_novo && (
                        <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest bg-emerald-50 px-2 py-1 rounded-sm w-max inline-block">
                          Custo: {formatCurrency(log.valor_novo)}
                        </p>
                      )}
                      <div className="flex items-center gap-1.5 opacity-80 pt-2">
                        <User className="w-3 h-3 text-slate-400" />
                        <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Responsável: {log.usuario_nome || 'Sistema Autorizado'}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full space-y-3 opacity-60">
                <AlertTriangle className="w-10 h-10 text-slate-300" />
                <p className="text-slate-400 font-black uppercase text-[10px] tracking-widest">Nenhum evento registrado no diário.</p>
              </div>
            )}
          </div>
        </div>

        {/* Action Sidebar */}
        <div className="space-y-4">
           <div className="bg-brand-navy p-6 rounded-sm text-white shadow-sm border border-slate-200 relative overflow-hidden flex items-center gap-4">
              <Building className="w-6 h-6 text-brand-gold flex-shrink-0" />
              <div>
                <h3 className="text-brand-gold text-[10px] font-black uppercase tracking-widest">Ações Operacionais</h3>
                <p className="text-[14px] font-black tracking-widest text-white mt-1 uppercase">Gestão Patrimonial</p>
              </div>
           </div>
           
           <div className="bg-white border border-slate-200 rounded-sm shadow-sm overflow-hidden flex flex-col divide-y divide-slate-100">
              <Link href={`/escolas/novo?local=${imovel.Complemento}`} className="w-full flex items-center justify-between bg-white hover:bg-slate-50 transition-all p-4 group/link">
                 <span className="text-[10px] font-black text-slate-700 uppercase tracking-widest">Agendar Vistoria Predial</span>
                 <ArrowRight className="w-4 h-4 text-brand-green group-hover/link:translate-x-1 transition-transform" />
              </Link>
              <button className="w-full flex items-center justify-between bg-white hover:bg-slate-50 transition-all p-4 group/link disabled:opacity-50" disabled>
                 <span className="text-[10px] font-black text-slate-700 uppercase tracking-widest">Abrir O.S (Em Breve)</span>
                 <ArrowRight className="w-4 h-4 text-slate-300" />
              </button>
           </div>

           <div className="bg-white border border-slate-200 rounded-sm p-4 shadow-sm">
              <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-3">Health Score Estrutural</p>
              <div className="space-y-1">
                 <div className="flex justify-between text-[10px] font-black mb-1">
                    <span className="text-slate-600 uppercase tracking-widest">Conservação Local</span>
                    <span className="text-emerald-600">85%</span>
                 </div>
                 <div className="h-2 bg-slate-100 rounded-sm overflow-hidden">
                    <div className="h-full bg-emerald-500 w-[85%]" />
                 </div>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}
