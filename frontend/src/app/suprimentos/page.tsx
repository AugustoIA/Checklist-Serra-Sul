'use client';

import React, { useState, useMemo } from 'react';
import { useSuprimentos } from '@/hooks/useSupply';
import { useRouter } from 'next/navigation';
import { 
  ShoppingCart, 
  Search, 
  Plus, 
  Download, 
  Truck, 
  ClipboardList, 
  AlertCircle, 
  Calendar,
  Filter,
  TrendingUp,
  Activity,
  ArrowRight,
  CheckCircle2,
  RefreshCw
} from 'lucide-react';
import Link from 'next/link';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatCurrency } from '@/lib/utils/currency';

export default function SuprimentosPage() {
  const router = useRouter();
  const { requisicoes, isLoading } = useSuprimentos();
  const [searchTerm, setSearchTerm] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [statusFilter, setStatusFilter] = useState('TODOS');
  const [urgenciaFilter, setUrgenciaFilter] = useState('TODAS');

  const filteredData = useMemo(() => {
    if (!requisicoes) return [];
    return requisicoes.filter((req: any) => {
      const matchSearch = !searchTerm || 
        req.numero_requisicao?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        req.imovel_destino?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        req.solicitante?.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchStatus = statusFilter === 'TODOS' || req.status === statusFilter;
      const matchUrgencia = urgenciaFilter === 'TODAS' || req.urgencia === urgenciaFilter;

      return matchSearch && matchStatus && matchUrgencia;
    });
  }, [requisicoes, searchTerm, statusFilter, urgenciaFilter]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PENDENTE_COTACAO':
        return <span className="px-3 py-1 bg-rose-50 text-rose-600 text-[10px] font-black rounded-full uppercase tracking-wider border border-rose-100 flex items-center gap-1"><AlertCircle className="w-3 h-3"/> Aguardando Compras</span>;
      case 'EM_COTACAO':
        return <span className="px-3 py-1 bg-blue-50 text-blue-600 text-[10px] font-black rounded-full uppercase tracking-wider border border-blue-100 flex items-center gap-1 animate-pulse"><Search className="w-3 h-3"/> Mercado Cotação</span>;
      case 'AGUARDANDO_COMPRA':
        return <span className="px-3 py-1 bg-amber-50 text-amber-600 text-[10px] font-black rounded-full uppercase tracking-wider border border-amber-100 flex items-center gap-1"><ShoppingCart className="w-3 h-3"/> Fechar Pedido</span>;
      case 'ENTREGUE':
        return <span className="px-3 py-1 bg-emerald-50 text-emerald-600 text-[10px] font-black rounded-full uppercase tracking-wider border border-emerald-100 flex items-center gap-1"><Truck className="w-3 h-3"/> Na Obra</span>;
      default:
        return <span className="px-3 py-1 bg-slate-50 text-slate-500 text-[10px] font-black rounded-full uppercase tracking-wider border border-slate-100">{status}</span>;
    }
  };

  const getUrgencyBadge = (urgencia: string) => {
    if (urgencia === 'ALTA') return <span className="px-2 py-0.5 bg-red-100 text-red-700 text-[9px] font-black rounded uppercase">URGENTE</span>;
    if (urgencia === 'BAIXA') return <span className="px-2 py-0.5 bg-slate-100 text-slate-500 text-[9px] font-black rounded uppercase">Baixa</span>;
    return <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-[9px] font-black rounded uppercase">Média</span>;
  };

  if (isLoading) {
    return (
      <div className="space-y-8 max-w-[1600px] mx-auto pb-10 mt-6 animate-in fade-in duration-500">
        <div className="h-48 bg-slate-100 rounded-[2.5rem] animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6"><Skeleton className="h-28 w-full rounded-3xl" /><Skeleton className="h-28 w-full rounded-3xl" /><Skeleton className="h-28 w-full rounded-3xl" /><Skeleton className="h-28 w-full rounded-3xl" /></div>
        <Skeleton className="h-[500px] w-full rounded-3xl" />
      </div>
    );
  }

  const activeRequisitions = requisicoes?.filter(r => r.status !== 'ENTREGUE').length || 0;

  return (
    <div className="space-y-8 max-w-[1600px] mx-auto pb-10 animate-in fade-in duration-700">
      
      {/* EXTREME BI HEADER: SUPRIMENTOS */}
      <div className="bg-slate-900 rounded-[2.5rem] p-8 md:p-10 shadow-2xl relative overflow-hidden border border-slate-800">
        <div className="absolute top-0 right-0 w-1/3 h-full bg-gradient-to-l from-brand-gold/10 to-transparent pointer-events-none" />
        <div className="relative z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-8">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-brand-gold rounded-2xl shadow-lg shadow-brand-gold/20">
                <ShoppingCart className="w-6 h-6 text-slate-900" />
              </div>
              <div>
                <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight italic">Fluxo de <span className="text-brand-gold">Suprimentos</span></h1>
                <p className="text-slate-400 text-sm font-bold uppercase tracking-[0.3em]">Gestão de Compras & Logística Serra Sul</p>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1">
             <div className="text-[10px] font-black text-brand-gold uppercase tracking-[0.3em]">Vazão de Entregas</div>
             <div className="flex items-center gap-4">
                <div className="w-48 h-3 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
                   <div 
                      className="h-full bg-brand-gold shadow-[0_0_15px_rgba(212,175,55,0.5)] transition-all duration-1000" 
                      style={{ width: `${Math.round(((requisicoes?.length || 0) - activeRequisitions) / (requisicoes?.length || 1) * 100)}%` }} 
                   />
                </div>
                <span className="text-3xl font-black text-white italic">{Math.round(((requisicoes?.length || 0) - activeRequisitions) / (requisicoes?.length || 1) * 100)}%</span>
             </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button className="flex items-center gap-2 px-6 py-4 bg-white/5 border border-white/10 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-white/10 transition-all">
              <Download className="w-4 h-4 text-emerald-500" /> Exportar BI
            </button>
            <Link
              href="/suprimentos/novo"
              className="flex items-center gap-2 px-6 py-4 bg-brand-gold text-slate-900 rounded-2xl font-black text-xs uppercase tracking-widest hover:scale-105 active:scale-95 transition-all shadow-lg shadow-brand-gold/20"
            >
              <Plus className="w-4 h-4" /> Nova Requisição
            </Link>
          </div>
        </div>
      </div>

      {/* STATS SECTION */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-xl group hover:border-brand-gold transition-all duration-500">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
              <ClipboardList className="w-6 h-6" />
            </div>
            <Activity className="w-5 h-5 text-slate-100 group-hover:text-indigo-100 transition-colors" />
          </div>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 italic">Requisições Ativas</p>
          <div className="flex items-baseline gap-2">
            <h3 className="text-4xl font-black text-slate-800 tracking-tighter">{activeRequisitions}</h3>
            <span className="text-[10px] font-black text-indigo-500">EM CURSO</span>
          </div>
        </div>

        <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-xl group hover:border-rose-500 transition-all duration-500">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
              <AlertCircle className="w-6 h-6" />
            </div>
            <span className="text-[8px] font-black text-rose-500 bg-rose-100 px-2 py-1 rounded-lg">AÇÃO REQUERIDA</span>
          </div>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 italic">Aguardando Cotação</p>
          <div className="flex items-baseline gap-2">
            <h3 className="text-4xl font-black text-slate-800 tracking-tighter">{requisicoes?.filter(r => r.status === 'PENDENTE_COTACAO').length || 0}</h3>
            <span className="text-[10px] font-black text-rose-500 italic">OFF-ROAD</span>
          </div>
        </div>

        <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-xl group hover:border-blue-500 transition-all duration-500">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
              <Search className="w-6 h-6" />
            </div>
            <RefreshCw className="w-4 h-4 text-blue-200 animate-spin-slow" />
          </div>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 italic">Em Cotação de Mercado</p>
          <div className="flex items-baseline gap-2">
            <h3 className="text-4xl font-black text-slate-800 tracking-tighter">{requisicoes?.filter(r => r.status === 'EM_COTACAO').length || 0}</h3>
            <span className="text-[10px] font-black text-blue-500">NEGOCIANDO</span>
          </div>
        </div>

        <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-xl group hover:border-emerald-500 transition-all duration-500">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
              <Truck className="w-6 h-6" />
            </div>
            <CheckCircle2 className="w-5 h-5 text-emerald-200" />
          </div>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 italic">Finalizadas / Na Obra</p>
          <div className="flex items-baseline gap-2">
            <h3 className="text-4xl font-black text-slate-800 tracking-tighter">{requisicoes?.filter(r => r.status === 'ENTREGUE').length || 0}</h3>
            <span className="text-[10px] font-black text-emerald-500">CONCLUÍDO</span>
          </div>
        </div>
      </section>

      {/* TABLE SECTION */}
      <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-xl overflow-hidden p-2">
        <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="relative flex-1 max-w-lg group">
             <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-brand-gold transition-colors" />
             <input 
               type="text" 
               placeholder="Buscar por Req, Destino ou Solicitante..." 
               value={searchTerm}
               onChange={(e) => setSearchTerm(e.target.value)}
               className="w-full pl-12 pr-6 py-4 bg-slate-50 rounded-2xl border border-transparent outline-none focus:bg-white focus:border-brand-gold focus:ring-4 focus:ring-brand-gold/5 transition-all font-bold text-slate-800"
             />
          </div>
          <button 
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-6 py-4 rounded-2xl border transition-all ${
              showFilters || statusFilter !== 'TODOS' || urgenciaFilter !== 'TODAS'
                ? 'bg-brand-gold/10 border-brand-gold/30 text-brand-gold'
                : 'bg-slate-50 border-slate-100 text-slate-400 hover:bg-slate-100'
            }`}
          >
             <Filter className="w-4 h-4" />
             <span className="text-[10px] font-black uppercase tracking-widest">Filtros Avançados</span>
             {(statusFilter !== 'TODOS' || urgenciaFilter !== 'TODAS') && (
               <span className="w-4 h-4 bg-brand-gold text-slate-900 rounded-full text-[9px] font-black flex items-center justify-center">
                 {(statusFilter !== 'TODOS' ? 1 : 0) + (urgenciaFilter !== 'TODAS' ? 1 : 0)}
               </span>
             )}
          </button>
        </div>

        {/* Painel de Filtros Expansível */}
        {showFilters && (
          <div className="p-6 border-b border-slate-100 bg-slate-50/30 animate-in slide-in-from-top-2 duration-300">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Filtrar por Status</label>
                <div className="flex flex-wrap gap-2">
                  {['TODOS', 'PENDENTE_COTACAO', 'EM_COTACAO', 'AGUARDANDO_COMPRA', 'ENTREGUE'].map(s => (
                    <button
                      key={s}
                      onClick={() => setStatusFilter(s)}
                      className={`px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest border transition-all ${
                        statusFilter === s
                          ? 'bg-slate-900 text-white border-slate-900 shadow-md'
                          : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {s === 'TODOS' ? 'Todos' : s.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Filtrar por Urgência</label>
                <div className="flex flex-wrap gap-2">
                  {['TODAS', 'ALTA', 'MÉDIA', 'BAIXA'].map(u => (
                    <button
                      key={u}
                      onClick={() => setUrgenciaFilter(u)}
                      className={`px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest border transition-all ${
                        urgenciaFilter === u
                          ? 'bg-slate-900 text-white border-slate-900 shadow-md'
                          : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-end pb-1">
                {(statusFilter !== 'TODOS' || urgenciaFilter !== 'TODAS' || searchTerm) && (
                  <button 
                    onClick={() => {
                      setStatusFilter('TODOS');
                      setUrgenciaFilter('TODAS');
                      setSearchTerm('');
                    }}
                    className="text-[10px] font-black text-rose-500 uppercase tracking-widest hover:underline"
                  >
                    Limpar todos os filtros
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[1000px]">
            <thead>
              <tr className="bg-slate-50/50">
                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Requisição / Prioridade</th>
                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Imóvel Destino</th>
                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Itens Solicitados</th>
                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Abertura</th>
                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Status de Compra</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredData.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-20 text-center text-slate-400 font-bold italic">
                    Nenhuma requisição financeira pendente.
                  </td>
                </tr>
              ) : (
                filteredData.map((req) => (
                  <tr 
                    key={req.id} 
                    className="hover:bg-slate-50/50 transition-all group cursor-pointer"
                    onClick={() => router.push(`/suprimentos/${req.id}`)}
                  >
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-2xl flex items-center justify-center group-hover:bg-brand-gold group-hover:text-slate-900 transition-all">
                          <ClipboardList className="w-6 h-6" />
                        </div>
                        <div className="space-y-1">
                          <p className="font-black text-slate-800 tracking-tight italic group-hover:text-brand-gold transition-colors">{req.numero_requisicao}</p>
                          <div className="flex items-center gap-2">
                             {getUrgencyBadge(req.urgencia)}
                             <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Solic: {req.solicitante}</span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                       <div className="space-y-1">
                          <p className="font-bold text-slate-700 text-xs italic">{req.imovel_destino || 'Global Serra Sul'}</p>
                          {req.ordens_servico?.numero_os && (
                            <div className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-indigo-50 text-indigo-600 rounded border border-indigo-100 text-[9px] font-black uppercase tracking-widest">
                               <TrendingUp className="w-3 h-3" /> Vínculo O.S: {req.ordens_servico.numero_os}
                            </div>
                          )}
                       </div>
                    </td>
                    <td className="px-8 py-6 max-w-[300px]">
                       <div className="flex flex-wrap gap-1.5">
                          {req.requisicao_itens?.slice(0, 3).map((item: any) => (
                            <span key={item.id} className="px-2 py-1 bg-white border border-slate-200 text-slate-600 rounded-lg text-[10px] font-bold">
                              {item.quantidade}{item.unidade_medida} • {item.descricao}
                            </span>
                          ))}
                          {(req.requisicao_itens?.length || 0) > 3 && (
                            <span className="px-2 py-1 bg-slate-100 text-slate-800 border border-slate-200 rounded-lg text-[10px] font-black">
                              +{req.requisicao_itens.length - 3} itens
                            </span>
                          )}
                       </div>
                    </td>
                    <td className="px-8 py-6">
                       <div className="flex items-center gap-1.5 text-slate-500 font-bold text-xs uppercase tracking-tighter">
                          <Calendar className="w-3 h-3 text-slate-300" /> 
                          {new Date(req.created_at).toLocaleDateString('pt-BR')}
                       </div>
                    </td>
                    <td className="px-8 py-6">
                       <div className="flex flex-col items-end gap-2">
                          {getStatusBadge(req.status)}
                          <button className="text-[9px] font-black text-slate-400 uppercase tracking-widest hover:text-brand-gold flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
                            Gerenciar Detalhes <ArrowRight className="w-3 h-3" />
                          </button>
                       </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
