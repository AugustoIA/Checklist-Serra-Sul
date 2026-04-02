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
      const result = await createMutation.mutateAsync(data);
      if (result.success) {
        router.push('/finalizacao');
      } else {
        alert('Erro ao salvar finalização: ' + result.error);
      }
    } catch (error) {
       console.error(error);
       alert('Erro ao processar entrega técnica.');
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-8 animate-in fade-in duration-700 pb-20">
      {/* Header Info */}
      <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-5 text-brand-green">
          <CheckCircle2 className="w-32 h-32" />
        </div>
        
        <div className="flex items-center gap-4 relative z-10">
          <Link href="/finalizacao" className="p-2 hover:bg-slate-100 rounded-xl transition-colors">
            <ChevronLeft className="w-6 h-6 text-slate-400" />
          </Link>
          <h2 className="text-2xl font-black text-slate-800 tracking-tight">Registro de Entrega Técnica</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 relative z-10">
          <div className="space-y-2 lg:col-span-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <FileText className="w-3 h-3" />
              Vincular à Ordem de Serviço Ativa
            </label>
            <select
              value={selectedOSId}
              onChange={(e) => setSelectedOSId(e.target.value)}
              className="w-full bg-slate-50 border-none rounded-xl py-3.5 px-4 text-sm font-bold focus:ring-2 focus:ring-brand-green/20 outline-none appearance-none"
            >
              <option value="">{loadingOS ? 'Carregando OS...' : 'Selecione uma O.S. para vincular...'}</option>
              {activeOS?.map((os: any) => (
                <option key={os.id} value={os.id}>
                  {os.numero_os} - {os.complemento}
                </option>
              ))}
            </select>
            {errors.os_id && <p className="text-rose-500 text-[10px] font-bold">{errors.os_id.message}</p>}
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <Calendar className="w-3 h-3" />
              Data de Entrega (Término)
            </label>
            <input
              type="date"
              {...register('data_termino')}
              className="w-full bg-slate-50 border-none rounded-xl py-3.5 px-4 text-sm font-bold focus:ring-2 focus:ring-brand-green/20 outline-none"
            />
            {errors.data_termino && <p className="text-rose-500 text-[10px] font-bold">{errors.data_termino.message}</p>}
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <Clock className="w-3 h-3" />
              Total de HH (Homem-Hora)
            </label>
            <input
              type="number"
              step="0.01"
              {...register('hh_total', { valueAsNumber: true })}
              className="w-full bg-slate-50 border-none rounded-xl py-3.5 px-4 text-sm font-bold focus:ring-2 focus:ring-brand-green/20 outline-none"
              placeholder="Ex: 145.50"
            />
            {errors.hh_total && <p className="text-rose-500 text-[10px] font-bold">{errors.hh_total.message}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 pt-4 border-t border-slate-100 relative z-10">
          <div className="bg-slate-50 p-3 rounded-2xl space-y-1">
             <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Site / Projeto</label>
             <select 
               {...register('site')}
               className="w-full bg-transparent border-none p-0 text-xs font-bold text-slate-700 focus:ring-0 outline-none"
             >
               <option value="Serra Sul">Serra Sul</option>
               <option value="Outros">Outros Projetos</option>
             </select>
          </div>
          <div className="bg-slate-50 p-3 rounded-2xl space-y-1 group hover:bg-white hover:shadow-inner transition-all border border-transparent hover:border-slate-200">
             <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Localidade</label>
             <input 
               type="text" 
               {...register('localidade')}
               placeholder="Ex: Casa 01"
               className="w-full bg-transparent border-none p-1 text-xs font-bold text-slate-700 focus:ring-0 outline-none"
             />
          </div>
          <div className="bg-slate-50 p-3 rounded-2xl space-y-1 group hover:bg-white hover:shadow-inner transition-all border border-transparent hover:border-slate-200">
             <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Empresa</label>
             <input 
               type="text" 
               {...register('empresa')}
               placeholder="Nome da Empresa"
               className="w-full bg-transparent border-none p-1 text-xs font-bold text-slate-700 focus:ring-0 outline-none"
             />
          </div>
          <div className="bg-slate-50 p-3 rounded-2xl space-y-1 group hover:bg-white hover:shadow-inner transition-all border border-transparent hover:border-slate-200">
             <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Data Início</label>
             <input 
               type="text" 
               {...register('data_inicio')}
               placeholder="DD/MM/AAAA"
               className="w-full bg-transparent border-none p-1 text-xs font-bold text-slate-700 focus:ring-0 outline-none"
             />
          </div>
        </div>
      </div>

      {/* Checklist & Photos */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          {/* Photo Gallery */}
          <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-slate-800 flex items-center gap-3">
                <Camera className="w-5 h-5 text-brand-green" />
                Relatório Fotográfico de Conclusão
              </h3>
              <label className="cursor-pointer bg-brand-green/10 text-brand-green px-4 py-2 rounded-xl font-black text-xs hover:bg-brand-green hover:text-white transition-all flex items-center gap-2">
                <Plus className="w-4 h-4" />
                Adicionar Fotos
                <input type="file" multiple accept="image/*" className="hidden" onChange={handlePhotoUpload} />
              </label>
            </div>

            {fields.length === 0 ? (
              <div className="py-12 text-center rounded-2xl bg-slate-50 border border-dashed border-slate-200 opacity-50 flex flex-col items-center gap-2">
                <Camera className="w-8 h-8 text-slate-400" />
                <p className="text-sm font-bold text-slate-500">Nenhuma foto adicionada.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in zoom-in-95 duration-500">
                {fields.map((field, index) => (
                  <div key={field.id} className="group bg-slate-50 rounded-2xl overflow-hidden border border-slate-100 hover:border-brand-green/30 transition-all shadow-sm">
                    <div className="aspect-video relative overflow-hidden bg-slate-200">
                      <img src={photos[index].data} alt="Preview" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                      <button 
                        type="button"
                        onClick={() => remove(index)}
                        className="absolute top-2 right-2 p-2 bg-black/50 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-rose-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="p-3">
                      <input 
                        {...register(`photos.${index}.local`)}
                        className="w-full bg-white border-none rounded-lg px-3 py-2 text-[10px] font-bold outline-none focus:ring-1 focus:ring-brand-green"
                        placeholder="Em qual local foi tirada? (Ex: Sala 01)"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Scope and observations */}
          <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
            <h3 className="text-lg font-black text-slate-800 flex items-center gap-3">
              <ShieldCheck className="w-5 h-5 text-brand-green" />
              Considerações Finais
            </h3>

            <div className="space-y-4">
              <div className="flex flex-wrap gap-4">
                {[
                  { id: 'acessibilidade', label: 'Item de Acessibilidade Conforme' },
                  { id: 'guia_arquitetura', label: 'Seguiu Guia de Arquitetura Corporativa' },
                  { id: 'sem_incidentes', label: 'Trabalho Sem Incidentes (SSMA)' }
                ].map(check => (
                  <label key={check.id} className="flex items-center gap-3 p-4 bg-slate-50 rounded-2xl cursor-pointer hover:bg-brand-green/5 transition-colors group">
                    <input 
                      type="checkbox"
                      {...register(check.id as any)}
                      className="w-5 h-5 rounded border-slate-300 text-brand-green focus:ring-brand-green"
                    />
                    <span className="text-xs font-bold text-slate-600 group-hover:text-slate-900 transition-colors uppercase tracking-tight">{check.label}</span>
                  </label>
                ))}
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Informações Complementares</label>
                <textarea
                  {...register('observacoes')}
                  rows={4}
                  className="w-full bg-slate-50 border-none rounded-2xl p-4 text-xs font-medium focus:ring-2 focus:ring-brand-green/20 outline-none resize-none"
                  placeholder="Relate aqui qualquer pendência ou observação técnica..."
                />
              </div>
            </div>
          </div>
        </div>

        {/* Signatures Sidebar */}
        <div className="space-y-8">
          <div className="bg-brand-dark p-8 rounded-3xl text-white space-y-8 shadow-xl">
             <h3 className="text-lg font-black flex items-center gap-3 border-b border-white/10 pb-4 text-brand-gold">
               Assinatura Digital
             </h3>

             <div className="space-y-6">
                <div className="space-y-4">
                   <SignaturePad 
                     label="Responsável Contratada" 
                     variant="dark"
                     onSave={(data) => setValue('assinatura_contratada', data)} 
                   />
                   <input
                     {...register('nome_contratada')}
                     className="w-full bg-white/10 border-none rounded-xl py-3 px-4 text-xs font-bold text-white outline-none focus:ring-2 focus:ring-brand-gold/50"
                     placeholder="Nome do Responsável"
                   />
                   {errors.nome_contratada && <p className="text-rose-400 text-[10px] font-bold">{errors.nome_contratada.message}</p>}
                </div>

                <div className="space-y-4">
                   <SignaturePad 
                     label="Fiscal Serra Sul" 
                     variant="dark"
                     onSave={(data) => setValue('assinatura_fiscal', data)} 
                   />
                   <input
                     {...register('nome_fiscal')}
                     className="w-full bg-white/10 border-none rounded-xl py-3 px-4 text-xs font-bold text-white outline-none focus:ring-2 focus:ring-brand-gold/50"
                     placeholder="Nome do Fiscal"
                   />
                   {errors.nome_fiscal && <p className="text-rose-400 text-[10px] font-bold">{errors.nome_fiscal.message}</p>}
                </div>
             </div>
          </div>

          <div className="bg-amber-50 p-6 rounded-3xl border border-amber-100 space-y-3">
             <div className="flex items-center gap-2 text-amber-600">
                <AlertTriangle className="w-5 h-5" />
                <p className="text-xs font-black uppercase tracking-tight italic">Aviso de Automação</p>
             </div>
             <p className="text-[10px] text-amber-700 font-bold leading-relaxed">
               Ao salvar este formulário, a O.S. será marcada como **FINALIZADA** e o imóvel no CRM será atualizado para **REFORMA FINALIZADA** automaticamente.
             </p>
          </div>
        </div>
      </div>

      {/* Footer / Action */}
      <div className="flex items-center justify-between bg-white p-6 rounded-3xl shadow-xl border border-slate-200">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-slate-900 font-black">Concluir Entrega Técnica</p>
            <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest italic">
              Este procedimento é irreversível
            </p>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="flex items-center gap-3 bg-brand-green text-white px-10 py-4 rounded-2xl font-black hover:bg-emerald-700 transition-all hover:shadow-xl disabled:opacity-50"
        >
          {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
          <span>Finalizar Obra em {watch('localidade') || 'Local'}</span>
        </button>
      </div>
    </form>
  );
};
