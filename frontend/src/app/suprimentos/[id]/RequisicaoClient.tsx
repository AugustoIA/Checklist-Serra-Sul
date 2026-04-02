'use client';

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useRequisicao, useCotacoes, useSuprimentos } from '@/hooks/useSupply';
import { 
  ChevronLeft, 
  Package, 
  Truck, 
  DollarSign, 
  Calendar, 
  User, 
  AlertTriangle, 
  CheckCircle2, 
  Plus, 
  Save, 
  History,
  Building2,
  Clock,
  ArrowRight,
  LocateFixed
} from 'lucide-react';
import Link from 'next/link';
import { formatCurrency } from '@/lib/utils/currency';
import { Skeleton } from '@/components/ui/Skeleton';

export default function RequisicaoClient() {
  const { id } = useParams();
  const router = useRouter();
  const { data: req, isLoading: isLoadingReq } = useRequisicao(id as string);
  const { data: cotacoes, isLoading: isLoadingCot } = useCotacoes(id as string);
  const { addCotacao, aprovarCotacao } = useSuprimentos();

  const [isAddingCotacao, setIsAddingCotacao] = useState(false);
  const [newCot, setNewCot] = useState({
    fornecedor_nome: '',
    valor_total: '',
    prazo_entrega_dias: '1',
    condicao_pagamento: 'Boleto 30 dias',
  });

  if (isLoadingReq || isLoadingCot) {
    return (
      <div className="space-y-8 max-w-7xl mx-auto pb-10 mt-6 animate-in fade-in duration-500">
        <Skeleton className="h-20 w-full rounded-3xl" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <Skeleton className="h-[300px] w-full rounded-3xl" />
            <Skeleton className="h-[400px] w-full rounded-3xl" />
          </div>
          <Skeleton className="h-[600px] w-full rounded-3xl" />
        </div>
      </div>
    );
  }

  if (!req) return <div className="p-20 text-center font-black text-slate-400 uppercase tracking-widest">Requisição não encontrada.</div>;

  const handleAddCotacao = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = await addCotacao.mutateAsync({
      requisicao_id: req.id,
      fornecedor_nome: newCot.fornecedor_nome,
      valor_total: parseFloat(newCot.valor_total.replace(',', '.')),
      prazo_entrega_dias: parseInt(newCot.prazo_entrega_dias),
      condicao_pagamento: newCot.condicao_pagamento,
      comprador_nome: 'Gestor (Escritório)'
    });

    if (result.success) {
      setIsAddingCotacao(false);
      setNewCot({ fornecedor_nome: '', valor_total: '', prazo_entrega_dias: '1', condicao_pagamento: 'Boleto 30 dias' });
    } else {
      alert('Erro: ' + result.error);
    }
  };

  const handleAprovar = async (cotacaoId: string) => {
    if (!confirm('Deseja realmente aprovar esta cotação? Isso iniciará o processo de faturamento.')) return;
    const result = await aprovarCotacao.mutateAsync({
      reqId: req.id,
      cotacaoId,
      aprovador: 'Diretoria (Financeiro)'
    });

    if (!result.success) alert('Erro ao aprovar: ' + result.error);
  };

  const statusColors: Record<string, string> = {
    'PENDENTE_COTACAO': 'bg-rose-50 text-rose-600 border-rose-100',
    'EM_COTACAO': 'bg-blue-50 text-blue-600 border-blue-100',
    'AGUARDANDO_COMPRA': 'bg-amber-50 text-amber-600 border-amber-100',
    'ENTREGUE': 'bg-emerald-50 text-emerald-600 border-emerald-100'
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-10 animate-in fade-in duration-500">
      {/* Header */}
      <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-5 text-indigo-600">
          <Truck className="w-32 h-32" />
        </div>
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="flex items-center gap-4">
            <Link href="/suprimentos" className="p-2 hover:bg-slate-100 rounded-xl transition-colors" title="Voltar">
              <ChevronLeft className="w-6 h-6 text-slate-400" />
            </Link>
            <div>
              <div className="flex items-center gap-3 mb-1">
                <h1 className="text-3xl font-black text-slate-800 tracking-tight">{req.numero_requisicao}</h1>
                <span className={`px-4 py-1 text-[10px] font-black rounded-full uppercase tracking-widest border ${statusColors[req.status] || 'bg-slate-50'}`}>
                  {req.status?.replace('_', ' ')}
                </span>
              </div>
              <p className="text-slate-500 font-medium flex items-center gap-2">
                Solicitado por <span className="text-slate-800 font-bold">{req.solicitante}</span> em {new Date(req.created_at).toLocaleDateString('pt-BR')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className={`px-4 py-2 rounded-xl border font-black text-xs uppercase tracking-widest ${req.urgencia === 'ALTA' ? 'bg-rose-50 text-rose-600 border-rose-100 animate-pulse' : 'bg-slate-50 text-slate-500 border-slate-100'}`}>
              Urgência: {req.urgencia}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          {/* Itens da Requisição */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex items-center gap-3">
              <Package className="w-5 h-5 text-indigo-600" />
              <h2 className="text-sm font-black text-slate-800 uppercase tracking-widest">Materiais Solicitados</h2>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {req.requisicao_itens?.map((item: any) => (
                  <div key={item.id} className="p-4 bg-slate-50 border border-slate-100 rounded-2xl flex items-center justify-between group hover:border-indigo-200 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-white rounded-xl shadow-sm flex items-center justify-center text-slate-400 group-hover:text-indigo-500 transition-colors">
                        <Package className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-sm font-black text-slate-800 tracking-tight">{item.descricao}</p>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{item.unidade}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xl font-black text-slate-800">{item.quantidade}</p>
                    </div>
                  </div>
                ))}
              </div>
              
              {req.observacoes && (
                <div className="mt-6 p-4 bg-amber-50 border border-amber-100 rounded-2xl flex gap-3">
                  <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0" />
                  <div>
                    <p className="text-[10px] font-black text-amber-600 uppercase tracking-widest mb-1">Observações do Solicitante</p>
                    <p className="text-sm font-medium text-amber-800 italic leading-relaxed">{req.observacoes}</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Painel de Cotações (A Grande Disputa) */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <DollarSign className="w-5 h-5 text-emerald-600" />
                <h2 className="text-sm font-black text-slate-800 uppercase tracking-widest">Disputa de Preços (Cotações)</h2>
              </div>
              {!isAddingCotacao && req.status !== 'AGUARDANDO_COMPRA' && req.status !== 'ENTREGUE' && (
                <button 
                  onClick={() => setIsAddingCotacao(true)}
                  className="flex items-center gap-2 bg-emerald-50 text-emerald-600 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-100 transition-colors"
                >
                  <Plus className="w-3 h-3" /> Adicionar Cotação
                </button>
              )}
            </div>
            
            <div className="p-6">
              {isAddingCotacao && (
                <form onSubmit={handleAddCotacao} className="mb-8 p-6 bg-emerald-50/30 border border-emerald-100 rounded-3xl space-y-6 animate-in zoom-in-95 duration-300">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[9px] font-black text-emerald-600 uppercase tracking-widest">Fornecedor / Loja</label>
                      <input 
                        required
                        value={newCot.fornecedor_nome}
                        onChange={e => setNewCot({...newCot, fornecedor_nome: e.target.value})}
                        className="w-full bg-white border border-emerald-100 text-slate-800 px-4 py-3 rounded-xl font-bold focus:ring-2 focus:ring-emerald-500/20 outline-none"
                        placeholder="Ex: Leroy Merlin"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[9px] font-black text-emerald-600 uppercase tracking-widest">Valor Total (R$)</label>
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[10px] font-black text-slate-400">R$</span>
                        <input 
                          required
                          value={newCot.valor_total}
                          onChange={e => setNewCot({...newCot, valor_total: e.target.value})}
                          className="w-full bg-white border border-emerald-100 text-slate-800 pl-10 pr-4 py-3 rounded-xl font-black text-lg focus:ring-2 focus:ring-emerald-500/20 outline-none"
                          placeholder="0,00"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[9px] font-black text-emerald-600 uppercase tracking-widest">Prazo de Entrega (Dias)</label>
                      <input 
                        type="number"
                        required
                        value={newCot.prazo_entrega_dias}
                        onChange={e => setNewCot({...newCot, prazo_entrega_dias: e.target.value})}
                        className="w-full bg-white border border-emerald-100 text-slate-800 px-4 py-3 rounded-xl font-bold focus:ring-2 focus:ring-emerald-500/20 outline-none"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[9px] font-black text-emerald-600 uppercase tracking-widest">Condição de Pagamento</label>
                      <select 
                        value={newCot.condicao_pagamento}
                        onChange={e => setNewCot({...newCot, condicao_pagamento: e.target.value})}
                        className="w-full bg-white border border-emerald-100 text-slate-800 px-4 py-3 rounded-xl font-bold focus:ring-2 focus:ring-emerald-500/20 outline-none"
                      >
                        <option value="Boleto 30 dias">Boleto 30 dias</option>
                        <option value="Cartão Corporativo">Cartão Corporativo</option>
                        <option value="Pix / Transferência">Pix / Transferência</option>
                        <option value="Parcelado 3x S/ Juros">Parcelado 3x S/ Juros</option>
                      </select>
                    </div>
                  </div>
                  <div className="flex gap-3 pt-2">
                    <button type="submit" className="flex-1 bg-emerald-600 text-white py-4 rounded-2xl font-black flex items-center justify-center gap-2 hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-600/20">
                      <Save className="w-4 h-4" /> Salvar Cotação Oficial
                    </button>
                    <button type="button" onClick={() => setIsAddingCotacao(false)} className="px-6 py-4 bg-slate-100 text-slate-500 rounded-2xl font-black hover:bg-slate-200 transition-all">Cancelar</button>
                  </div>
                </form>
              )}

              <div className="space-y-4">
                {cotacoes?.length === 0 ? (
                  <div className="py-20 text-center space-y-4">
                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto">
                      <DollarSign className="w-8 h-8 text-slate-200" />
                    </div>
                    <p className="text-slate-400 font-bold uppercase text-[10px] tracking-[0.2em]">Aguardando lançamento de cotações de mercado.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4">
                    {cotacoes?.map((cot: any) => (
                      <div 
                        key={cot.id} 
                        className={`p-6 border rounded-3xl transition-all relative overflow-hidden group ${
                          cot.vencedora 
                            ? 'bg-emerald-50/50 border-emerald-500 shadow-md scale-[1.02]' 
                            : 'bg-white border-slate-100 hover:border-slate-300'
                        }`}
                      >
                        {cot.vencedora && (
                          <div className="absolute top-0 right-10 bg-emerald-500 text-white px-4 py-1 rounded-b-xl text-[9px] font-black uppercase tracking-widest shadow-lg">
                            Vencedora Aprovada
                          </div>
                        )}
                        
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                          <div className="space-y-4">
                            <div className="flex items-center gap-4">
                              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center border ${cot.vencedora ? 'bg-emerald-500 text-white' : 'bg-slate-50 text-slate-400'}`}>
                                <Building2 className="w-6 h-6" />
                              </div>
                              <div>
                                <h3 className="text-xl font-black text-slate-800 tracking-tight">{cot.fornecedor_nome}</h3>
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-3">
                                  <span>📅 {cot.prazo_entrega_dias} dias úteis</span>
                                  <span>💳 {cot.condicao_pagamento}</span>
                                </p>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-8">
                            <div className="text-right">
                              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Valor Final</p>
                              <p className={`text-3xl font-black ${cot.vencedora ? 'text-emerald-600' : 'text-slate-800'}`}>
                                {formatCurrency(cot.valor_total)}
                              </p>
                            </div>
                            
                            {!cot.vencedora && req.status !== 'AGUARDANDO_COMPRA' && req.status !== 'ENTREGUE' && (
                              <button 
                                onClick={() => handleAprovar(cot.id)}
                                className="bg-slate-900 text-white px-6 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-600 transition-all flex items-center gap-2 group/btn shadow-xl"
                              >
                                <CheckCircle2 className="w-4 h-4 group-hover/btn:scale-125 transition-transform" /> Aprovar Preço
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar Info & History */}
        <div className="space-y-8">
          {/* Cartão de Destino (Onde o dinheiro vai bater) */}
          <div className="bg-slate-900 p-8 rounded-[2.5rem] text-white shadow-2xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-8 opacity-10">
              <Building2 className="w-32 h-32" />
            </div>
            
            <div className="relative z-10 space-y-6">
              <div className="flex items-center gap-3 text-brand-gold">
                <LocateFixed className="w-5 h-5" />
                <h3 className="text-xs font-black uppercase tracking-widest">Alocação Financeira</h3>
              </div>

              <div className="space-y-1">
                <p className="text-[10px] font-black text-white/40 uppercase">Imóvel de Destino</p>
                <p className="text-2xl font-black tracking-tight">{req.imovel_destino || 'Global / Sem Rateio'}</p>
              </div>

              {req.ordens_servico && (
                <div className="pt-6 border-t border-white/10 space-y-4">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-white/40 font-bold uppercase tracking-wider">O.S Origem</span>
                    <span className="font-black text-brand-gold">{req.ordens_servico.numero_os}</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-white/40 font-bold uppercase tracking-wider">Saldo da Casa (Orçado)</span>
                    <span className="font-black">{formatCurrency(req.ordens_servico.valor)}</span>
                  </div>
                  <Link 
                    href={`/os/${req.ordens_servico.id}`}
                    className="flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 transition-colors py-3 rounded-xl text-[10px] font-black uppercase tracking-widest mt-4"
                  >
                    Ver Orçamento Mestre <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Livro de Auditoria (Logs) */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
             <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <History className="w-5 h-5 text-slate-400" />
                  <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest">Histórico de Compras</h3>
                </div>
             </div>
             <div className="p-6 relative">
                <div className="absolute left-[39px] top-6 bottom-6 w-[2px] bg-slate-100" />
                
                <div className="space-y-8 relative">
                  {req.log_compras?.sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).map((log: any) => (
                    <div key={log.id} className="flex gap-4 group">
                      <div className="w-8 h-8 rounded-full bg-white border border-slate-100 flex items-center justify-center relative z-10 shadow-sm group-hover:border-indigo-400 group-hover:scale-110 transition-all">
                        <Clock className="w-3 h-3 text-slate-400" />
                      </div>
                      <div className="flex-1 pt-0.5">
                        <p className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">{log.acao}</p>
                        <p className="text-xs font-black text-slate-800 mt-1">{log.motivo}</p>
                        <div className="flex items-center gap-2 mt-2 opacity-60">
                          <User className="w-3 h-3" />
                          <span className="text-[10px] font-bold text-slate-500 uppercase">{log.usuario_nome}</span>
                          <span className="text-[10px] font-bold text-slate-300">•</span>
                          <span className="text-[10px] font-bold text-slate-400">{new Date(log.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  {(!req.log_compras || req.log_compras.length === 0) && (
                    <p className="text-center text-[10px] font-black text-slate-300 uppercase py-10">Sem registros históricos.</p>
                  )}
                </div>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}
