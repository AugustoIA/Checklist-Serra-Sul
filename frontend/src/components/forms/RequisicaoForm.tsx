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
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 animate-in fade-in duration-700 pb-20">
      
      {/* Container Principal */}
      <div className="card-enterprise !p-0 !rounded-sm space-y-0 relative overflow-hidden">
        
        <div className="flex items-center justify-between p-6 bg-brand-navy border-b border-brand-dark relative z-10">
          <div className="flex items-center gap-3">
            <Link href="/suprimentos" className="p-1.5 hover:bg-brand-dark rounded-sm transition-colors border border-transparent hover:border-brand-dark/50">
               <ChevronLeft className="w-5 h-5 text-white/70 hover:text-white" />
            </Link>
            <div className="w-10 h-10 bg-brand-dark border border-brand-dark/50 text-emerald-400 rounded-sm flex items-center justify-center">
              <ShoppingCart className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-[13px] font-black text-white tracking-widest uppercase">Nova Requisição</h2>
            </div>
          </div>
        </div>

        {/* Campos Gerais */}
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 relative z-10">
            <div className="space-y-1.5">
              <label className="text-[8px] uppercase font-black tracking-widest text-slate-400">Solicitante</label>
              <input 
                {...register('solicitante', { required: true })}
                className="w-full bg-slate-50 border border-slate-200 text-slate-800 px-4 py-3 rounded-sm text-[10px] font-black uppercase tracking-widest focus:border-emerald-500 outline-none"
                placeholder="NOME..."
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[8px] uppercase font-black tracking-widest text-slate-400">Vincular O.S.</label>
              <select 
                value={selectedOsId || ''}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedOsId(val ? Number(val) : null);
                }}
                className="w-full bg-slate-50 border border-slate-200 text-slate-800 px-4 py-3 rounded-sm text-[10px] font-black uppercase tracking-widest focus:border-emerald-500 outline-none"
              >
                <option value="">CUSTO GLOBAL</option>
                {ordens?.filter((o:any) => o.status !== 'finalizada').map((o: any) => (
                  <option key={o.id} value={o.id}>{o.numero_os} - {o.empresa}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[8px] uppercase font-black tracking-widest text-emerald-600 flex items-center gap-1.5">
                <LocateFixed className="w-3.5 h-3.5"/> Local de Destino
              </label>
              <select 
                {...register('imovel_destino')}
                disabled={locaisDisponiveis.length === 0}
                className="w-full bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-sm text-[10px] font-black uppercase tracking-widest focus:border-emerald-500 outline-none disabled:opacity-50"
              >
                <option value="">{locaisDisponiveis.length === 0 ? '---' : 'SELECIONE A CASA'}</option>
                {locaisDisponiveis.map(loc => (
                  <option key={loc} value={loc}>{loc}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Cesta de Compras */}
        <div className="p-6 border-t border-slate-100 bg-slate-50/30">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[10px] font-black text-slate-800 uppercase tracking-widest flex items-center gap-2">
              <Plus className="w-3.5 h-3.5 text-emerald-500" />
              Itens do Pedido
            </h3>
            <button
              type="button"
              onClick={() => append({ descricao: '', quantidade: 1, unidade: 'un' })}
              className="text-emerald-700 text-[9px] font-black uppercase tracking-[0.2em] bg-emerald-50 px-3 py-1.5 rounded-sm hover:bg-emerald-100 transition-colors border border-emerald-200"
            >
              ADICIONAR ITEM
            </button>
          </div>

          <div className="space-y-2">
            {fields.map((field, index) => (
              <div key={field.id} className="flex flex-col sm:flex-row gap-3 items-end p-4 bg-white border border-slate-200 rounded-sm">
                
                <div className="flex-1 w-full space-y-1">
                  <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Descrição do Material</label>
                  <input
                    {...register(`itens.${index}.descricao`, { required: true })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-sm p-3 text-[10px] font-black uppercase tracking-widest outline-none focus:border-emerald-500 flex-1"
                    placeholder="EX: CIMENTO PORTLAND CP II 50KG"
                  />
                </div>

                <div className="w-full sm:w-32 space-y-1">
                  <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Quantidade</label>
                  <input
                    type="number"
                    step="0.01"
                    {...register(`itens.${index}.quantidade`, { required: true })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-sm p-3 text-[10px] font-black uppercase tracking-widest outline-none focus:border-emerald-500 text-center"
                  />
                </div>

                <div className="w-full sm:w-32 space-y-1">
                  <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Unidade</label>
                  <select
                    {...register(`itens.${index}.unidade`)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-sm p-3 text-[10px] font-black uppercase tracking-widest outline-none focus:border-emerald-500"
                  >
                    <option value="un">UN</option>
                    <option value="sc">SACOS</option>
                    <option value="m2">M²</option>
                    <option value="m3">M³</option>
                    <option value="lt">LITROS</option>
                    <option value="rl">ROLOS</option>
                    <option value="kg">KILOS</option>
                    <option value="cx">CAIXAS</option>
                    <option value="serviço">GLOBAL</option>
                  </select>
                </div>

                {fields.length > 1 && (
                  <button
                    type="button"
                    onClick={() => remove(index)}
                    className="p-3 bg-red-50 text-red-500 hover:bg-red-100 hover:text-red-600 rounded-sm transition-colors border border-red-100 w-full sm:w-auto flex justify-center"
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
        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-slate-100">
          <div className="space-y-2">
            <label className="text-[8px] uppercase font-black tracking-widest text-slate-400">Classificação de Urgência</label>
            <div className="flex bg-slate-50 border border-slate-200 p-1 rounded-sm">
              {['BAIXA', 'MÉDIA', 'ALTA'].map(urg => (
                <label 
                  key={urg}
                  className={`flex-1 text-center py-2 rounded-sm text-[9px] font-black uppercase tracking-widest cursor-pointer transition-all ${
                    watch('urgencia') === urg ? (urg === 'ALTA' ? 'bg-red-500 text-white' : urg === 'MÉDIA' ? 'bg-amber-500 text-white' : 'bg-emerald-600 text-white') : 'text-slate-400 hover:bg-slate-100 border border-transparent'
                  }`}
                >
                  <input type="radio" value={urg} {...register('urgencia')} className="hidden" />
                  {urg}
                </label>
              ))}
            </div>
          </div>
          
          <div className="space-y-2">
            <label className="text-[8px] uppercase font-black tracking-widest text-slate-400">Observações Extras</label>
            <textarea
              {...register('observacoes')}
              className="w-full bg-slate-50 border border-slate-200 text-slate-800 px-4 py-3 rounded-sm text-[10px] font-black uppercase tracking-widest focus:border-emerald-500 outline-none resize-none"
              rows={2}
              placeholder="EX: TINTA NA COR GELO SECO, NÃO ACEITO GENÉRICA..."
            />
          </div>
        </div>
      </div>

        {/* Footer / Salvar */}
      <div className="flex items-center justify-between bg-brand-navy p-4 rounded-sm border border-brand-dark shadow-2xl">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-brand-dark border border-brand-dark/50 rounded-sm flex items-center justify-center text-emerald-400">
            <Save className="w-5 h-5" />
          </div>
          <div>
            <p className="text-white font-black text-[12px] uppercase tracking-widest">Emitir Pedido Interno</p>
            <p className="text-emerald-400 text-[8px] font-black uppercase tracking-[0.2em] flex items-center gap-2 mt-1">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Entrará na Fila de Compras
            </p>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="bg-emerald-600 text-white px-8 py-3 rounded-sm font-black text-[10px] uppercase tracking-widest hover:bg-emerald-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? (
            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            'ENVIAR SOLICITAÇÃO'
          )}
        </button>
      </div>

    </form>
  );
};
