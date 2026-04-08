'use client';

import React, { useState, useMemo } from 'react';
import { 
  Plus, 
  Search, 
  ArrowRight, 
  CheckCircle2, 
  MapPin,
  Building2,
  User,
  ShieldCheck,
  AlertCircle,
  Download
} from 'lucide-react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { 
  fetchFinalizacoes, 
} from '@/app/actions/finalizacao.actions';
import { useAuth } from '@/hooks/useAuth';
import { generateFinalizacaoPDF } from '@/lib/utils/pdf.utils';

export default function FinalizacaoPage() {
  const { user } = useAuth();
  const [search, setSearch] = useState('');

  const { data: finalizacoes, isLoading } = useQuery({
    queryKey: ['finalizacoes'],
    queryFn: async () => {
      const result = await fetchFinalizacoes();
      if (!result.success) throw new Error(result.error);
      return result.data;
    }
  });

  const filtered = useMemo(() => {
    if (!finalizacoes) return [];
    return finalizacoes.filter((f: any) => 
      f.numero_os?.toLowerCase().includes(search.toLowerCase()) ||
      f.localidade?.toLowerCase().includes(search.toLowerCase()) ||
      f.empresa?.toLowerCase().includes(search.toLowerCase())
    ).map((f: any) => ({
      ...f,
      parsedPhotos: JSON.parse(f.photos || '[]')
    }));
  }, [finalizacoes, search]);

  return (
    <div className="space-y-4 max-w-[1600px] mx-auto pb-20 animate-in fade-in duration-500">
      {/* Header Area */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-brand-navy p-6 border border-brand-dark rounded-sm shadow-2xl relative w-full overflow-hidden">
        <div className="absolute top-0 right-0 w-1/4 h-full bg-gradient-to-l from-emerald-500/[0.03] to-transparent pointer-events-none" />
        <div className="space-y-1 relative z-10">
          <h1 className="text-[18px] font-black text-white tracking-widest uppercase leading-none flex items-center gap-3">
             <div className="p-2.5 bg-brand-dark border border-brand-dark rounded-sm shadow-xl">
               <CheckCircle2 className="w-5 h-5 text-emerald-500" />
             </div>
             Entregas Técnicas
          </h1>
          <p className="text-[8px] font-black uppercase tracking-[0.3em] text-slate-500 mt-1.5 flex items-center gap-2">
            <div className="w-1 h-1 bg-emerald-500 rounded-full animate-ping" />
            Finalização de obras e registro de conclusão
          </p>
        </div>

        <Link 
          href="/finalizacao/novo"
          className="flex items-center gap-2 bg-emerald-600 text-white px-6 py-3 rounded-sm font-black text-[10px] uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-sm relative z-10 shrink-0 border border-emerald-500"
        >
          <Plus className="w-3.5 h-3.5" />
          Nova Entrega Técnica
        </Link>
      </div>

      {/* Filter Bar */}
      <div className="bg-brand-navy p-4 rounded-sm border border-brand-dark shadow-xl flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-500" />
          <input 
            type="text" 
            placeholder="BUSCAR POR O.S., LOCALIDADE OU EMPRESA..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-11 pr-4 py-3 bg-brand-dark border-none rounded-sm text-[10px] font-black uppercase tracking-widest text-white focus:ring-1 focus:ring-emerald-500 outline-none placeholder:text-slate-600"
          />
        </div>
      </div>

      {/* Grid of Results */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 opacity-30 animate-pulse">
           {[...Array(6)].map((_, i) => <div key={i} className="h-48 bg-slate-100 border border-slate-200 rounded-sm"></div>)}
        </div>
      ) : filtered?.length === 0 ? (
        <div className="py-20 text-center card-enterprise !rounded-sm">
          <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-200">
             <AlertCircle className="w-5 h-5 text-slate-400" />
          </div>
          <p className="text-[10px] uppercase font-black tracking-widest text-slate-400">Nenhuma entrega técnica encontrada.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered?.map((fin: any) => (
            <div key={fin.id} className="group card-enterprise !p-0 !rounded-sm overflow-hidden flex flex-col">
              <div className="p-6 space-y-5 flex-1 bg-slate-50 border-b border-slate-100">
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 bg-emerald-50 text-emerald-600 rounded-sm text-[8px] font-black uppercase tracking-widest border border-emerald-100">
                    FINALIZADA
                  </span>
                  <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">
                    {new Date(fin.created_at).toLocaleDateString()}
                  </p>
                </div>

                <div className="space-y-1">
                  <h3 className="text-xl font-black text-slate-800 tracking-tight leading-none uppercase">{fin.numero_os}</h3>
                  <div className="flex items-center gap-2 text-emerald-600 font-black text-[10px] tracking-widest uppercase">
                    <MapPin className="w-3.5 h-3.5" />
                    {fin.localidade}
                  </div>
                </div>

                <div className="space-y-2 pt-4 border-t border-slate-200">
                   <p className="text-[9px] font-black uppercase tracking-widest text-slate-500 flex items-center gap-2">
                     <Building2 className="w-3.5 h-3.5 text-slate-400" />
                     {fin.empresa}
                   </p>
                   <p className="text-[9px] font-black uppercase tracking-widest text-slate-500 flex items-center gap-2">
                     <User className="w-3.5 h-3.5 text-slate-400" />
                     {fin.nome_fiscal}
                   </p>
                </div>
              </div>

              <div className="p-4 bg-white flex items-center justify-between group-hover:bg-slate-50/50 transition-colors">
                  <div className="flex -space-x-2">
                    {fin.parsedPhotos.slice(0, 3).map((p: any, idx: number) => (
                      <div key={idx} className="w-8 h-8 rounded-sm border-[1.5px] border-white bg-slate-200 overflow-hidden shadow-sm">
                        <img src={p.data} alt="F" className="w-full h-full object-cover" />
                      </div>
                    ))}
                    {fin.parsedPhotos.length > 3 && (
                      <div className="w-8 h-8 rounded-sm border-[1.5px] border-white bg-brand-dark flex items-center justify-center text-[8px] tracking-wider text-white font-black uppercase">
                        +{fin.parsedPhotos.length - 3}
                      </div>
                    )}
                  </div>
                 <div className="flex gap-2">
                   <button 
                    onClick={() => generateFinalizacaoPDF(fin)}
                    className="p-2.5 bg-slate-50 rounded-sm text-emerald-600 hover:bg-emerald-600 hover:text-white transition-all border border-slate-200 hover:border-emerald-600"
                   >
                      <Download className="w-3.5 h-3.5" />
                   </button>
                 </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Role Notice */}
      {user?.role === 'PRESTADOR' && (
        <div className="bg-brand-dark p-6 rounded-sm border border-brand-dark flex items-start gap-4 mx-auto max-w-2xl">
           <ShieldCheck className="w-5 h-5 text-emerald-500 shrink-0" />
           <div>
             <p className="text-[10px] font-black uppercase tracking-widest text-emerald-500 mb-1">Acesso Restrito</p>
             <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Sua conta tem permissão exclusiva para registro de entregas técnicas e visualização de finalizações vinculadas à sua empresa.</p>
           </div>
        </div>
      )}
    </div>
  );
}
