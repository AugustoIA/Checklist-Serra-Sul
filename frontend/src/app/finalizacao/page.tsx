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
    <div className="space-y-8 animate-in fade-in duration-700">
      {/* Header Area */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <h1 className="text-3xl font-black text-slate-800 tracking-tight flex items-center gap-3">
            <CheckCircle2 className="w-8 h-8 text-brand-green" />
            Entregas Técnicas
          </h1>
          <p className="text-slate-500 font-medium">Finalização de obras e registro de conclusão.</p>
        </div>

        <Link 
          href="/finalizacao/novo"
          className="flex items-center gap-2 bg-brand-green text-white px-6 py-3.5 rounded-2xl font-black hover:bg-emerald-700 transition-all shadow-lg shadow-brand-green/20"
        >
          <Plus className="w-5 h-5" />
          Nova Entrega Técnica
        </Link>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text" 
            placeholder="Buscar por O.S., localidade ou empresa..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-11 pr-4 py-3 bg-slate-50 border-none rounded-2xl text-sm font-bold focus:ring-2 focus:ring-brand-green/20 outline-none"
          />
        </div>
      </div>

      {/* Grid of Results */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 opacity-30 animate-pulse">
           {[...Array(6)].map((_, i) => <div key={i} className="h-48 bg-white border border-slate-200 rounded-3xl"></div>)}
        </div>
      ) : filtered?.length === 0 ? (
        <div className="py-20 text-center bg-white rounded-3xl border border-dashed border-slate-300">
          <AlertCircle className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-500 font-bold italic">Nenhuma entrega técnica encontrada.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered?.map((fin: any) => (
            <div key={fin.id} className="group bg-white rounded-3xl border border-slate-200 shadow-sm hover:shadow-xl transition-all duration-500 overflow-hidden flex flex-col">
              <div className="p-6 space-y-4 flex-1">
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 bg-emerald-50 text-emerald-600 rounded-full text-[10px] font-black uppercase tracking-widest border border-emerald-100 italic">
                    Finalizada
                  </span>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    {new Date(fin.created_at).toLocaleDateString()}
                  </p>
                </div>

                <div className="space-y-1">
                  <h3 className="text-xl font-black text-slate-800 tracking-tight">{fin.numero_os}</h3>
                  <div className="flex items-center gap-2 text-slate-500 font-bold text-xs italic">
                    <MapPin className="w-3 h-3 text-brand-gold" />
                    {fin.localidade}
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-50">
                   <p className="text-xs font-bold text-slate-600 flex items-center gap-2">
                     <Building2 className="w-3 h-3 text-slate-400" />
                     {fin.empresa}
                   </p>
                   <p className="text-xs font-bold text-slate-600 flex items-center gap-2">
                     <User className="w-3 h-3 text-slate-400" />
                     {fin.nome_fiscal}
                   </p>
                </div>
              </div>

              <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between group-hover:bg-brand-green/5 transition-colors">
                  <div className="flex -space-x-2">
                    {fin.parsedPhotos.slice(0, 3).map((p: any, idx: number) => (
                      <div key={idx} className="w-8 h-8 rounded-lg border-2 border-white bg-slate-200 overflow-hidden shadow-sm">
                        <img src={p.data} alt="F" className="w-full h-full object-cover" />
                      </div>
                    ))}
                    {fin.parsedPhotos.length > 3 && (
                      <div className="w-8 h-8 rounded-lg border-2 border-white bg-slate-900 flex items-center justify-center text-[10px] text-white font-black">
                        +{fin.parsedPhotos.length - 3}
                      </div>
                    )}
                  </div>
                 <div className="flex gap-2">
                   <button 
                    onClick={() => generateFinalizacaoPDF(fin)}
                    className="p-2 bg-white rounded-xl shadow-sm text-brand-gold hover:bg-brand-gold hover:text-white transition-all transform hover:scale-105 border border-amber-100"
                   >
                      <Download className="w-4 h-4" />
                   </button>
                   <button className="p-2 bg-white rounded-xl shadow-sm group-hover:bg-brand-green group-hover:text-white transition-all transform group-hover:translate-x-1">
                      <ArrowRight className="w-4 h-4" />
                   </button>
                 </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Role Notice */}
      {user?.role === 'PRESTADOR' && (
        <div className="bg-amber-50 p-6 rounded-3xl border border-amber-100 flex items-start gap-4 mx-auto max-w-2xl">
           <ShieldCheck className="w-6 h-6 text-amber-500 shrink-0" />
           <div>
             <p className="text-sm font-bold text-amber-800">Acesso Restrito</p>
             <p className="text-xs text-amber-700 italic">Sua conta tem permissão exclusiva para registro de entregas técnicas e visualização de finalizações vinculadas à sua empresa.</p>
           </div>
        </div>
      )}
    </div>
  );
}
