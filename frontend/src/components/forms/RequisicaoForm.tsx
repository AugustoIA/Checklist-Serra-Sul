'use client';

import React, { useState, useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { useRouter } from 'next/navigation';
import { useSuprimentos } from '@/hooks/useSupply';
import { useOrders } from '@/hooks/useOS';
import { Save, Plus, Trash2, ArrowLeft, ShieldAlert, ShoppingCart, LocateFixed } from 'lucide-react';

export const RequisicaoForm = () => {
  const router = useRouter();
  const { createReq } = useSuprimentos();
  const { data: ordens, isLoading: isLoadingOs } = useOrders();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedOsId, setSelectedOsId] = useState<number | null>(null);
  const [locaisDisponiveis, setLocaisDisponiveis] = useState<string[]>([]);

  const { register, control, handleSubmit, watch, setValue } = useForm({
    defaultValues: {
      solicitante: 'Nome Padrão / Mestre',
      urgencia: 'MÉDIA',
      observacoes: '',
      imovel_destino: '',
      itens: [{ descricao: '', quantidade: 1, unidade: 'un' }]
    }
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'itens'
  });

  // Atualiza as opções de Imóveis quando uma O.S é selecionada
  useEffect(() => {
    if (selectedOsId && ordens) {
      const osData = ordens.find((o: any) => o.id === selectedOsId);
      if (osData) {
        if (Array.isArray(osData.rateio_imoveis) && osData.rateio_imoveis.length > 0) {
          setLocaisDisponiveis(osData.rateio_imoveis.map((r: any) => r.complemento));
        } else if (osData.complemento) {
          // Fallback
          const isArr = Array.isArray(osData.complemento);
          setLocaisDisponiveis(isArr ? osData.complemento : [osData.complemento]);
        } else {
          setLocaisDisponiveis([]);
        }
      }
    } else {
      setLocaisDisponiveis([]);
      setValue('imovel_destino', '');
    }
  }, [selectedOsId, ordens, setValue]);

  const onSubmit = async (data: any) => {
    try {
      setIsSubmitting(true);
      const reqPayload = {
        solicitante: data.solicitante,
        urgencia: data.urgencia,
        observacoes: data.observacoes,
        os_id: selectedOsId || null,
        imovel_destino: data.imovel_destino || null,
      };

      const result = await createReq.mutateAsync({ 
        data: reqPayload, 
        itens: data.itens 
      });

      if (result.success) {
        router.push('/suprimentos');
      } else {
        alert('Erro ao salvar requisição: ' + result.error);
      }
    } catch (error) {
      console.error(error);
      alert('Erro catastrófico.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-8 animate-in fade-in duration-700 pb-20">
      
      {/* Container Principal */}
      <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-8 relative overflow-hidden">
        
        {/* Glow de Background */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-brand-gold/5 rounded-full blur-[80px] pointer-events-none" />

        <div className="flex items-center justify-between pb-6 border-b border-slate-100 relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center border border-emerald-100">
              <ShoppingCart className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-800 tracking-tight">Solicitação de Materiais</h2>
              <p className="text-xs font-medium text-slate-500">Crie requisições para a obra e inicie as cotações financeiras.</p>
            </div>
          </div>
        </div>

        {/* Campos Gerais */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 relative z-10">
          <div className="space-y-2">
            <label className="text-[10px] uppercase font-black tracking-widest text-slate-400">Nome do Solicitante</label>
            <input 
              {...register('solicitante', { required: true })}
              className="w-full bg-white border border-slate-200 text-slate-800 px-4 py-3 rounded-xl font-bold focus:ring-2 focus:ring-emerald-500/20 outline-none"
              placeholder="Ex: Eng. Cláudio"
            />
          </div>

          <div className="space-y-2">
            <label className="text-[10px] uppercase font-black tracking-widest text-slate-400">Vincular a uma O.S.</label>
            <select 
              value={selectedOsId || ''}
              onChange={(e) => {
                const val = e.target.value;
                setSelectedOsId(val ? Number(val) : null);
              }}
              className="w-full bg-white border border-slate-200 text-slate-800 px-4 py-3 rounded-xl font-bold focus:ring-2 focus:ring-emerald-500/20 outline-none hover:border-emerald-300"
            >
              <option value="">Nenhuma (Centro de Custo Global)</option>
              {ordens?.filter((o:any) => o.status !== 'finalizada').map((o: any) => (
                <option key={o.id} value={o.id}>OS: {o.numero_os} - {o.empresa}</option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] uppercase font-black tracking-widest text-emerald-600 flex items-center gap-2">
              <LocateFixed className="w-3 h-3"/> Imóvel de Rateio
            </label>
            <select 
              {...register('imovel_destino')}
              disabled={locaisDisponiveis.length === 0}
              className="w-full bg-emerald-50 border border-emerald-100 text-emerald-800 px-4 py-3 rounded-xl font-black focus:ring-2 focus:ring-emerald-500/20 outline-none disabled:opacity-50"
            >
              <option value="">{locaisDisponiveis.length === 0 ? 'Selecione uma O.S Primeiro' : 'Selecione a Casa (Opcional)'}</option>
              {locaisDisponiveis.map(loc => (
                <option key={loc} value={loc}>{loc}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Cesta de Compras */}
        <div className="pt-6 border-t border-slate-100">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest flex items-center gap-2">
              <Plus className="w-4 h-4 text-emerald-500" />
              Itens do Pedido
            </h3>
            <button
              type="button"
              onClick={() => append({ descricao: '', quantidade: 1, unidade: 'un' })}
              className="text-emerald-600 text-[10px] font-black uppercase tracking-widest bg-emerald-50 px-3 py-1.5 rounded-lg hover:bg-emerald-100 transition-colors"
            >
              Adicionar Item
            </button>
          </div>

          <div className="space-y-3">
            {fields.map((field, index) => (
              <div key={field.id} className="flex flex-col sm:flex-row gap-3 items-end p-4 bg-slate-50 border border-slate-100 rounded-2xl group hover:border-emerald-200 transition-colors">
                
                <div className="flex-1 w-full space-y-1">
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Descrição do Material</label>
                  <input
                    {...register(`itens.${index}.descricao`, { required: true })}
                    className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-xs font-bold outline-none focus:border-emerald-500 flex-1"
                    placeholder="Ex: Cimento Portland CP II 50kg"
                  />
                </div>

                <div className="w-full sm:w-24 space-y-1">
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">QTD</label>
                  <input
                    type="number"
                    step="0.01"
                    {...register(`itens.${index}.quantidade`, { required: true })}
                    className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-xs font-bold outline-none focus:border-emerald-500 text-center"
                  />
                </div>

                <div className="w-full sm:w-28 space-y-1">
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">UNID</label>
                  <select
                    {...register(`itens.${index}.unidade`)}
                    className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-xs font-bold outline-none focus:border-emerald-500"
                  >
                    <option value="un">Unidade</option>
                    <option value="sc">Sacos</option>
                    <option value="m2">m²</option>
                    <option value="m3">m³</option>
                    <option value="lt">Litros</option>
                    <option value="rl">Rolos</option>
                    <option value="kg">Kilos</option>
                    <option value="cx">Caixas</option>
                    <option value="serviço">Serviço/Global</option>
                  </select>
                </div>

                {fields.length > 1 && (
                  <button
                    type="button"
                    onClick={() => remove(index)}
                    className="p-3 bg-rose-50 text-rose-500 hover:bg-rose-100 hover:text-rose-600 rounded-lg transition-colors border border-rose-100 w-full sm:w-auto flex justify-center"
                    title="Remover Item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Opções e Severidade */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-slate-100">
          <div className="space-y-2">
            <label className="text-[10px] uppercase font-black tracking-widest text-slate-400">Classificação de Urgência</label>
            <div className="flex bg-slate-100 p-1.5 rounded-xl">
              {['BAIXA', 'MÉDIA', 'ALTA'].map(urg => (
                <label 
                  key={urg}
                  className={`flex-1 text-center py-2 rounded-lg text-xs font-black cursor-pointer transition-all ${
                    watch('urgencia') === urg ? (urg === 'ALTA' ? 'bg-rose-500 text-white shadow-sm' : urg === 'MÉDIA' ? 'bg-amber-400 text-white shadow-sm' : 'bg-emerald-500 text-white shadow-sm') : 'text-slate-400 hover:bg-slate-200/50'
                  }`}
                >
                  <input type="radio" value={urg} {...register('urgencia')} className="hidden" />
                  {urg}
                </label>
              ))}
            </div>
          </div>
          
          <div className="space-y-2">
            <label className="text-[10px] uppercase font-black tracking-widest text-slate-400">Observações Extras para o Comprador</label>
            <textarea
              {...register('observacoes')}
              className="w-full bg-white border border-slate-200 text-slate-800 px-4 py-3 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500/20 outline-none resize-none"
              rows={2}
              placeholder="Ex: Tinta na cor Gelo Seco, não aceito marca genérica..."
            />
          </div>
        </div>
      </div>

      {/* Footer / Salvar */}
      <div className="flex items-center justify-between bg-emerald-950 p-6 rounded-3xl shadow-2xl relative overflow-hidden group">
        <div className="absolute inset-0 bg-emerald-800/40 translate-y-full group-hover:translate-y-0 transition-transform duration-700 pointer-events-none" />
        
        <div className="relative z-10 flex items-center gap-4">
          <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center text-brand-gold">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div className="hidden sm:block">
            <p className="text-white font-black">Finalizar Requisição</p>
            <p className="text-white/40 text-[10px] font-bold uppercase tracking-widest">
              A requisição entrará na Fila de Compras para cotação.
            </p>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="relative z-10 flex items-center gap-3 bg-brand-gold text-emerald-950 px-10 py-4 rounded-2xl font-black hover:bg-yellow-400 transition-all hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed group/btn"
        >
          {isSubmitting ? (
            <div className="w-5 h-5 border-2 border-emerald-950 border-t-transparent rounded-full animate-spin" />
          ) : (
            <Save className="w-5 h-5" />
          )}
          <span>Emitir Pedido Interno</span>
        </button>
      </div>

    </form>
  );
};
