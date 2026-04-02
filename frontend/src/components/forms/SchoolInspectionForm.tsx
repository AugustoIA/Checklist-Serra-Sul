'use client';

import React, { useState, useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { 
  Plus, 
  Trash2, 
  Camera, 
  Save, 
  ChevronLeft, 
  School, 
  Calendar, 
  Hash, 
  Info,
  Loader2,
  X,
  FileText
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useCreateSchoolInspection } from '@/hooks/useSchools';
import { generateNextSchoolInspectionNumber } from '@/app/actions/school.actions';
import { toast } from 'sonner';

const BLOCOS = ['Infantil', 'Fundamental 01', 'Fundamental 02', 'Ensino Médio'];

export const SchoolInspectionForm = () => {
  const router = useRouter();
  const createMutation = useCreateSchoolInspection();
  const [nextNumber, setNextNumber] = useState('...');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors }
  } = useForm({
    defaultValues: {
      num_inspeccao: '',
      escola_nome: '',
      sap_id: '',
      data_inspecao: new Date().toISOString().split('T')[0],
      items: [
        {
          bloco: 'Fundamental 01',
          local: '',
          descricao_problema: '',
          data_limite: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          fotos_antes: [] as string[]
        }
      ]
    }
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "items"
  });

  useEffect(() => {
    generateNextSchoolInspectionNumber().then(setNextNumber);
  }, []);

  useEffect(() => {
    if (nextNumber !== '...') {
      setValue('num_inspeccao', nextNumber);
    }
  }, [nextNumber, setValue]);

  const handlePhotoCapture = (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result as string;
      const currentItems = watch('items');
      const itemPhotos = [...(currentItems[index].fotos_antes || [])];
      itemPhotos.push(base64);
      setValue(`items.${index}.fotos_antes`, itemPhotos);
    };
    reader.readAsDataURL(file);
  };

  const removePhoto = (itemIndex: number, photoIndex: number) => {
    const currentItems = watch('items');
    const itemPhotos = [...(currentItems[itemIndex].fotos_antes || [])];
    itemPhotos.splice(photoIndex, 1);
    setValue(`items.${itemIndex}.fotos_antes`, itemPhotos);
  };

  const onSubmit = async (data: any) => {
    setIsSubmitting(true);
    try {
      const { items, ...header } = data;
      const result = await createMutation.mutateAsync({ header, items });
      
      if (result.success) {
        toast.success('Inspeção escolar criada com sucesso!');
        router.push('/escolas');
      } else {
        toast.error('Erro ao salvar: ' + result.error);
      }
    } catch (err: any) {
      toast.error('Erro catastrófico: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const itemsWatch = watch('items');

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-8 pb-32">
      {/* Header Info */}
      <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm space-y-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-brand-gold/5 blur-3xl rounded-full -mr-16 -mt-16" />
        
        <div className="flex items-center justify-between relative z-10">
          <div className="flex items-center gap-4">
            <Link href="/escolas" className="p-3 bg-slate-50 hover:bg-slate-100 rounded-2xl transition-all">
              <ChevronLeft className="w-6 h-6 text-slate-400" />
            </Link>
            <div>
              <h2 className="text-3xl font-black text-slate-800 italic">Nova Inspeção Escolar</h2>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Identificação e Registro do Cabeçalho</p>
            </div>
          </div>
          <div className="bg-brand-dark px-6 py-3 rounded-2xl text-white shadow-xl flex items-center gap-3">
             <Hash className="w-5 h-5 text-brand-gold" />
             <span className="font-black text-sm tracking-tighter">{nextNumber}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative z-10">
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Unidade Escolar</label>
            <div className="relative group">
               <School className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300 group-focus-within:text-brand-green transition-colors" />
               <input
                 {...register('escola_nome', { required: 'Nome da escola é obrigatório' })}
                 className="w-full bg-slate-50 border-none rounded-2xl py-4 pl-12 pr-6 font-bold text-slate-700 outline-none focus:ring-4 focus:ring-brand-green/10 transition-all"
                 placeholder="Digite o nome da escola..."
               />
            </div>
            {errors.escola_nome && <p className="text-rose-500 text-[10px] font-bold ml-4">{errors.escola_nome.message as string}</p>}
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">ID SAP (Se houver)</label>
            <div className="relative group">
               <FileText className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300 group-focus-within:text-brand-gold transition-colors" />
               <input
                 {...register('sap_id')}
                 className="w-full bg-slate-50 border-none rounded-2xl py-4 pl-12 pr-6 font-bold text-slate-700 outline-none focus:ring-4 focus:ring-brand-gold/10 transition-all"
                 placeholder="Ex: 8000123456"
               />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Data da Inspeção</label>
            <div className="relative group">
               <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300 group-focus-within:text-brand-green transition-colors" />
               <input
                 type="date"
                 {...register('data_inspecao', { required: true })}
                 className="w-full bg-slate-50 border-none rounded-2xl py-4 pl-12 pr-6 font-bold text-slate-700 outline-none focus:ring-4 focus:ring-brand-green/10 transition-all"
               />
            </div>
          </div>
        </div>
      </div>

      {/* Dynamic Environment Items */}
      <div className="space-y-6">
        <div className="flex items-center justify-between px-4">
           <div>
              <h3 className="text-xl font-black text-slate-800 italic flex items-center gap-2">
                 Locais de Inspeção
                 <span className="bg-brand-gold/20 text-brand-gold text-[10px] px-2 py-0.5 rounded-full not-italic">{fields.length}</span>
              </h3>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Descreva cada problema encontrado por ambiente</p>
           </div>
           <button
             type="button"
             onClick={() => append({ bloco: 'Fundamental 01', local: '', descricao_problema: '', data_limite: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], fotos_antes: [] })}
             className="flex items-center gap-2 bg-slate-900 text-white px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-black transition-all shadow-lg active:scale-95"
           >
             <Plus className="w-4 h-4" /> Adicionar Ambiente
           </button>
        </div>

        <div className="space-y-6">
          {fields.map((field, index) => (
            <div key={field.id} className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm space-y-6 animate-in slide-in-from-bottom-4 duration-300 relative group/item">
              <div className="flex items-center justify-between">
                 <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-slate-900 text-white rounded-xl flex items-center justify-center font-black text-sm">
                       {index + 1}
                    </div>
                    <span className="text-sm font-black text-slate-800 uppercase tracking-widest">Ambiente {index + 1}</span>
                 </div>
                 {fields.length > 1 && (
                   <button
                     type="button"
                     onClick={() => remove(index)}
                     className="p-3 bg-rose-50 text-rose-500 rounded-2xl hover:bg-rose-500 hover:text-white transition-all shadow-sm opacity-0 group-hover/item:opacity-100"
                   >
                     <Trash2 className="w-5 h-5" />
                   </button>
                 )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="space-y-2">
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-2">Bloco / Setor</label>
                  <select
                    {...register(`items.${index}.bloco` as const)}
                    className="w-full bg-slate-50 border-none rounded-xl py-3 px-4 text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-brand-gold/20"
                  >
                    {BLOCOS.map(b => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>

                <div className="space-y-2 lg:col-span-2">
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-2">Local Específico (Sala, Pátio, etc.)</label>
                  <input
                    {...register(`items.${index}.local` as const, { required: 'Local é obrigatório' })}
                    className="w-full bg-slate-50 border-none rounded-xl py-3 px-4 text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-brand-gold/20"
                    placeholder="Ex: Sala 04 / Banheiro Feminino"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-2">Prazo para Solução</label>
                  <input
                    type="date"
                    {...register(`items.${index}.data_limite` as const)}
                    className="w-full bg-slate-50 border-none rounded-xl py-3 px-4 text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-brand-green/20"
                  />
                </div>
              </div>

              <div className="space-y-2">
                 <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-2">Descrição Detalhada do Problema</label>
                 <textarea
                   {...register(`items.${index}.descricao_problema` as const, { required: 'Descrição é obrigatória' })}
                   rows={3}
                   className="w-full bg-slate-50 border-none rounded-2xl py-4 px-4 text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-brand-gold/10 resize-none"
                   placeholder="Descreva o que precisa ser consertado..."
                 />
              </div>

              {/* Photo Upload Section */}
              <div className="space-y-3">
                 <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-2 flex items-center gap-2">
                    <Camera className="w-3 h-3" />
                    Fotos do Antes (Evidências)
                 </label>
                 <div className="flex flex-wrap gap-4">
                    {itemsWatch[index].fotos_antes?.map((photo, pIdx) => (
                      <div key={pIdx} className="relative w-24 h-24 rounded-2xl overflow-hidden border-2 border-brand-gold shadow-md animate-in zoom-in-75">
                         <img src={photo} alt="Preview" className="w-full h-full object-cover" />
                         <button
                           type="button"
                           onClick={() => removePhoto(index, pIdx)}
                           className="absolute top-1 right-1 bg-rose-500 text-white rounded-full p-1 shadow-lg hover:bg-rose-600 transition-colors"
                         >
                           <X className="w-3 h-3" />
                         </button>
                      </div>
                    ))}
                    
                    <label className="w-24 h-24 bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center cursor-pointer hover:bg-brand-gold/5 hover:border-brand-gold group/cam transition-all">
                       <Camera className="w-6 h-6 text-slate-300 group-hover/cam:scale-110 group-hover/cam:text-brand-gold transition-all" />
                       <span className="text-[8px] font-black text-slate-400 uppercase tracking-tighter mt-1 group-hover/cam:text-brand-gold">Câmera</span>
                       <input
                         type="file"
                         accept="image/*"
                         capture="environment"
                         className="hidden"
                         onChange={(e) => handlePhotoCapture(index, e)}
                       />
                    </label>
                 </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Submit Section (Fixed at bottom) */}
      <div className="fixed bottom-6 left-0 right-0 flex justify-center px-4 z-50 pointer-events-none">
         <div className="bg-slate-900/90 backdrop-blur-xl p-4 rounded-[2.5rem] shadow-2xl border border-white/10 flex items-center justify-between w-full max-w-lg pointer-events-auto ring-1 ring-black/5 animate-in slide-in-from-bottom-8 duration-500">
            <div className="flex items-center gap-3 pl-4">
               <div className="w-10 h-10 bg-brand-gold/20 rounded-2xl flex items-center justify-center text-brand-gold">
                  <Save className="w-5 h-5" />
               </div>
               <div className="hidden sm:block">
                  <p className="text-white text-xs font-black italic">Finalizar Inspeção</p>
                  <p className="text-white/40 text-[8px] font-bold uppercase tracking-widest leading-none">Salvar {fields.length} Ambientes</p>
               </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="bg-brand-green text-white px-10 py-4 rounded-3xl font-black text-sm uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-xl disabled:opacity-50 flex items-center gap-3 active:scale-95"
            >
              {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
              Salvar Registro
            </button>
         </div>
      </div>
    </form>
  );
};
