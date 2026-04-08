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
        return <span className="px-3 py-1 bg-rose-50 text-rose-600 text-[10px] font-bold rounded-full uppercase tracking-wider border border-rose-100 flex items-center gap-1"><AlertCircle className="w-3 h-3"/> Aguardando Compras</span>;
      case 'EM_COTACAO':
        return <span className="px-3 py-1 bg-blue-50 text-blue-600 text-[10px] font-bold rounded-full uppercase tracking-wider border border-blue-100 flex items-center gap-1 animate-pulse"><Search className="w-3 h-3"/> Mercado Cotação</span>;
      case 'AGUARDANDO_COMPRA':
        return <span className="px-3 py-1 bg-amber-50 text-amber-600 text-[10px] font-bold rounded-full uppercase tracking-wider border border-amber-100 flex items-center gap-1"><ShoppingCart className="w-3 h-3"/> Fechar Pedido</span>;
      case 'ENTREGUE':
        return <span className="px-3 py-1 bg-emerald-50 text-emerald-600 text-[10px] font-bold rounded-full uppercase tracking-wider border border-emerald-100 flex items-center gap-1"><Truck className="w-3 h-3"/> Na Obra</span>;
      default:
        return <span className="px-3 py-1 bg-slate-50 text-slate-500 text-[10px] font-bold rounded-full uppercase tracking-wider border border-slate-100">{status}</span>;
    }
  };

  const getUrgencyBadge = (urgencia: string) => {
    if (urgencia === 'ALTA') return <span className="px-2 py-0.5 bg-red-100 text-red-700 text-[9px] font-bold rounded uppercase">URGENTE</span>;
    if (urgencia === 'BAIXA') return <span className="px-2 py-0.5 bg-slate-100 text-slate-500 text-[9px] font-bold rounded uppercase">Baixa</span>;
    return <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-[9px] font-bold rounded uppercase">Média</span>;
  };

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-7xl mx-auto pb-10 mt-6 animate-in fade-in duration-500">
        <div className="h-24 bg-slate-100 rounded-sm animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4"><Skeleton className="h-20 w-full rounded-sm" /><Skeleton className="h-20 w-full rounded-sm" /><Skeleton className="h-20 w-full rounded-sm" /><Skeleton className="h-20 w-full rounded-sm" /></div>
        <Skeleton className="h-[500px] w-full rounded-sm" />
      </div>
    );
  }

  const activeRequisitions = requisicoes?.filter(r => r.status !== 'ENTREGUE').length || 0;
  const deliveryFlow = Math.round(((requisicoes?.length || 0) - activeRequisitions) / (requisicoes?.length || 1) * 100);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10 animate-in fade-in duration-700 mt-6">
      
      {/* Header */}
      <div className="page-header">
        <div className="space-y-1">
          <h1 className="text-[17px] font-bold text-gray-900 tracking-tight flex items-center gap-2.5">
            <ShoppingCart className="w-5 h-5 text-[#10B981]" />
            Suprimentos
          </h1>
          <p className="text-[12px] font-medium text-[#8E8E93]">Gestão financeira e logística de compras</p>
        </div>

        <div className="flex flex-col md:flex-row md:items-center gap-4">
          <div className="flex flex-col gap-1.5 min-w-[160px]">
            <div className="flex justify-between items-center text-[11px] font-semibold text-[#8E8E93]">
              <span>Taxa de entrega</span>
              <span className="text-[#10B981] font-bold">{deliveryFlow}%</span>
            </div>
            <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <div className="h-full bg-[#10B981] transition-all duration-700" style={{ width: `${deliveryFlow}%` }} />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button className="btn-secondary text-[12px] px-3 py-2">
              <Download className="w-4 h-4" /> BI
            </button>
            <Link href="/suprimentos/novo" className="btn-primary text-[12px] px-4 py-2">
              <Plus className="w-4 h-4" /> Nova Requisição
            </Link>
          </div>
        </div>
      </div>

      {/* STATS SECTION */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-sm border border-slate-200 shadow-sm border-l-[3px] border-l-indigo-500 flex items-center gap-4">
          <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-sm border border-indigo-100">
            <ClipboardList className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Em Curso</p>
            <h3 className="text-xl font-black text-slate-800 leading-none">{activeRequisitions}</h3>
          </div>
        </div>

        <div className="bg-white p-4 rounded-sm border border-slate-200 shadow-sm border-l-[3px] border-l-rose-500 flex items-center gap-4">
          <div className="p-2.5 bg-rose-50 text-rose-600 rounded-sm border border-rose-100">
            <AlertCircle className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Aguardando Cotação</p>
            <h3 className="text-xl font-black text-slate-800 leading-none">{requisicoes?.filter(r => r.status === 'PENDENTE_COTACAO').length || 0}</h3>
          </div>
        </div>

        <div className="bg-white p-4 rounded-sm border border-slate-200 shadow-sm border-l-[3px] border-l-blue-500 flex items-center gap-4">
          <div className="p-2.5 bg-blue-50 text-blue-600 rounded-sm border border-blue-100">
            <Search className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Em Mercado</p>
            <h3 className="text-xl font-black text-slate-800 leading-none">{requisicoes?.filter(r => r.status === 'EM_COTACAO').length || 0}</h3>
          </div>
        </div>

        <div className="bg-white p-4 rounded-sm border border-slate-200 shadow-sm border-l-[3px] border-l-emerald-500 flex items-center gap-4">
          <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-sm border border-emerald-100">
            <Truck className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Finalizadas</p>
            <h3 className="text-xl font-black text-slate-800 leading-none">{requisicoes?.filter(r => r.status === 'ENTREGUE').length || 0}</h3>
          </div>
        </div>
      </section>

      {/* TABLE SECTION */}
      <div className="bg-white rounded-sm border border-slate-200 shadow-sm overflow-hidden min-h-[500px]">
        {/* Search & Filter Bar */}
        <div className="p-4 border-b border-slate-100 bg-slate-50 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="relative flex-1 max-w-sm">
             <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
             <input 
               type="text" 
               placeholder="Buscar por Req, Destino..." 
               value={searchTerm}
               onChange={(e) => setSearchTerm(e.target.value)}
               className="w-full pl-9 pr-4 py-2 bg-white rounded-sm border border-slate-200 outline-none focus:border-brand-gold/50 transition-all font-bold text-xs"
             />
          </div>
          <button 
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-4 py-2 rounded-sm border transition-all ${
              showFilters || statusFilter !== 'TODOS' || urgenciaFilter !== 'TODAS'
                ? 'bg-brand-navy text-white border-brand-navy shadow-sm'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
             <Filter className="w-3.5 h-3.5" />
             <span className="text-[9px] font-black uppercase tracking-widest">Filtros</span>
          </button>
        </div>

        {/* Panel de Filtros Expansível */}
        {showFilters && (
          <div className="p-4 border-b border-slate-100 bg-white shadow-inner slide-in-from-top-2 duration-300">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="space-y-1.5">
                <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Status Compra</label>
                <div className="flex flex-wrap gap-1.5">
                  {['TODOS', 'PENDENTE_COTACAO', 'EM_COTACAO', 'AGUARDANDO_COMPRA', 'ENTREGUE'].map(s => (
                    <button
                      key={s}
                      onClick={() => setStatusFilter(s)}
                      className={`px-2.5 py-1 rounded-sm text-[8px] font-black uppercase tracking-widest border transition-all ${
                        statusFilter === s
                          ? 'bg-brand-navy text-white border-brand-navy'
                          : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {s === 'TODOS' ? 'Todos' : s.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Grau de Urgência</label>
                <div className="flex flex-wrap gap-1.5">
                  {['TODAS', 'ALTA', 'MÉDIA', 'BAIXA'].map(u => (
                    <button
                      key={u}
                      onClick={() => setUrgenciaFilter(u)}
                      className={`px-2.5 py-1 rounded-sm text-[8px] font-black uppercase tracking-widest border transition-all ${
                        urgenciaFilter === u
                          ? 'bg-brand-navy text-white border-brand-navy'
                          : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-end pb-0.5">
                {(statusFilter !== 'TODOS' || urgenciaFilter !== 'TODAS' || searchTerm) && (
                  <button 
                    onClick={() => {
                      setStatusFilter('TODOS');
                      setUrgenciaFilter('TODAS');
                      setSearchTerm('');
                    }}
                    className="text-[9px] font-black text-rose-500 uppercase tracking-widest hover:underline"
                  >
                    Resetar Filtros
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[900px]">
            <thead>
              <tr className="bg-slate-100/50">
                <th className="px-6 py-4 text-[9px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-200">Identificação</th>
                <th className="px-6 py-4 text-[9px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-200">Destino / Vínculo</th>
                <th className="px-6 py-4 text-[9px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-200">Solicitação</th>
                <th className="px-6 py-4 text-[9px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-200">Data</th>
                <th className="px-6 py-4 text-[9px] font-black text-slate-500 uppercase tracking-widest text-right border-b border-slate-200">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredData.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center flex flex-col items-center justify-center">
                    <div className="p-3 bg-slate-50 rounded-sm border border-slate-200 mb-3 text-slate-300">
                      <ShoppingCart className="w-6 h-6" />
                    </div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Nenhuma requisição de compras listada.</p>
                  </td>
                </tr>
              ) : (
                filteredData.map((req) => (
                  <tr 
                    key={req.id} 
                    className="hover:bg-slate-50/70 transition-all group cursor-pointer"
                    onClick={() => router.push(`/suprimentos/${req.id}`)}
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-slate-50 border border-slate-200 text-slate-400 rounded-sm group-hover:bg-brand-navy group-hover:border-brand-navy group-hover:text-white transition-all">
                          <ClipboardList className="w-4 h-4" />
                        </div>
                        <div className="space-y-0.5">
                          <p className="text-xs font-black text-slate-800 tracking-tight uppercase group-hover:text-brand-navy transition-colors">{req.numero_requisicao}</p>
                          <div className="flex items-center gap-1.5 mt-1">
                             {getUrgencyBadge(req.urgencia)}
                             <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Solic.: {req.solicitante}</span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                       <div className="space-y-0.5">
                          <p className="text-xs font-black text-slate-700 uppercase">{req.imovel_destino || 'Global Serra Sul'}</p>
                          {req.ordens_servico?.numero_os && (
                            <div className="inline-flex items-center gap-1 px-1.5 py-0.5 mt-1 bg-indigo-50 text-indigo-600 rounded-sm border border-indigo-100 text-[8px] font-black uppercase tracking-widest">
                               <TrendingUp className="w-2.5 h-2.5" /> O.S: {req.ordens_servico.numero_os}
                            </div>
                          )}
                       </div>
                    </td>
                    <td className="px-6 py-4 max-w-[250px]">
                       <div className="flex flex-wrap gap-1">
                          {req.requisicao_itens?.slice(0, 2).map((item: any) => (
                            <span key={item.id} className="px-1.5 py-0.5 bg-slate-50 border border-slate-200 text-slate-600 rounded-sm text-[9px] font-black uppercase tracking-widest">
                              {item.quantidade}{item.unidade_medida} • {item.descricao}
                            </span>
                          ))}
                          {(req.requisicao_itens?.length || 0) > 2 && (
                            <span className="px-1.5 py-0.5 bg-slate-100 text-slate-800 border border-slate-200 rounded-sm text-[9px] font-black uppercase tracking-widest">
                              +{req.requisicao_itens.length - 2}
                            </span>
                          )}
                       </div>
                    </td>
                    <td className="px-6 py-4">
                       <div className="flex items-center gap-1.5 text-slate-500 font-bold text-[10px] uppercase tracking-widest">
                          <Calendar className="w-3 h-3 text-slate-400" /> 
                          {new Date(req.created_at).toLocaleDateString('pt-BR')}
                       </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                       <div className="flex flex-col items-end gap-1.5">
                          {getStatusBadge(req.status)}
                          <span className="text-[8px] font-black text-slate-300 uppercase tracking-widest group-hover:text-brand-navy opacity-0 group-hover:opacity-100 transition-all flex items-center gap-1">
                            Abrir Ficha <ArrowRight className="w-2.5 h-2.5" />
                          </span>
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
