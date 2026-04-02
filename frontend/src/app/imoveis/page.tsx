'use client';

import React, { useState } from 'react';
import { useImoveis, useImoveisStats, useUpdateImovelStatus, useUpdateImovelOcupacao } from '@/hooks/useImoveis';
import { 
  Building2, 
  Search, 
  MapPin, 
  Home, 
  Hotel, 
  LayoutGrid, 
  List, 
  ChevronRight,
  AlertCircle,
  Clock,
  User,
  CheckCircle2,
  Hammer,
  Zap,
  Gavel,
  ArrowRightLeft,
  Loader2,
  ChevronLeft
} from 'lucide-react';
import Link from 'next/link';

export default function ImoveisPage() {
  const [filters, setFilters] = useState({
    status: 'Todos',
    modelo: 'Todos',
    search: ''
  });
  const [page, setPage] = useState(1);
  const pageSize = 50;
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  
  const { data: result, isLoading } = useImoveis({ ...filters, page, pageSize });
  const { data: statsResult } = useImoveisStats();
  const updateStatusMutation = useUpdateImovelStatus();
  const updateOcupacaoMutation = useUpdateImovelOcupacao();

  const imoveis = result?.data || [];
  const totalCountInResult = result?.total || 0;
  
  const stats = {
    total: statsResult?.data?.total || totalCountInResult,
    emObras: statsResult?.data?.emObras || 0,
    disponiveis: statsResult?.data?.disponiveis || 0
  };

  // If using a specific filter, the total count should be what's returned by that query
  const effectiveTotal = (filters.status !== 'Todos' || filters.modelo !== 'Todos' || filters.search) 
    ? totalCountInResult 
    : stats.total;

  const totalPages = Math.ceil(effectiveTotal / pageSize);

  const getStatusColor = (status: string) => {
    const s = status?.toUpperCase();
    if (s?.includes('REFORMA') || s?.includes('AGUARDANDO O.S.')) return 'bg-amber-500 text-white shadow-amber-100';
    if (s?.includes('AGUARDANDO')) return 'bg-brand-gold text-white shadow-brand-gold/20';
    if (s?.includes('JURIDICO') || s?.includes('JURÍDICO')) return 'bg-slate-900 text-white shadow-slate-400';
    if (s?.includes('FINALIZADA')) return 'bg-sky-500 text-white shadow-sky-100';
    if (s?.includes('DESOCUPADA') || s?.includes('DISPONÍVEL') || s?.includes('DISPONIVEL')) return 'bg-emerald-500 text-white shadow-emerald-100';
    if (s?.includes('OCUPADA')) return 'bg-rose-500 text-white shadow-rose-100';
    return 'bg-slate-400 text-white';
  };

  const getStatusIcon = (status: string) => {
    const s = status?.toUpperCase();
    if (s?.includes('REFORMA') || s?.includes('AGUARDANDO O.S.')) return <Hammer className="w-3 h-3" />;
    if (s?.includes('AGUARDANDO')) return <Clock className="w-3 h-3" />;
    if (s?.includes('JURIDICO') || s?.includes('JURÍDICO')) return <Gavel className="w-3 h-3" />;
    if (s?.includes('FINALIZADA')) return <CheckCircle2 className="w-3 h-3" />;
    if (s?.includes('OCUPADA')) return <User className="w-3 h-3" />;
    if (s?.includes('DESOCUPADA') || s?.includes('DISPONÍVEL') || s?.includes('DISPONIVEL')) return <CheckCircle2 className="w-3 h-3" />;
    return <AlertCircle className="w-3 h-3" />;
  };

  const getModelIcon = (modelo: string) => {
    const m = modelo?.toUpperCase();
    if (m?.includes('APARTAMENTO')) return <Building2 className="w-5 h-5" />;
    if (m?.includes('CASA')) return <Home className="w-5 h-5" />;
    if (m?.includes('FLAT')) return <Hotel className="w-5 h-5" />;
    return <Building2 className="w-5 h-5" />;
  };

  const handleStatusChange = (id: string, newStatus: string) => {
    const motivo = window.prompt(`Alterando status para ${newStatus}. Adicione um comentário se necessário:`) || '';
    updateStatusMutation.mutate({ id, status: newStatus, motivo });
  };

  const handleOcupacaoToggle = (id: string, current: string) => {
    const next = current === 'OCUPADO' ? 'DESOCUPADO' : 'OCUPADO';
    const motivo = window.prompt(`Troca de ocupação para ${next}. Informe o motivo (ex: Novo morador):`) || '';
    updateOcupacaoMutation.mutate({ id, ocupacao: next, motivo });
  };

  const updateFilters = (newFilters: any) => {
    setFilters(prev => ({ ...prev, ...newFilters }));
    setPage(1); // Reset to page 1 on filter change
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Header & Stats Section */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
             <div className="p-3 bg-brand-gold/10 rounded-2xl">
               <Building2 className="w-6 h-6 text-brand-gold" />
             </div>
             <div>
               <h1 className="text-3xl font-black text-slate-800 tracking-tight italic">Gestão de Imóveis (CRM)</h1>
               <p className="text-slate-500 font-medium text-sm">Controle de portfólio e identidade dos imóveis.</p>
             </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-4">
           <div className="bg-white px-6 py-4 rounded-3xl border border-slate-200 shadow-sm flex items-center gap-4">
              <div className="w-10 h-10 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-500">
                 <LayoutGrid className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">Total</p>
                <p className="text-xl font-black text-slate-800">{stats.total}</p>
              </div>
           </div>
           
           <div className="bg-white px-6 py-4 rounded-3xl border border-slate-200 shadow-sm flex items-center gap-4">
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-500">
                 <Zap className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">Em Obras</p>
                <p className="text-xl font-black text-slate-800">{stats.emObras}</p>
              </div>
           </div>

           <div className="bg-white px-6 py-4 rounded-3xl border border-slate-200 shadow-sm flex items-center gap-4">
              <div className="w-10 h-10 rounded-2xl bg-sky-50 flex items-center justify-center text-sky-500">
                 <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">Disponíveis</p>
                <p className="text-xl font-black text-slate-800">{stats.disponiveis}</p>
              </div>
           </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-[2rem] border border-slate-200 shadow-sm flex flex-col xl:flex-row gap-4 items-center">
        <div className="flex-1 relative w-full">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text" 
            placeholder="Buscar por identificação ou endereço..."
            value={filters.search}
            onChange={(e) => updateFilters({ search: e.target.value })}
            className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border-none rounded-2xl text-sm font-bold focus:ring-2 focus:ring-brand-gold/20 outline-none transition-all placeholder:text-slate-400"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
          <select 
            value={filters.modelo}
            onChange={(e) => updateFilters({ modelo: e.target.value })}
            className="bg-slate-50 border-none rounded-2xl py-3.5 px-4 text-xs font-black uppercase tracking-wider outline-none focus:ring-2 focus:ring-brand-gold/20"
          >
            <option value="Todos">Todos os Modelos</option>
            <option value="CASA AMEC">Casa AMEC</option>
            <option value="IMPERIAL">Imperial</option>
            <option value="FLAT">Flat</option>
            <option value="APARTAMENTO">Apartamento</option>
          </select>

          <select 
            value={filters.status}
            onChange={(e) => updateFilters({ status: e.target.value })}
            className="bg-slate-50 border-none rounded-2xl py-3.5 px-4 text-xs font-black uppercase tracking-wider outline-none focus:ring-2 focus:ring-brand-gold/20"
          >
            <option value="Todos">Todos os Status</option>
            <option value="OCUPADA">Ocupada</option>
            <option value="DESOCUPADA">Desocupada</option>
            <option value="DISPONÍVEL">Disponível</option>
            <option value="EM OBRAS">Em Obras / Reforma</option>
            <option value="JURÍDICO">Jurídico</option>
            <option value="REFORMA FINALIZADA">Finalizados</option>
          </select>

          <div className="flex items-center bg-slate-100 p-1 rounded-2xl ml-auto">
            <button 
              onClick={() => setViewMode('grid')}
              className={`p-2.5 rounded-xl transition-all ${viewMode === 'grid' ? 'bg-white text-brand-gold shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}>
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button 
              onClick={() => setViewMode('list')}
              className={`p-2.5 rounded-xl transition-all ${viewMode === 'list' ? 'bg-white text-brand-gold shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}>
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 animate-pulse">
           {[...Array(8)].map((_, i) => (
             <div key={i} className="h-64 bg-slate-200 rounded-[2rem]"></div>
           ))}
        </div>
      ) : imoveis.length === 0 ? (
        <div className="py-32 text-center bg-white rounded-[3rem] border-2 border-dashed border-slate-200">
           <AlertCircle className="w-16 h-16 text-slate-300 mx-auto mb-4" />
           <p className="text-xl font-black text-slate-400 tracking-tight">Nenhum imóvel encontrado.</p>
           <p className="text-slate-500 font-medium">Tente ajustar seus filtros de busca.</p>
        </div>
      ) : (
        <div className={viewMode === 'grid' 
          ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6" 
          : "space-y-4"
        }>
          {imoveis.map((imovel: any) => (
            <div 
              key={imovel.id} 
              className={`group bg-white rounded-[2rem] border border-slate-200 shadow-sm hover:shadow-2xl hover:border-brand-gold/50 transition-all duration-500 overflow-hidden flex flex-col ${
                viewMode === 'list' ? 'flex-row items-center p-4' : ''
              }`}
            >
              {/* Card Header (Image Mockup/Icon) */}
              <div className={`relative bg-slate-100 flex items-center justify-center p-12 transition-all group-hover:bg-slate-50 ${
                viewMode === 'list' ? 'p-6 rounded-2xl mr-6' : 'h-40'
              }`}>
                {getModelIcon(imovel.modelo)}
                
                {/* Inline Status Dropdown */}
                <div className="absolute top-4 right-4 group/status">
                  <select
                    value={imovel.status}
                    onChange={(e) => handleStatusChange(imovel.id, e.target.value)}
                    className={`appearance-none outline-none px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-tighter flex items-center gap-1.5 shadow-sm transform group-hover:scale-105 transition-all cursor-pointer ${getStatusColor(imovel.status)}`}
                  >
                    <option value={imovel.status}>{imovel.status}</option>
                    <option value="OCUPADA">OCUPADA</option>
                    <option value="DESOCUPADA">DESOCUPADA</option>
                    <option value="DISPONÍVEL">DISPONÍVEL</option>
                    <option value="AGUARDANDO O.S.">AGUARDANDO O.S.</option>
                    <option value="EM REFORMA">EM REFORMA</option>
                    <option value="JURÍDICO">JURÍDICO</option>
                    <option value="REFORMA FINALIZADA">FINALIZADA</option>
                  </select>
                </div>

                {/* Inline Ocupação Toggle */}
                <button 
                  onClick={() => handleOcupacaoToggle(imovel.id, imovel.ocupacao)}
                  className={`absolute bottom-4 left-4 p-2 rounded-lg shadow-lg transition-all ${imovel.ocupacao === 'OCUPADO' ? 'bg-rose-500 text-white' : 'bg-slate-200 text-slate-400 hover:bg-emerald-500 hover:text-white'}`}
                  title={imovel.ocupacao === 'OCUPADO' ? "Marcar como Desocupado" : "Marcar como Ocupado"}
                >
                  {updateOcupacaoMutation.isPending && updateOcupacaoMutation.variables?.id === imovel.id ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : imovel.ocupacao === 'OCUPADO' ? (
                    <User className="w-3 h-3" />
                  ) : (
                    <ArrowRightLeft className="w-3 h-3" />
                  )}
                </button>
              </div>

              {/* Card Info */}
              <div className={`p-6 flex-1 flex flex-col justify-between space-y-4 ${
                viewMode === 'list' ? 'p-0 flex-row items-center space-y-0' : ''
              }`}>
                <div className="space-y-1">
                  <h3 className="text-lg font-black text-slate-800 tracking-tight group-hover:text-brand-gold transition-colors">{imovel.complemento}</h3>
                  <div className="flex items-center gap-2 text-slate-400 font-bold text-[10px] uppercase tracking-wider">
                    <MapPin className="w-3 h-3 text-brand-gold" />
                    {imovel.bairro}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                   <div className="space-y-0.5">
                      <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest leading-none">Tipo / Ocupação</p>
                      <p className="text-xs font-bold text-slate-600 italic leading-none">{imovel.modelo || 'Não Definido'} • {imovel.ocupacao}</p>
                   </div>
                   
                   <Link 
                     href={`/imoveis/${imovel.id}`}
                     className="w-10 h-10 bg-slate-50 text-slate-400 rounded-2xl flex items-center justify-center hover:bg-brand-gold hover:text-white transition-all transform group-hover:translate-x-1 shadow-sm"
                     title="Ver Identidade do Imóvel"
                   >
                     <ChevronRight className="w-5 h-5" />
                   </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Real Pagination */}
      {!isLoading && totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-8">
           <button 
             disabled={page === 1}
             onClick={() => setPage(p => Math.max(1, p - 1))}
             className={`px-5 py-2.5 bg-white border border-slate-200 rounded-xl font-bold flex items-center gap-2 transition-colors ${page === 1 ? 'text-slate-300' : 'text-slate-600 hover:bg-slate-50'}`}
           >
             <ChevronLeft className="w-4 h-4" /> Anterior
           </button>
           
           <div className="flex gap-1">
             {[...Array(Math.min(5, totalPages))].map((_, i) => {
               // Show pages around the current page
               let pageNum = page;
               if (totalPages <= 5) {
                 pageNum = i + 1;
               } else {
                 if (page <= 3) pageNum = i + 1;
                 else if (page >= totalPages - 2) pageNum = totalPages - 4 + i;
                 else pageNum = page - 2 + i;
               }
               
               return (
                 <button 
                   key={pageNum}
                   onClick={() => setPage(pageNum)}
                   className={`w-10 h-10 rounded-xl font-black transition-all ${page === pageNum ? 'bg-brand-gold text-white shadow-lg shadow-brand-gold/20' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                 >
                   {pageNum}
                 </button>
               );
             })}
           </div>
           
           <button 
             disabled={page === totalPages}
             onClick={() => setPage(p => Math.min(totalPages, p + 1))}
             className={`px-5 py-2.5 bg-white border border-slate-200 rounded-xl font-bold flex items-center gap-2 transition-colors ${page === totalPages ? 'text-slate-300' : 'text-slate-600 hover:bg-slate-50'}`}
           >
             Próxima <ChevronRight className="w-4 h-4" />
           </button>
        </div>
      )}
    </div>
  );
}
