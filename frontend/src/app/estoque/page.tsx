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
    <div className="space-y-8 max-w-[1600px] mx-auto pb-10 animate-in fade-in duration-700">
      
      {/* HEADER DE ESTOQUE */}
      <div className="bg-slate-900 rounded-[2.5rem] p-8 md:p-10 shadow-2xl relative overflow-hidden border border-slate-800">
        <div className="absolute top-0 right-0 w-1/3 h-full bg-gradient-to-l from-brand-gold/10 to-transparent pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div className={`p-3 rounded-2xl shadow-lg transition-all ${isSandbox ? 'bg-rose-500 shadow-rose-500/20' : 'bg-brand-gold shadow-brand-gold/20'}`}>
                {isSandbox ? <Beaker className="w-6 h-6 text-white" /> : <Package className="w-6 h-6 text-slate-900" />}
              </div>
              <div>
                <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight italic">
                  {isSandbox ? 'Ambiente de ' : 'Gestão de '}
                  <span className={isSandbox ? 'text-rose-400' : 'text-brand-gold'}>{isSandbox ? 'Testes' : 'Insumos'}</span>
                </h1>
                <p className="text-slate-400 text-sm font-bold uppercase tracking-[0.3em]">
                  {isSandbox ? 'Área Segura • Simulação de Treinamento' : 'Logística & Controle Financeiro de Obra'}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
             <div className="px-6 py-3 bg-slate-800/50 rounded-2xl border border-slate-700 backdrop-blur-md text-center">
                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Valor em Estoque</p>
                <p className="text-2xl font-black text-white italic">
                  {formatCurrency(inventory.reduce((acc, item) => acc + ((item.estoque?.[0]?.quantidade || 0) * (item.preco_unitario || 0)), 0))}
                </p>
             </div>
             <button 
               onClick={() => setShowCreateModal(true)}
               className="flex items-center gap-2 px-6 py-4 bg-brand-gold text-slate-900 rounded-2xl font-black text-xs uppercase tracking-widest hover:scale-105 active:scale-95 transition-all shadow-lg shadow-brand-gold/20"
             >
                <Plus className="w-4 h-4" /> Cadastrar Insumo
             </button>
          </div>
        </div>
      </div>

      {/* FILTROS E PESQUISA */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3 flex flex-col md:flex-row items-center gap-4">
          <div className="relative flex-1 group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-brand-gold transition-colors" />
            <input 
              type="text" 
              placeholder="Buscar material pelo nome..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-6 py-4 bg-white rounded-2xl border border-slate-200 outline-none focus:border-brand-gold focus:ring-4 focus:ring-brand-gold/5 transition-all font-medium"
            />
          </div>
          <div className="flex items-center gap-2 bg-white p-1.5 rounded-2xl border border-slate-200 min-w-[200px]">
            <Filter className="w-4 h-4 text-slate-400 ml-3" />
            <select 
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="bg-transparent text-slate-600 text-[10px] font-black uppercase tracking-widest px-4 py-2 outline-none cursor-pointer hover:text-brand-gold transition-colors flex-1"
            >
              {categories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>
        <button className="flex items-center justify-center gap-2 py-4 bg-slate-50 text-slate-500 rounded-2xl border border-slate-200 font-black text-[10px] uppercase tracking-widest hover:bg-slate-100 transition-colors">
          <FileDown className="w-4 h-4" /> Exportar Inventário
        </button>
      </div>

      {/* LISTA DE INSUMOS */}
      <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-xl overflow-hidden p-2">
         {loading ? (
           <div className="py-20 flex flex-col items-center justify-center gap-4">
              <div className="w-12 h-12 border-4 border-brand-gold border-t-transparent rounded-full animate-spin" />
              <p className="text-slate-400 font-bold animate-pulse">Consultando almoxarifado...</p>
           </div>
         ) : filteredItems.length === 0 ? (
           <div className="py-20 flex flex-col items-center justify-center gap-6">
              <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center text-slate-300">
                 <Package className="w-10 h-10" />
              </div>
              <div className="text-center space-y-2">
                 <h3 className="text-xl font-black text-slate-800 tracking-tight">Nenhum insumo encontrado</h3>
                 <p className="text-slate-400 text-sm italic">Tente ajustar seus filtros ou cadastre um novo material.</p>
              </div>
           </div>
         ) : (
           <div className="overflow-x-auto">
             <table className="w-full text-left border-collapse">
               <thead>
                 <tr className="bg-slate-50 shadow-sm">
                   <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Material / Especificação</th>
                   <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Categoria</th>
                   <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Saldos & Alertas</th>
                   <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Preço Médio</th>
                   <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Ações</th>
                 </tr>
               </thead>
               <tbody className="divide-y divide-slate-100">
                 {filteredItems.map((item) => {
                   const status = getStockStatus(item);
                   const qty = item.estoque?.[0]?.quantidade || 0;
                   return (
                     <tr key={item.id} className="hover:bg-slate-50/50 transition-all group">
                       <td className="px-8 py-6">
                         <div className="flex items-center gap-4">
                           <div className={`p-3 rounded-xl bg-slate-100 text-slate-400 group-hover:bg-brand-gold group-hover:text-slate-900 transition-all ${qty <= 0 ? 'opacity-50' : ''}`}>
                             <Layers className="w-5 h-5 text-current" />
                           </div>
                           <div className="space-y-0.5">
                             <p className="font-black text-slate-800 tracking-tight italic group-hover:text-brand-gold transition-colors">{item.nome}</p>
                             <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Unid: {item.unidade_medida}</p>
                           </div>
                         </div>
                       </td>
                       <td className="px-8 py-6">
                         <span className="text-[10px] font-black text-blue-600 bg-blue-50 px-3 py-1 rounded-lg border border-blue-100 border-b-2">
                           {item.category || item.categoria?.toUpperCase()}
                         </span>
                       </td>
                       <td className="px-8 py-6">
                         <div className="space-y-2">
                           <div className="flex items-center justify-between min-w-[140px]">
                             <span className={`text-lg font-black tracking-tighter ${status.color}`}>
                               {qty} {item.unidade_medida}
                             </span>
                             <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${status.bg} ${status.color} border ${status.border}`}>
                               {status.label}
                             </span>
                           </div>
                           {qty <= (item.estoque_minimo || 0) && qty > 0 && (
                             <div className="flex items-center gap-1.5 text-rose-500">
                               <AlertTriangle className="w-3 h-3" />
                               <span className="text-[9px] font-bold uppercase tracking-widest italic">Reposição Urgente (Min: {item.estoque_minimo})</span>
                             </div>
                           )}
                         </div>
                       </td>
                       <td className="px-8 py-6 text-center">
                         <p className="text-sm font-black text-slate-800 italic">{formatCurrency(item.preco_unitario)}</p>
                         <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Ref: Última Compra</p>
                       </td>
                       <td className="px-8 py-6">
                         <div className="flex items-center justify-center gap-2">
                           <button 
                             onClick={() => {
                               setSelectedInsumo(item);
                               setMoveType('SAIDA');
                               setShowMoveModal(true);
                             }}
                             className="p-2.5 bg-rose-50 text-rose-600 rounded-xl hover:bg-rose-500 hover:text-white transition-all shadow-sm"
                             title="Registrar Saída/Uso"
                           >
                             <TrendingDown className="w-4 h-4" />
                           </button>
                           <button 
                             onClick={() => {
                               setSelectedInsumo(item);
                               setMoveType('ENTRADA');
                               setShowMoveModal(true);
                             }}
                             className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl hover:bg-emerald-500 hover:text-white transition-all shadow-sm"
                             title="Registrar Entrada"
                           >
                             <TrendingUp className="w-4 h-4" />
                           </button>
                           <button className="p-2.5 bg-slate-50 text-slate-400 rounded-xl hover:bg-slate-200 transition-all shadow-sm">
                             <History className="w-4 h-4" />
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
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-300">
           <div className="bg-white w-full max-w-xl rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-500">
              <form onSubmit={handleCreateInsumo} className="p-10 space-y-8">
                 <div className="flex items-center justify-between">
                    <div className="space-y-1">
                       <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Catálogo de Obras</p>
                       <h3 className="text-2xl font-black text-slate-800 italic tracking-tight uppercase">Novo Insumo Serra Sul</h3>
                    </div>
                    <button type="button" onClick={() => setShowCreateModal(false)} className="p-2 text-slate-400 hover:text-slate-600 transition-colors">
                       <X className="w-6 h-6" />
                    </button>
                 </div>

                 <div className="space-y-6">
                    <div className="space-y-2">
                       <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Nome do Material / Especificação</label>
                       <input 
                         type="text" 
                         required
                         placeholder="Ex: Cimento CPII-32 (Saco 50kg)"
                         className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none font-bold text-slate-800 placeholder:text-slate-300 focus:border-brand-gold transition-all"
                         value={newInsumo.nome}
                         onChange={(e) => setNewInsumo({...newInsumo, nome: e.target.value})}
                       />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                       <div className="space-y-2">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Categoria</label>
                          <select 
                            className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl font-bold text-slate-700"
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
                       <div className="space-y-2">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Unidade</label>
                          <select 
                            className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl font-bold text-slate-700"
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
                       <div className="space-y-2">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Preço Unitário (R$)</label>
                          <input 
                            type="number" 
                            step="0.01"
                            className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl font-black text-slate-800"
                            value={newInsumo.preco_unitario || ''}
                            onChange={(e) => setNewInsumo({...newInsumo, preco_unitario: Number(e.target.value)})}
                          />
                       </div>
                       <div className="space-y-2">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Estoque Mínimo (Alerta)</label>
                          <input 
                            type="number" 
                            className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl font-black text-rose-500"
                            value={newInsumo.estoque_minimo || ''}
                            onChange={(e) => setNewInsumo({...newInsumo, estoque_minimo: Number(e.target.value)})}
                          />
                       </div>
                    </div>
                 </div>

                 <div className="flex gap-4">
                    <button 
                      type="submit"
                      disabled={isSubmitting}
                      className="flex-1 py-5 bg-slate-900 text-white rounded-3xl font-black text-xs uppercase tracking-widest hover:bg-black transition-all shadow-xl flex items-center justify-center gap-2"
                    >
                       {isSubmitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                       Cadastrar Material
                    </button>
                    <button 
                      type="button"
                      onClick={() => setShowCreateModal(false)}
                      className="px-8 py-5 bg-white border border-slate-200 text-slate-400 rounded-3xl font-black text-xs uppercase hover:bg-slate-50 transition-all font-bold"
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
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-300">
           <div className="bg-white w-full max-w-lg rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 slide-in-from-bottom-10 duration-500 border border-white/20">
              <form onSubmit={handleMovement} className="p-10 space-y-8">
                 <div className="flex items-center justify-between">
                    <div className="space-y-1">
                       <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Movimentação de Estoque</p>
                       <h3 className="text-2xl font-black text-slate-800 italic tracking-tight uppercase">{selectedInsumo.nome}</h3>
                    </div>
                    <div className={`p-4 rounded-2xl ${moveType === 'ENTRADA' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                       <ArrowRightLeft className="w-6 h-6" />
                    </div>
                 </div>

                 <div className="space-y-6">
                    <div className="grid grid-cols-2 gap-4">
                       <div className="space-y-2">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Tipo de Operação</label>
                          <select 
                            value={moveType}
                            onChange={(e) => setMoveType(e.target.value as any)}
                            className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none font-bold text-slate-700"
                          >
                             <option value="ENTRADA">ENTRADA (Compra)</option>
                             <option value="SAIDA">SAÍDA (Consumo)</option>
                          </select>
                       </div>
                       <div className="space-y-2">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Quantidade ({selectedInsumo.unidade_medida})</label>
                          <input 
                            type="number" 
                            required
                            step="0.01"
                            placeholder="0.00"
                            value={moveQty || ''}
                            onChange={(e) => setMoveQty(Number(e.target.value))}
                            className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none font-black text-slate-900 placeholder:text-slate-300"
                          />
                       </div>
                    </div>

                    {moveType === 'ENTRADA' && (
                       <div className="space-y-2">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Preço Unitário (R$)</label>
                          <div className="relative">
                             <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                             <input 
                               type="number" 
                               step="0.01"
                               value={movePrice || ''}
                               onChange={(e) => setMovePrice(Number(e.target.value))}
                               className="w-full pl-10 pr-4 py-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none font-black text-slate-900"
                             />
                          </div>
                       </div>
                    )}
                 </div>

                 <div className="flex gap-4 pt-4">
                    <button 
                      type="submit"
                      disabled={isSubmitting}
                      className="flex-1 py-5 bg-slate-900 text-white rounded-3xl font-black text-xs uppercase tracking-widest hover:bg-black transition-all active:scale-[0.98] shadow-xl flex items-center justify-center gap-2"
                    >
                       {isSubmitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Package className="w-4 h-4" />}
                       Confirmar Operação
                    </button>
                    <button 
                      type="button"
                      onClick={() => setShowMoveModal(false)}
                      className="px-8 py-5 bg-white border border-slate-200 text-slate-400 rounded-3xl font-black text-xs uppercase hover:bg-slate-50 transition-all font-bold"
                    >
                       Voltar
                    </button>
                 </div>
              </form>
           </div>
        </div>
      )}
    </div>
  );
}
