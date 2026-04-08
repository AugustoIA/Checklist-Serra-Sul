'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Package, 
  ArrowRightLeft, 
  Search, 
  Plus, 
  Filter, 
  FileDown, 
  AlertTriangle, 
  TrendingDown, 
  TrendingUp,
  History,
  CheckCircle2,
  DollarSign,
  Layers,
  Archive,
  RefreshCw,
  X
} from 'lucide-react';
import { fetchInventory, recordStockMovement, createInsumo } from '@/app/actions/inventory.actions';
import { formatCurrency } from '@/lib/utils/currency';
import { toast } from 'sonner';
import { useSandbox } from '@/context/SandboxContext';
import { Beaker } from 'lucide-react';

export default function EstoquePage() {
  const { isSandbox } = useSandbox();
  const [inventory, setInventory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('TODOS');
  
  // Modal states
  const [showMoveModal, setShowMoveModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedInsumo, setSelectedInsumo] = useState<any>(null);
  const [moveType, setMoveType] = useState<'ENTRADA' | 'SAIDA'>('ENTRADA');
  const [moveQty, setMoveQty] = useState(0);
  const [movePrice, setMovePrice] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // New Insumo State
  const [newInsumo, setNewInsumo] = useState({
    nome: '',
    categoria: 'CIMENTOS',
    unidade_medida: 'UN',
    preco_unitario: 0,
    estoque_minimo: 10
  });

  const loadData = async () => {
    setLoading(true);
    const res = await fetchInventory(isSandbox);
    if (res.success) setInventory(res.data || []);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [isSandbox]);

  const handleCreateInsumo = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    const res = await createInsumo({ ...newInsumo, is_sandbox: isSandbox });
    if (res.success) {
      toast.success('Material cadastrado com sucesso!');
      setShowCreateModal(false);
      loadData();
    } else {
      toast.error('Erro ao cadastrar material.');
    }
    setIsSubmitting(false);
  };

  const filteredItems = useMemo(() => {
    return inventory.filter(item => {
      const matchSearch = item.nome.toLowerCase().includes(searchTerm.toLowerCase());
      const matchCategory = filterCategory === 'TODOS' || item.categoria === filterCategory;
      return matchSearch && matchCategory;
    });
  }, [inventory, searchTerm, filterCategory]);

  const categories = ['TODOS', ...new Set(inventory.map(i => i.categoria).filter(Boolean))];

  const handleMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInsumo || moveQty <= 0) return;

    setIsSubmitting(true);
    const res = await recordStockMovement({
      insumo_id: selectedInsumo.id,
      tipo: moveType,
      quantidade: moveQty,
      valor_historico: moveType === 'ENTRADA' ? movePrice : selectedInsumo.preco_unitario,
      motivo: moveType === 'ENTRADA' ? 'Entrada via Ajuste de Estoque' : 'Saída Manutenção Serra Sul',
      responsavel: 'Gestor Administrativo',
      is_sandbox: isSandbox
    });

    if (res.success) {
      toast.success(`${moveType} registrada com sucesso!`);
      setShowMoveModal(false);
      loadData();
    } else {
      toast.error('Falha ao registrar movimentação.');
    }
    setIsSubmitting(false);
  };

  const getStockStatus = (item: any) => {
    const qty = item.estoque?.[0]?.quantidade || 0;
    if (qty <= 0) return { label: 'Esgotado', color: 'text-rose-600', bg: 'bg-rose-50', border: 'border-rose-100' };
    if (qty <= (item.estoque_minimo || 0)) return { label: 'Estoque Baixo', color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-100' };
    return { label: 'Em Estoque', color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-100' };
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10 animate-in fade-in duration-700 mt-6">
      
      {/* HEADER DE ESTOQUE */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white p-4 border border-slate-200 rounded-sm shadow-sm transition-all">
        <div className={`border-l-4 pl-4 ${isSandbox ? 'border-rose-500' : 'border-brand-green'}`}>
          <h1 className="text-xl font-black text-slate-800 uppercase tracking-widest flex items-center gap-2">
            {isSandbox ? <Beaker className="w-5 h-5 text-rose-500" /> : <Package className="w-5 h-5 text-brand-gold" />}
            {isSandbox ? 'Ambiente de Testes' : 'Gestão de Insumos'}
          </h1>
          <p className="text-slate-400 font-bold uppercase tracking-widest text-[9px] mt-0.5">
            {isSandbox ? 'Área Segura • Simulação' : 'Logística & Controle Financeiro de Obra'}
          </p>
        </div>

        <div className="flex flex-col md:flex-row md:items-center gap-4">
           {/* Valor em Estoque Indicator */}
           <div className="flex flex-col min-w-[140px] bg-slate-50 p-2 rounded-sm border border-slate-100">
              <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Valor em Estoque</p>
              <p className={`text-lg font-black leading-none ${isSandbox ? 'text-rose-600' : 'text-emerald-600'}`}>
                {formatCurrency(inventory.reduce((acc, item) => acc + ((item.estoque?.[0]?.quantidade || 0) * (item.preco_unitario || 0)), 0))}
              </p>
           </div>
           
           <button 
             onClick={() => setShowCreateModal(true)}
             className={`flex items-center gap-2 px-4 py-2 text-white rounded-sm font-black text-[9px] uppercase tracking-widest hover:opacity-90 transition-all shadow-sm ${isSandbox ? 'bg-rose-500' : 'bg-brand-navy'}`}
           >
              <Plus className="w-3 h-3" /> Cadastrar Insumo
           </button>
        </div>
      </div>

      {/* FILTROS E PESQUISA */}
      <div className="bg-white rounded-sm border border-slate-200 shadow-sm p-4 flex flex-col md:flex-row items-center gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text" 
            placeholder="Buscar material pelo nome..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 rounded-sm border border-slate-200 outline-none focus:border-brand-gold/50 transition-all font-bold text-xs text-slate-800"
          />
        </div>
        <div className="flex items-center gap-2 bg-slate-50 p-1 rounded-sm border border-slate-200 min-w-[200px]">
          <Filter className="w-3.5 h-3.5 text-slate-400 ml-2" />
          <select 
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="bg-transparent text-slate-600 text-[9px] font-black uppercase tracking-widest px-2 py-1 outline-none cursor-pointer hover:text-brand-gold transition-colors flex-1"
          >
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <button className="flex items-center justify-center gap-1.5 px-4 py-2 bg-slate-50 text-slate-600 rounded-sm border border-slate-200 font-black text-[9px] uppercase tracking-widest hover:bg-slate-100 transition-colors">
          <FileDown className="w-3 h-3 text-slate-400" /> Exportar
        </button>
      </div>

      {/* LISTA DE INSUMOS */}
      <div className="bg-white rounded-sm border border-slate-200 shadow-sm overflow-hidden min-h-[500px]">
         {loading ? (
           <div className="py-20 flex flex-col items-center justify-center gap-4 text-slate-400">
              <RefreshCw className="w-6 h-6 animate-spin" />
              <p className="text-[10px] font-black uppercase tracking-widest">Consultando almoxarifado...</p>
           </div>
         ) : filteredItems.length === 0 ? (
           <div className="py-20 flex flex-col items-center justify-center gap-4">
              <div className="p-4 bg-slate-50 rounded-sm border border-slate-200 text-slate-300">
                 <Package className="w-8 h-8" />
              </div>
              <div className="text-center space-y-1">
                 <h3 className="font-black text-slate-600 uppercase tracking-widest text-[11px]">Nenhum insumo encontrado</h3>
                 <p className="text-slate-400 text-[10px] uppercase font-bold tracking-widest">Ajuste os filtros ou cadastre um material</p>
              </div>
           </div>
         ) : (
           <div className="overflow-x-auto">
             <table className="w-full text-left border-collapse min-w-[900px]">
               <thead>
                 <tr className="bg-slate-100/50">
                   <th className="px-6 py-4 text-[9px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-200">Material / Especificação</th>
                   <th className="px-6 py-4 text-[9px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-200">Categoria</th>
                   <th className="px-6 py-4 text-[9px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-200">Saldos & Alertas</th>
                   <th className="px-6 py-4 text-[9px] font-black text-slate-500 uppercase tracking-widest text-center border-b border-slate-200">Preço Médio</th>
                   <th className="px-6 py-4 text-[9px] font-black text-slate-500 uppercase tracking-widest text-center border-b border-slate-200">Ações Operacionais</th>
                 </tr>
               </thead>
               <tbody className="divide-y divide-slate-100">
                 {filteredItems.map((item) => {
                   const status = getStockStatus(item);
                   const qty = item.estoque?.[0]?.quantidade || 0;
                   return (
                     <tr key={item.id} className="hover:bg-slate-50/70 transition-all group">
                       <td className="px-6 py-4">
                         <div className="flex items-center gap-3">
                           <div className={`p-2 rounded-sm bg-slate-50 border border-slate-200 text-slate-400 group-hover:bg-brand-navy group-hover:border-brand-navy group-hover:text-white transition-all ${qty <= 0 ? 'opacity-50' : ''}`}>
                             <Layers className="w-4 h-4 text-current" />
                           </div>
                           <div className="space-y-0.5">
                             <p className="font-black text-xs text-slate-800 tracking-tight uppercase group-hover:text-brand-navy transition-colors">{item.nome}</p>
                             <p className="text-[9px] text-slate-400 font-black uppercase tracking-widest">Unid: {item.unidade_medida}</p>
                           </div>
                         </div>
                       </td>
                       <td className="px-6 py-4">
                         <span className="text-[8px] font-black text-blue-600 bg-blue-50 px-2 py-0.5 rounded-sm border border-blue-100 uppercase tracking-widest">
                           {item.category || item.categoria}
                         </span>
                       </td>
                       <td className="px-6 py-4">
                         <div className="space-y-1.5">
                           <div className="flex items-center gap-3">
                             <span className={`text-base font-black tracking-tight leading-none ${status.color}`}>
                               {qty} {item.unidade_medida}
                             </span>
                             <span className={`text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-sm ${status.bg} ${status.color} border ${status.border}`}>
                               {status.label}
                             </span>
                           </div>
                           {qty <= (item.estoque_minimo || 0) && qty > 0 && (
                             <div className="flex items-center gap-1.5 text-rose-500">
                               <AlertTriangle className="w-3 h-3" />
                               <span className="text-[8px] font-black uppercase tracking-widest">Reposição Urgente (Min: {item.estoque_minimo})</span>
                             </div>
                           )}
                         </div>
                       </td>
                       <td className="px-6 py-4 text-center">
                         <p className="text-xs font-black text-slate-800 leading-tight">{formatCurrency(item.preco_unitario)}</p>
                         <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mt-0.5">Última Compra</p>
                       </td>
                       <td className="px-6 py-4">
                         <div className="flex items-center justify-center gap-1.5">
                           <button 
                             onClick={() => {
                               setSelectedInsumo(item);
                               setMoveType('SAIDA');
                               setShowMoveModal(true);
                             }}
                             className="p-1.5 bg-rose-50 text-rose-600 rounded-sm border border-rose-100 hover:bg-rose-500 hover:text-white transition-all shadow-sm"
                             title="Registrar Saída/Uso"
                           >
                             <TrendingDown className="w-3.5 h-3.5" />
                           </button>
                           <button 
                             onClick={() => {
                               setSelectedInsumo(item);
                               setMoveType('ENTRADA');
                               setShowMoveModal(true);
                             }}
                             className="p-1.5 bg-emerald-50 text-emerald-600 rounded-sm border border-emerald-100 hover:bg-emerald-500 hover:text-white transition-all shadow-sm"
                             title="Registrar Entrada"
                           >
                             <TrendingUp className="w-3.5 h-3.5" />
                           </button>
                           <button className="p-1.5 bg-slate-50 text-slate-400 rounded-sm border border-slate-200 hover:bg-slate-200 transition-all shadow-sm">
                             <History className="w-3.5 h-3.5" />
                           </button>
                         </div>
                       </td>
                     </tr>
                   );
                 })}
               </tbody>
             </table>
           </div>
         )}
      </div>

      {/* MODAL DE CADASTRO DE INSUMO */}
      {showCreateModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
           <div className="bg-white w-full max-w-lg rounded-sm shadow-xl overflow-hidden animate-in zoom-in-95 duration-200">
              <form onSubmit={handleCreateInsumo} className="p-6 space-y-6">
                 <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                    <div>
                       <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Catálogo Base</p>
                       <h3 className="text-lg font-black text-slate-800 tracking-widest uppercase">Novo Insumo</h3>
                    </div>
                    <button type="button" onClick={() => setShowCreateModal(false)} className="p-1 text-slate-400 hover:text-slate-600 transition-colors">
                       <X className="w-5 h-5" />
                    </button>
                 </div>

                 <div className="space-y-4">
                    <div className="space-y-1.5">
                       <label className="text-[9px] font-black text-slate-600 uppercase tracking-widest">Nome / Especificação</label>
                       <input 
                         type="text" 
                         required
                         placeholder="Ex: Cimento CPII-32 (Saco 50kg)"
                         className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-sm outline-none font-bold text-xs text-slate-800 placeholder:text-slate-400 focus:border-brand-navy transition-all uppercase"
                         value={newInsumo.nome}
                         onChange={(e) => setNewInsumo({...newInsumo, nome: e.target.value.toUpperCase()})}
                       />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                       <div className="space-y-1.5">
                          <label className="text-[9px] font-black text-slate-600 uppercase tracking-widest">Categoria</label>
                          <select 
                            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-sm font-bold text-xs text-slate-700 outline-none"
                            value={newInsumo.categoria}
                            onChange={(e) => setNewInsumo({...newInsumo, categoria: e.target.value})}
                          >
                             <option value="CIMENTOS">CIMENTOS</option>
                             <option value="AREIA_BRITA">AREIA & BRITA</option>
                             <option value="FERRAGENS">FERRAGENS</option>
                             <option value="ELETRICA">ELÉTRICA</option>
                             <option value="HIDRAULICA">HIDRÁULICA</option>
                             <option value="PINTURA">PINTURA</option>
                             <option value="FERRAMENTAS">FERRAMENTAS</option>
                          </select>
                       </div>
                       <div className="space-y-1.5">
                          <label className="text-[9px] font-black text-slate-600 uppercase tracking-widest">Unidade</label>
                          <select 
                            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-sm font-bold text-xs text-slate-700 outline-none"
                            value={newInsumo.unidade_medida}
                            onChange={(e) => setNewInsumo({...newInsumo, unidade_medida: e.target.value})}
                          >
                             <option value="UN">Unidade (UN)</option>
                             <option value="KG">Quilo (KG)</option>
                             <option value="M2">Metro Quadrado (M²)</option>
                             <option value="M3">Metro Cúbico (M³)</option>
                             <option value="CX">Caixa (CX)</option>
                             <option value="BARRA">Barra (BR)</option>
                          </select>
                       </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                       <div className="space-y-1.5">
                          <label className="text-[9px] font-black text-slate-600 uppercase tracking-widest">Preço Ref (R$)</label>
                          <input 
                            type="number" 
                            step="0.01"
                            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-sm font-bold text-xs text-slate-800 outline-none focus:border-brand-navy"
                            value={newInsumo.preco_unitario || ''}
                            onChange={(e) => setNewInsumo({...newInsumo, preco_unitario: Number(e.target.value)})}
                          />
                       </div>
                       <div className="space-y-1.5">
                          <label className="text-[9px] font-black text-slate-600 uppercase tracking-widest">Estoque Mínimo</label>
                          <input 
                            type="number" 
                            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-sm font-bold text-xs text-rose-600 outline-none focus:border-rose-300"
                            value={newInsumo.estoque_minimo || ''}
                            onChange={(e) => setNewInsumo({...newInsumo, estoque_minimo: Number(e.target.value)})}
                          />
                       </div>
                    </div>
                 </div>

                 <div className="flex gap-3 pt-4">
                    <button 
                      type="submit"
                      disabled={isSubmitting}
                      className="flex-1 py-3 bg-brand-navy text-white rounded-sm font-black text-[9px] uppercase tracking-widest hover:bg-slate-800 transition-all shadow-sm flex items-center justify-center gap-2"
                    >
                       {isSubmitting ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Plus className="w-3 h-3" />}
                       Salvar Material
                    </button>
                    <button 
                      type="button"
                      onClick={() => setShowCreateModal(false)}
                      className="px-6 py-3 bg-slate-50 border border-slate-200 text-slate-600 rounded-sm font-black text-[9px] uppercase tracking-widest hover:bg-slate-100 transition-all font-bold"
                    >
                       Cancelar
                    </button>
                 </div>
              </form>
           </div>
        </div>
      )}

      {/* MODAL DE MOVIMENTAÇÃO */}
      {showMoveModal && selectedInsumo && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
           <div className="bg-white w-full max-w-sm rounded-sm shadow-xl overflow-hidden animate-in zoom-in-95 duration-200 border-l-4 border-brand-navy">
              <form onSubmit={handleMovement} className="p-6 space-y-6">
                 <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                    <div>
                       <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Movimentação ({moveType})</p>
                       <h3 className="text-sm font-black text-slate-800 tracking-widest uppercase truncate max-w-[200px]">{selectedInsumo.nome}</h3>
                    </div>
                    <div className={`p-2 rounded-sm border ${moveType === 'ENTRADA' ? 'bg-emerald-50 border-emerald-100 text-emerald-600' : 'bg-rose-50 border-rose-100 text-rose-600'}`}>
                       <ArrowRightLeft className="w-4 h-4" />
                    </div>
                 </div>

                 <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                       <div className="space-y-1.5">
                          <label className="text-[9px] font-black text-slate-600 uppercase tracking-widest">Operação</label>
                          <select 
                            value={moveType}
                            onChange={(e) => setMoveType(e.target.value as any)}
                            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-sm outline-none font-bold text-xs text-slate-700"
                          >
                             <option value="ENTRADA">ENTRADA</option>
                             <option value="SAIDA">SAÍDA</option>
                          </select>
                       </div>
                       <div className="space-y-1.5">
                          <label className="text-[9px] font-black text-slate-600 uppercase tracking-widest">Qtd ({selectedInsumo.unidade_medida})</label>
                          <input 
                            type="number" 
                            required
                            step="0.01"
                            value={moveQty || ''}
                            onChange={(e) => setMoveQty(Number(e.target.value))}
                            className="w-full p-2.5 bg-white border border-slate-200 rounded-sm outline-none font-bold text-xs text-slate-900 focus:border-brand-navy focus:ring-1 focus:ring-brand-navy/20"
                          />
                       </div>
                    </div>

                    {moveType === 'ENTRADA' && (
                       <div className="space-y-1.5">
                          <label className="text-[9px] font-black text-slate-600 uppercase tracking-widest">Preço Uni. Lote (R$)</label>
                          <input 
                            type="number" 
                            step="0.01"
                            value={movePrice || ''}
                            onChange={(e) => setMovePrice(Number(e.target.value))}
                            className="w-full p-2.5 bg-white border border-slate-200 rounded-sm outline-none font-bold text-xs text-emerald-700 focus:border-emerald-500"
                          />
                       </div>
                    )}
                 </div>

                 <div className="flex gap-3 pt-2">
                    <button 
                      type="submit"
                      disabled={isSubmitting}
                      className="flex-1 py-3 bg-brand-navy text-white rounded-sm font-black text-[9px] uppercase tracking-widest hover:bg-slate-800 transition-all flex items-center justify-center gap-2"
                    >
                       {isSubmitting ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Package className="w-3 h-3" />}
                       Confirmar
                    </button>
                    <button 
                      type="button"
                      onClick={() => setShowMoveModal(false)}
                      className="px-4 py-3 bg-slate-50 border border-slate-200 text-slate-600 rounded-sm font-black text-[9px] uppercase hover:bg-slate-100 transition-all"
                    >
                       Cancelar
                    </button>
                 </div>
              </form>
           </div>
        </div>
      )}
    </div>
  );
}
