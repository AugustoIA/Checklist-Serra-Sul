'use client';

import React, { useState, useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { finalizacaoSchema, type FinalizacaoInput } from '@/schemas/finalizacaoSchema';
import { SignaturePad } from './SignaturePad';
import { useCreateFinalizacao, useActiveOS } from '@/hooks/useFinalizacao';
import { useRouter } from 'next/navigation';
import { 
  Save, 
  ChevronLeft, 
  Camera, 
  Plus, 
  Trash2, 
  CheckCircle2, 
  Info, 
  FileText,
  Building2,
  MapPin,
  Calendar,
  Loader2,
  ShieldCheck,
  AlertTriangle,
  Clock,
  ArrowRight
} from 'lucide-react';
import Link from 'next/link';
import { uploadImage } from '@/app/actions/storage.actions';
import { toast } from 'sonner';

export const FinalizacaoForm = () => {
  const router = useRouter();
  const { data: activeOS, isLoading: loadingOS } = useActiveOS();
  const createMutation = useCreateFinalizacao();
  const [selectedOSId, setSelectedOSId] = useState('');

  const {
    register,
    handleSubmit,
    control,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FinalizacaoInput>({
    resolver: zodResolver(finalizacaoSchema),
    defaultValues: {
      site: 'Serra Sul',
      cliente: 'Vanessa Porto',
      acessibilidade: false,
      guia_arquitetura: false,
      sem_incidentes: true,
      photos: [],
      data_termino: new Date().toISOString().split('T')[0],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'photos',
  });

  const photos = watch('photos');

  // Auto-fill logic when OS is selected
  useEffect(() => {
    if (selectedOSId && activeOS) {
      const os = activeOS.find((o: any) => o.id === selectedOSId);
      if (os) {
        setValue('os_id', os.id);
        setValue('numero_os', os.numero_os);
        setValue('localidade', os.complemento || '');
        setValue('empresa', os.empresa || '');
        setValue('escopo', os.tipo_escopo || '');
        setValue('data_inicio', os.data_abertura || '');
        setValue('nome_obra', os.complemento || '');
      }
    }
  }, [selectedOSId, activeOS, setValue]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        append({ data: dataUrl, local: '' });
      };
      reader.readAsDataURL(file);
    });
  };

  const onSubmit = async (data: FinalizacaoInput) => {
    try {
      toast.info('Finalizando Obra... Processando Mídias.');
      
      const submitData = { ...data };

      // 1. Processar Relatório Fotográfico (Array de Fotos)
      if (submitData.photos && submitData.photos.length > 0) {
        const photoUploads = submitData.photos.map(async (photo, idx) => {
          if (photo.data.startsWith('data:image')) {
            const res = await uploadImage(photo.data, 'checklists', `finalizacoes/fotos/${submitData.os_id || 'manual'}`);
            if (res.success) {
              submitData.photos[idx].data = res.url!;
            }
          }
        });
        await Promise.all(photoUploads);
      }

      // 2. Processar Assinaturas
      const sigUploads = [];
      if (submitData.assinatura_contratada?.startsWith('data:image')) {
        sigUploads.push((async () => {
          const res = await uploadImage(submitData.assinatura_contratada!, 'checklists', 'finalizacoes/assinaturas');
          if (res.success) submitData.assinatura_contratada = res.url;
        })());
      }
      if (submitData.assinatura_fiscal?.startsWith('data:image')) {
        sigUploads.push((async () => {
          const res = await uploadImage(submitData.assinatura_fiscal!, 'checklists', 'finalizacoes/assinaturas');
          if (res.success) submitData.assinatura_fiscal = res.url;
        })());
      }
      await Promise.all(sigUploads);

      const result = await createMutation.mutateAsync(submitData);
      if (result.success) {
        toast.success('Entrega Técnica Concluída!');
        router.push('/finalizacao');
      } else {
        toast.error('Erro ao salvar: ' + result.error);
      }
    } catch (error) {
       console.error(error);
       toast.error('Erro ao processar entrega técnica.');
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 max-w-[1600px] mx-auto animate-in fade-in duration-500 pb-20">
      {/* Header Info */}
      <div className="card-enterprise !p-0 !rounded-sm space-y-0 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-6 opacity-[0.03] text-emerald-500 pointer-events-none">
          <CheckCircle2 className="w-24 h-24" />
        </div>
        
        <div className="flex items-center gap-3 relative z-10 bg-brand-navy p-6 border-b border-brand-dark">
          <Link href="/finalizacao" className="p-1.5 hover:bg-brand-dark rounded-sm transition-colors border border-transparent hover:border-brand-dark/50">
            <ChevronLeft className="w-5 h-5 text-white/70 hover:text-white" />
          </Link>
          <h2 className="text-[13px] font-black text-white tracking-widest uppercase">Entrega Técnica Oficial</h2>
        </div>

        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 relative z-10">
            <div className="space-y-1.5 lg:col-span-2">
              <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <FileText className="w-3.5 h-3.5" />
                Vincular à Ordem de Serviço Ativa
              </label>
              <select
                value={selectedOSId}
                onChange={(e) => setSelectedOSId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-sm py-3 px-4 text-[10px] font-black uppercase tracking-widest focus:border-emerald-500 outline-none appearance-none"
              >
                <option value="">{loadingOS ? 'CARREGANDO OS...' : 'SELECIONE UMA O.S. ATIVA...'}</option>
                {activeOS?.map((os: any) => (
                  <option key={os.id} value={os.id}>
                    {os.numero_os} - {os.complemento}
                  </option>
                ))}
              </select>
              {errors.os_id && <p className="text-red-500 text-[9px] font-black uppercase tracking-wider">{errors.os_id.message}</p>}
            </div>

            <div className="space-y-1.5">
              <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5" />
                Data de Entrega (Término)
              </label>
              <input
                type="date"
                {...register('data_termino')}
                className="w-full bg-slate-50 border border-slate-200 rounded-sm py-3 px-4 text-[10px] font-black uppercase tracking-widest focus:border-emerald-500 outline-none"
              />
              {errors.data_termino && <p className="text-red-500 text-[9px] font-black uppercase tracking-wider">{errors.data_termino.message}</p>}
            </div>

            <div className="space-y-1.5">
              <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <Clock className="w-3.5 h-3.5" />
                Total de HH (Homem-Hora)
              </label>
              <input
                type="number"
                step="0.01"
                {...register('hh_total', { valueAsNumber: true })}
                className="w-full bg-slate-50 border border-slate-200 rounded-sm py-3 px-4 text-[10px] font-black uppercase tracking-widest focus:border-emerald-500 outline-none"
                placeholder="EX: 145.50"
              />
              {errors.hh_total && <p className="text-red-500 text-[9px] font-black uppercase tracking-wider">{errors.hh_total.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-100 relative z-10">
            <div className="bg-slate-50 p-3 rounded-sm border border-slate-200 space-y-1">
               <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Site / Projeto</label>
               <select 
                 {...register('site')}
                 className="w-full bg-transparent border-none p-0 text-[10px] uppercase font-black tracking-widest text-slate-700 focus:ring-0 outline-none"
               >
                 <option value="Serra Sul">SERRA SUL</option>
                 <option value="Outros">OUTROS PROJETOS</option>
               </select>
            </div>
            <div className="bg-slate-50 p-3 rounded-sm border border-slate-200 space-y-1 group hover:bg-white transition-all">
               <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Localidade</label>
               <input 
                 type="text" 
                 {...register('localidade')}
                 placeholder="EX: CASA 01"
                 className="w-full bg-transparent border-none p-0 text-[10px] uppercase font-black tracking-widest text-slate-700 focus:ring-0 outline-none placeholder:text-slate-400"
               />
            </div>
            <div className="bg-slate-50 p-3 rounded-sm border border-slate-200 space-y-1 group hover:bg-white transition-all">
               <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Empresa</label>
               <input 
                 type="text" 
                 {...register('empresa')}
                 placeholder="NOME DA EMPRESA"
                 className="w-full bg-transparent border-none p-0 text-[10px] uppercase font-black tracking-widest text-slate-700 focus:ring-0 outline-none placeholder:text-slate-400"
               />
            </div>
            <div className="bg-slate-50 p-3 rounded-sm border border-slate-200 space-y-1 group hover:bg-white transition-all">
               <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Data Início</label>
               <input 
                 type="text" 
                 {...register('data_inicio')}
                 placeholder="DD/MM/AAAA"
                 className="w-full bg-transparent border-none p-0 text-[10px] uppercase font-black tracking-widest text-slate-700 focus:ring-0 outline-none placeholder:text-slate-400"
               />
            </div>
          </div>
        </div>
      </div>

      {/* Checklist & Photos */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          {/* Photo Gallery */}
          <div className="card-enterprise !p-6 !rounded-sm space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="text-[12px] font-black uppercase tracking-widest text-slate-800 flex items-center gap-2">
                <Camera className="w-4 h-4 text-emerald-500" />
                Relatório Fotográfico de Conclusão
              </h3>
              <label className="cursor-pointer bg-brand-navy text-white px-4 py-2 rounded-sm font-black text-[9px] uppercase tracking-widest hover:bg-brand-dark transition-all flex items-center gap-2 border border-brand-dark/50 shadow-sm">
                <Plus className="w-3.5 h-3.5 text-emerald-500" />
                ADICIONAR FOTOS
                <input type="file" multiple accept="image/*" className="hidden" onChange={handlePhotoUpload} />
              </label>
            </div>

            {fields.length === 0 ? (
              <div className="py-12 text-center rounded-sm bg-slate-50 border border-slate-200 flex flex-col items-center gap-3">
                <div className="w-12 h-12 bg-white border border-slate-200 flex items-center justify-center rounded-sm">
                   <Camera className="w-6 h-6 text-slate-300" />
                </div>
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">NENHUMA FOTO ADICIONADA.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in zoom-in-95 duration-500">
                {fields.map((field, index) => (
                  <div key={field.id} className="group bg-slate-50 rounded-sm overflow-hidden border border-slate-200 transition-all shadow-sm">
                    <div className="aspect-video relative overflow-hidden bg-slate-200 border-b border-slate-200">
                      <img src={photos[index].data} alt="Preview" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                      <button 
                        type="button"
                        onClick={() => remove(index)}
                        className="absolute top-2 right-2 p-2 bg-red-600/90 text-white rounded-sm opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-700"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                    <div className="p-3">
                      <input 
                        {...register(`photos.${index}.local`)}
                        className="w-full bg-white border border-slate-200 rounded-sm px-3 py-2 text-[10px] font-black tracking-widest uppercase outline-none focus:border-emerald-500"
                        placeholder="NOME DO LOCAL (EX: SALA 01)"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Scope and observations */}
          <div className="card-enterprise !p-6 !rounded-sm space-y-6">
            <h3 className="text-[12px] font-black uppercase tracking-widest text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-4">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              Considerações Finais
            </h3>

            <div className="space-y-6">
              <div className="flex flex-col md:flex-row gap-3">
                {[
                  { id: 'acessibilidade', label: 'Item de Acessibilidade Conforme' },
                  { id: 'guia_arquitetura', label: 'Seguiu Guia de Arquitetura' },
                  { id: 'sem_incidentes', label: 'Trabalho Sem Incidentes' }
                ].map(check => (
                  <label key={check.id} className="flex-1 flex items-center gap-3 p-3 bg-slate-50 border border-slate-200 rounded-sm cursor-pointer hover:bg-emerald-50 transition-colors group">
                    <input 
                      type="checkbox"
                      {...register(check.id as any)}
                      className="w-4 h-4 rounded-sm border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    <span className="text-[9px] font-black text-slate-500 group-hover:text-emerald-700 transition-colors uppercase tracking-widest">{check.label}</span>
                  </label>
                ))}
              </div>

              <div className="space-y-1.5 pt-2">
                <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Informações Complementares</label>
                <textarea
                  {...register('observacoes')}
                  rows={4}
                  className="w-full bg-slate-50 border border-slate-200 rounded-sm p-4 text-[10px] font-black uppercase tracking-widest focus:border-emerald-500 outline-none resize-none placeholder:text-slate-400"
                  placeholder="RELATE AQUI QUALQUER PENDÊNCIA OU OBSERVAÇÃO..."
                />
              </div>
            </div>
          </div>
        </div>

        {/* Signatures Sidebar */}
        <div className="space-y-4">
          <div className="bg-brand-navy p-6 rounded-sm text-white space-y-6 shadow-xl border border-brand-dark">
             <h3 className="text-[12px] font-black uppercase tracking-widest flex items-center gap-2 border-b border-brand-dark/50 pb-4 text-white">
               Assinatura Digital
             </h3>

             <div className="space-y-6">
                <div className="space-y-3">
                   <SignaturePad 
                     label="Responsável Contratada" 
                     variant="dark"
                     onSave={(data) => setValue('assinatura_contratada', data)} 
                   />
                   <input
                     {...register('nome_contratada')}
                     className="w-full bg-brand-dark border border-brand-dark/50 rounded-sm py-3 px-4 text-[10px] font-black uppercase tracking-widest text-white outline-none focus:border-emerald-500 shadow-inner"
                     placeholder="NOME DO RESPONSÁVEL"
                   />
                   {errors.nome_contratada && <p className="text-red-500 text-[8px] font-black uppercase tracking-widest">{errors.nome_contratada.message}</p>}
                </div>

                <div className="space-y-3">
                   <SignaturePad 
                     label="Fiscal Serra Sul" 
                     variant="dark"
                     onSave={(data) => setValue('assinatura_fiscal', data)} 
                   />
                   <input
                     {...register('nome_fiscal')}
                     className="w-full bg-brand-dark border border-brand-dark/50 rounded-sm py-3 px-4 text-[10px] font-black uppercase tracking-widest text-white outline-none focus:border-emerald-500 shadow-inner"
                     placeholder="NOME DO FISCAL"
                   />
                   {errors.nome_fiscal && <p className="text-red-500 text-[8px] font-black uppercase tracking-widest">{errors.nome_fiscal.message}</p>}
                </div>
             </div>
          </div>

          <div className="bg-amber-50 p-5 rounded-sm border border-amber-200 space-y-3">
             <div className="flex items-center gap-2 text-amber-600">
                <AlertTriangle className="w-4 h-4" />
                <p className="text-[10px] font-black uppercase tracking-widest">Aviso de Automação</p>
             </div>
             <p className="text-[9px] text-amber-700 font-bold uppercase tracking-widest leading-relaxed">
               Ao salvar este formulário, a O.S. será marcada como <span className="text-amber-900">FINALIZADA</span> e o imóvel no CRM será atualizado para <span className="text-amber-900">REFORMA FINALIZADA</span>.
             </p>
          </div>
        </div>
      </div>

      {/* Footer / Action */}
      <div className="flex items-center justify-between bg-brand-navy p-4 rounded-sm border border-brand-dark shadow-2xl">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-brand-dark border border-brand-dark/50 rounded-sm flex items-center justify-center text-emerald-400">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-white font-black text-[12px] uppercase tracking-widest">Concluir Entrega Técnica</p>
            <p className="text-emerald-400 text-[8px] font-black uppercase tracking-[0.2em] flex items-center gap-2 mt-1">
              <div className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
              Procedimento irreversível
            </p>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="flex items-center gap-3 bg-emerald-600 text-white px-8 py-3 rounded-sm font-black text-[10px] uppercase tracking-widest hover:bg-emerald-700 transition-all disabled:opacity-50"
        >
          {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          <span>FINALIZAR OBRA {watch('localidade') ? '- ' + watch('localidade') : ''}</span>
        </button>
      </div>
    </form>
  );
};
