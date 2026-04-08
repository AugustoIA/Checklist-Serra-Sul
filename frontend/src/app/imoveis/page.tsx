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
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700 max-w-7xl mx-auto pb-10">
      
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 border border-slate-200 rounded-sm mt-6">
        <div className="border-l-4 border-brand-green pl-4">
          <h1 className="text-xl font-bold text-slate-800 uppercase tracking-widest flex items-center gap-2">
            <Building2 className="w-5 h-5 text-brand-gold" />
            Gestão de Imóveis
          </h1>
          <p className="text-slate-400 font-bold uppercase tracking-widest text-[9px] mt-0.5">Sistema de Controle de Portfólio (CRM)</p>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
         <div className="bg-white p-4 rounded-sm border border-slate-200 shadow-sm flex items-center gap-4">
            <div className="p-2.5 bg-slate-100/50 rounded-sm text-slate-700 border border-slate-200"><LayoutGrid className="w-5 h-5" /></div>
            <div>
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Portfólio Total</p>
              <h4 className="text-xl font-black text-slate-800 leading-none">{stats.total}</h4>
            </div>
         </div>
         <div className="bg-white p-4 rounded-sm border border-slate-200 shadow-sm flex items-center gap-4 border-l-[3px] border-l-brand-gold">
            <div className="p-2.5 bg-brand-gold/10 rounded-sm text-brand-gold"><Zap className="w-5 h-5" /></div>
            <div>
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Em Obras ou Reforma</p>
              <h4 className="text-xl font-black text-slate-800 leading-none">{stats.emObras}</h4>
            </div>
         </div>
         <div className="bg-white p-4 rounded-sm border border-slate-200 shadow-sm flex items-center gap-4 border-l-[3px] border-l-emerald-500">
            <div className="p-2.5 bg-emerald-50 rounded-sm text-emerald-600"><CheckCircle2 className="w-5 h-5" /></div>
            <div>
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Unidades Disponíveis</p>
              <h4 className="text-xl font-black text-slate-800 leading-none">{stats.disponiveis}</h4>
            </div>
         </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-slate-50 p-4 rounded-sm border border-slate-200 shadow-sm flex flex-col xl:flex-row gap-4 items-center">
        <div className="flex-1 relative w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text" 
            placeholder="Buscar por identificação ou endereço..."
            value={filters.search}
            onChange={(e) => updateFilters({ search: e.target.value })}
            className="w-full bg-white border border-slate-200 rounded-sm py-2 pl-9 pr-4 text-xs font-bold placeholder:text-slate-400 focus:border-brand-gold/50 outline-none transition-all shadow-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
          <select 
            value={filters.modelo}
            onChange={(e) => updateFilters({ modelo: e.target.value })}
            className="bg-white border border-slate-200 rounded-sm py-2 px-3 text-[10px] font-black uppercase tracking-widest outline-none focus:border-brand-gold/50 shadow-sm"
          >
            <option value="Todos">Todos os Tipos</option>
            <option value="CASA AMEC">Casa AMEC</option>
            <option value="IMPERIAL">Imperial</option>
            <option value="FLAT">Flat</option>
            <option value="APARTAMENTO">Apartamento</option>
          </select>

          <select 
            value={filters.status}
            onChange={(e) => updateFilters({ status: e.target.value })}
            className="bg-white border border-slate-200 rounded-sm py-2 px-3 text-[10px] font-black uppercase tracking-widest outline-none focus:border-brand-gold/50 shadow-sm"
          >
            <option value="Todos">Todos os Status</option>
            <option value="OCUPADA">Ocupada</option>
            <option value="DESOCUPADA">Desocupada</option>
            <option value="DISPONÍVEL">Disponível</option>
            <option value="EM OBRAS">Em Obras/Reforma</option>
            <option value="JURÍDICO">Jurídico</option>
            <option value="REFORMA FINALIZADA">Finalizados</option>
          </select>

          <div className="flex items-center bg-white border border-slate-200 p-0.5 rounded-sm shadow-sm ml-auto">
            <button 
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-sm transition-all ${viewMode === 'grid' ? 'bg-slate-100 text-brand-navy' : 'text-slate-400 hover:text-slate-600'}`}>
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button 
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-sm transition-all ${viewMode === 'list' ? 'bg-slate-100 text-brand-navy' : 'text-slate-400 hover:text-slate-600'}`}>
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 animate-pulse">
           {[...Array(8)].map((_, i) => (
             <div key={i} className="h-40 bg-slate-200 rounded-sm"></div>
           ))}
        </div>
      ) : imoveis.length === 0 ? (
        <div className="py-20 text-center bg-slate-50 rounded-sm border border-slate-200">
           <AlertCircle className="w-12 h-12 text-slate-300 mx-auto mb-4" />
           <p className="text-sm font-black text-slate-400 uppercase tracking-widest">Nenhum imóvel localizado.</p>
           <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">Refine seus filtros de busca para encontrar registros.</p>
        </div>
      ) : (
        <div className={viewMode === 'grid' 
          ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4" 
          : "space-y-3"
        }>
          {imoveis.map((imovel: any) => (
            <div 
              key={imovel.id} 
              className={`group bg-white rounded-sm border border-slate-200 shadow-sm hover:border-brand-gold/40 transition-all duration-300 overflow-hidden flex flex-col ${
                viewMode === 'list' ? 'flex-row items-center' : ''
              }`}
            >
              {/* Card Header (Icon Area) */}
              <div className={`relative bg-slate-50 flex items-center justify-center transition-all border-b border-slate-100 group-hover:bg-slate-100 ${
                viewMode === 'list' ? 'w-24 h-full border-b-0 border-r border-slate-100 py-6 shrink-0' : 'h-28'
              }`}>
                {getModelIcon(imovel.modelo)}
                
                {viewMode === 'grid' && (
                  <>
                    <div className="absolute top-2 right-2">
                      <select
                        value={imovel.status}
                        onChange={(e) => handleStatusChange(imovel.id, e.target.value)}
                        className={`appearance-none outline-none px-2 py-1 rounded-sm text-[8px] font-black uppercase tracking-widest shadow-sm cursor-pointer border border-white/20 ${getStatusColor(imovel.status)}`}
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

                    <button 
                      onClick={() => handleOcupacaoToggle(imovel.id, imovel.ocupacao)}
                      className={`absolute bottom-2 left-2 p-1.5 rounded-sm shadow-sm transition-all border ${imovel.ocupacao === 'OCUPADO' ? 'bg-rose-500 text-white border-rose-600' : 'bg-white text-slate-400 border-slate-200 hover:bg-emerald-500 hover:text-white hover:border-emerald-600'}`}
                      title={imovel.ocupacao === 'OCUPADO' ? "Desocupar Unidade" : "Ocupar Unidade"}
                    >
                      {updateOcupacaoMutation.isPending && updateOcupacaoMutation.variables?.id === imovel.id ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : imovel.ocupacao === 'OCUPADO' ? (
                        <User className="w-3 h-3" />
                      ) : (
                        <ArrowRightLeft className="w-3 h-3" />
                      )}
                    </button>
                  </>
                )}
              </div>

              {/* Card Info */}
              <div className={`p-4 flex-1 flex flex-col justify-between ${
                viewMode === 'list' ? 'flex-row items-center justify-between px-6' : 'space-y-4'
              }`}>
                <div className={`space-y-1 ${viewMode === 'list' ? 'flex-1' : ''}`}>
                  <h3 className="text-sm font-bold text-slate-800 tracking-tight uppercase group-hover:text-brand-navy transition-colors">{imovel.complemento}</h3>
                  <div className="flex items-center gap-1.5 text-slate-400 font-black text-[9px] uppercase tracking-widest">
                    <MapPin className="w-3 h-3 text-brand-gold" />
                    {imovel.bairro}
                  </div>
                </div>

                {viewMode === 'list' && (
                  <div className="hidden lg:flex items-center gap-4 flex-1">
                    <select
                      value={imovel.status}
                      onChange={(e) => handleStatusChange(imovel.id, e.target.value)}
                      className={`appearance-none outline-none px-3 py-1.5 rounded-sm text-[9px] font-black uppercase tracking-widest shadow-sm cursor-pointer border border-white/20 ${getStatusColor(imovel.status)}`}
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
                )}

                <div className={`pt-3 border-slate-100 flex items-center justify-between ${viewMode === 'grid' ? 'border-t' : ''}`}>
                   <div className="space-y-0.5 mr-4">
                      <p className="text-[8px] font-black text-slate-300 uppercase tracking-widest leading-none">Tipologia / Ocupação</p>
                      <p className="text-[10px] font-bold text-slate-600 uppercase tracking-tight leading-none bg-slate-50 px-2 py-1 rounded-sm mt-1 border border-slate-100">{imovel.modelo || 'NÃO ESPECIFICADO'} / {imovel.ocupacao || 'N/A'}</p>
                   </div>
                   
                   <Link 
                     href={`/imoveis/${imovel.id}`}
                     className="w-8 h-8 bg-slate-100 text-slate-500 rounded-sm border border-slate-200 flex items-center justify-center hover:bg-brand-navy hover:text-white hover:border-brand-navy transition-all"
                     title="Acessar Dossiê do Imóvel"
                   >
                     <ChevronRight className="w-4 h-4" />
                   </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Real Pagination */}
      {!isLoading && totalPages > 1 && (
        <div className="flex items-center justify-center gap-1.5 pt-6">
           <button 
             disabled={page === 1}
             onClick={() => setPage(p => Math.max(1, p - 1))}
             className={`px-3 py-2 bg-white border border-slate-200 rounded-sm font-black text-[10px] uppercase tracking-widest transition-colors ${page === 1 ? 'text-slate-300' : 'text-slate-600 hover:bg-slate-50'}`}
           >
             Anterior
           </button>
           
           <div className="flex gap-1">
             {[...Array(Math.min(5, totalPages))].map((_, i) => {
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
                   className={`w-8 h-8 rounded-sm font-black text-[10px] border transition-all ${page === pageNum ? 'bg-brand-navy text-white border-brand-navy shadow-sm' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                 >
                   {pageNum}
                 </button>
               );
             })}
           </div>
           
           <button 
             disabled={page === totalPages}
             onClick={() => setPage(p => Math.min(totalPages, p + 1))}
             className={`px-3 py-2 bg-white border border-slate-200 rounded-sm font-black text-[10px] uppercase tracking-widest transition-colors ${page === totalPages ? 'text-slate-300' : 'text-slate-600 hover:bg-slate-50'}`}
           >
             Próxima
           </button>
        </div>
      )}
    </div>
  );
}
