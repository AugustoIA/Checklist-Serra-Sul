'use client';

import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { checklistSchema, type ChecklistInput } from '@/schemas/checklistSchema';
import { CHECKLIST_DATA } from '@/lib/checklist-data';
import { PropertySearch } from './PropertySearch';
import { 
  Save, 
  ChevronLeft, 
  Calendar, 
  User, 
  Info, 
  Camera, 
  CheckCircle2, 
  Activity,
  ArrowRight,
  Hash,
  Home,
  Loader2,
  MapPin,
  Printer,
  BarChart3,
  Plus,
  Trash2,
  FileText,
  ImageIcon
} from 'lucide-react';
import { generateNextChecklistNumber } from '@/app/actions/checklist.actions';
import { useCreateChecklist, useUpdateChecklist } from '@/hooks/useChecklists';
import { useOrders } from '@/hooks/useOS';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { generateChecklistPDF } from '@/lib/utils/pdf.utils';
import { uploadFile } from '@/lib/supabase/storage-client';
import { toast } from 'sonner';

export const ChecklistForm = ({ initialData }: { initialData?: any }) => {
  const router = useRouter();
  const createMutation = useCreateChecklist();
  const updateMutation = useUpdateChecklist();
  const { data: allOSs } = useOrders();
  const [activeTab, setActiveTab] = useState('externa');
  const [nextNumber, setNextNumber] = useState('...');

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChecklistInput>({
    resolver: zodResolver(checklistSchema),
    defaultValues: initialData || {
      num_checklist: '',
      data_registro: new Date().toISOString().split('T')[0],
      data_inspecao: new Date().toISOString().split('T')[0],
      itens_json: {},
      fotos_json: {},
    },
  });

  const itensWatch = watch('itens_json') || {};
  const fotosWatch = watch('fotos_json') || {};

  useEffect(() => {
    if (initialData) {
      reset(initialData);
    }
  }, [initialData, reset]);

  useEffect(() => {
    if (!initialData) {
      generateNextChecklistNumber().then(setNextNumber);
    }
  }, [initialData]);

  useEffect(() => {
    if (nextNumber !== '...' && !initialData) {
      setValue('num_checklist', nextNumber);
    }
  }, [nextNumber, setValue, initialData]);

  const onPropertySelect = (property: any) => {
    setValue('complemento', property.complemento);
    setValue('modelo', property.modelo || '');
    
    const currentItens = { ...itensWatch };
    currentItens._bairro = property.bairro;
    setValue('itens_json', currentItens, { shouldDirty: true });
  };

  const handleItemChange = (itemId: number, checked: boolean) => {
    const current = { ...itensWatch };
    if (checked) {
      current[itemId] = { checked: true, qty: '' };
    } else {
      delete current[itemId];
      removeItemPhoto(itemId);
    }
    setValue('itens_json', current, { shouldDirty: true });
  };

  const handleQtyChange = (itemId: number, qty: string) => {
    const current = { ...itensWatch };
    if (current[itemId]) {
      current[itemId].qty = qty;
      setValue('itens_json', current, { shouldDirty: true });
    }
  };

  const handleValueChange = (itemId: number | string, valor: string) => {
    const current = { ...itensWatch };
    if (current[itemId]) {
      current[itemId].valor = valor;
      setValue('itens_json', current, { shouldDirty: true });
    }
  };

  const addCustomItem = () => {
    const id = `_CUSTOM_${Date.now()}`;
    const current = { ...itensWatch };
    current[id] = { label: '', qty: '', valor: '', checked: true };
    setValue('itens_json', current, { shouldDirty: true });
  };

  const removeCustomItem = (id: string) => {
    const current = { ...itensWatch };
    delete current[id];
    setValue('itens_json', current, { shouldDirty: true });

    const currentFotos = { ...fotosWatch };
    delete currentFotos[id];
    setValue('fotos_json', currentFotos, { shouldDirty: true });
  };

  const handleItemPhoto = async (itemId: string, file: File) => {
    try {
      toast.info('Fazendo upload da evidência...', { id: `up-${itemId}` });
      const res = await uploadFile(file, 'checklists', 'obras/inspecoes');
      
      if (res.success && res.url) {
        const currentFotos = watch('fotos_json') || {};
        setValue('fotos_json', { ...currentFotos, [itemId]: res.url });
        toast.success('Foto vinculada!', { id: `up-${itemId}` });
      } else {
        toast.error('Erro no upload: ' + res.error, { id: `up-${itemId}` });
      }
    } catch (err) {
      toast.error('Erro ao processar imagem.', { id: `up-${itemId}` });
    }
  };

  const removeItemPhoto = (id: number | string) => {
    const currentFotos = { ...fotosWatch };
    delete currentFotos[id];
    setValue('fotos_json', currentFotos, { shouldDirty: true });
  };

  const updateCustomItem = (id: string, field: string, value: string) => {
    const current = { ...itensWatch };
    if (current[id]) {
      current[id][field] = value;
      setValue('itens_json', current, { shouldDirty: true });
    }
  };

  const linkedOS = React.useMemo(() => {
    if (!allOSs || !initialData) return null;
    
    const clId = initialData.id?.toString();
    const clNum = initialData.num_checklist;
    const clAddr = initialData.complemento;

    return allOSs.find((os: any) => {
      if (os.status === 'finalizada') return false;
      const links = os.checklist_vinculado ? os.checklist_vinculado.split(',') : [];
      if (links.includes(clId) || links.includes(clNum)) return true;
      if (clAddr && os.complemento === clAddr) return true;
      return false;
    });
  }, [allOSs, initialData]);

  const onSubmit = async (data: ChecklistInput) => {
    try {
      if (initialData?.id) {
        await updateMutation.mutateAsync({ id: initialData.id, data: data });
      } else {
        await createMutation.mutateAsync(data);
      }
      toast.success('Checklist processado com sucesso!');
      router.push('/checklists');
    } catch (error) {
      toast.error('Ocorreu um erro ao salvar o checklist.');
    }
  };

  const tabs = [
    ...Object.entries(CHECKLIST_DATA),
    ['adicionais', { title: 'Adicionais', icon: <Plus className="w-4 h-4" /> }]
  ];

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 animate-in fade-in duration-500 pb-20">
      {/* Header Info */}
      <div className="card-enterprise !p-4 space-y-4 relative overflow-hidden">
        <div className="flex items-center justify-between relative z-50">
          <div className="flex items-center gap-2">
            <Link href="/checklists" className="p-1 hover:bg-slate-100 rounded transition-colors">
              <ChevronLeft className="w-4 h-4 text-slate-400" />
            </Link>
            <div className="flex flex-col">
              <h2 className="text-[17px] font-bold text-gray-900 tracking-tight leading-none">
                {initialData ? `Inspecão ${initialData.num_checklist}` : 'Nova Inspeção de Campo'}
              </h2>
              <p className="text-[12px] font-medium text-[#8E8E93] mt-0.5">Serra Sul Engenharia SST</p>
            </div>
          </div>

          {initialData && (
            <div className="relative group/pdf z-50">
              <button
                type="button"
                className="btn-secondary text-[12px] px-4 py-2"
              >
                <Printer className="w-4 h-4" />
                PDF
              </button>

              <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-lg shadow-2xl border border-slate-200 py-2 hidden group-hover/pdf:block z-[999] animate-in fade-in slide-in-from-top-1 duration-200">
                <p className="px-4 pb-1 mb-1 border-b border-slate-100 text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">Destinatário</p>
                <button type="button" onClick={() => generateChecklistPDF(watch(), { withValues: false })} className="w-full text-left px-4 py-2 text-[10px] font-bold uppercase text-slate-600 hover:bg-emerald-50 hover:text-emerald-700 transition-colors flex items-center gap-3">
                   <FileText className="w-4 h-4" /> Para Empresa
                </button>
                <button type="button" onClick={() => generateChecklistPDF(watch(), { withValues: true })} className="w-full text-left px-4 py-2 text-[10px] font-bold uppercase text-slate-600 hover:bg-emerald-50 hover:text-emerald-700 transition-colors flex items-center gap-3">
                   <BarChart3 className="w-4 h-4" /> Uso Interno
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-2 border-t border-slate-100">
          <div className="space-y-1">
            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Nº Registro</label>
            <input {...register('num_checklist')} className="w-full bg-slate-50 border border-slate-200 rounded-sm px-3 py-1.5 text-[11px] font-black text-slate-700 outline-none focus:ring-1 focus:ring-emerald-500" />
          </div>

          <div className="space-y-1 md:col-span-2">
            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Unidade Habitacional / Localização</label>
            <PropertySearch onSelect={onPropertySelect} placeholder="Buscar imóvel..." />
            <input type="hidden" {...register('complemento')} />
          </div>

          <div className="space-y-1">
            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Tipologia</label>
            <select {...register('modelo')} className="w-full bg-slate-50 border border-slate-200 rounded-sm px-3 py-1.5 text-[11px] font-black text-slate-700 outline-none focus:ring-1 focus:ring-emerald-500">
              <option value="">Selecione...</option>
              <option value="CASA AMEC">CASA AMEC</option>
              <option value="IMPERIAL">IMPERIAL</option>
              <option value="FLAT">FLAT</option>
              <option value="APARTAMENTO">APARTAMENTO</option>
              <option value="OUTROS">OUTROS</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="sticky top-0 md:relative z-30 bg-slate-100 border border-slate-200 rounded-md p-0.5 flex items-center gap-0.5 overflow-x-auto custom-scrollbar no-scrollbar shadow-sm">
        {tabs.map(([key, section]) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            className={`flex-shrink-0 px-3 py-2 rounded-xl text-[12px] font-semibold transition-all flex items-center gap-2 ${
              activeTab === key
                ? 'bg-[#10B981] text-white shadow-sm'
                : 'bg-transparent text-[#8E8E93] hover:text-gray-900 hover:bg-white/60'
            }`}
          >
            {typeof section.icon === 'string' ? (
              <span className={`text-[14px] ${activeTab === key ? 'grayscale-0 opacity-100' : 'grayscale opacity-60'}`}>{section.icon}</span>
            ) : (
              React.cloneElement(section.icon as React.ReactElement, { 
                className: `w-3.5 h-3.5 ${activeTab === key ? 'text-emerald-500' : 'text-slate-400'}` 
              })
            )}
            <span>{section.title}</span>
          </button>
        ))}
      </div>

      {/* Active Tab Content */}
      <div className="card-enterprise !p-0 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-3">
             <div className="p-2 bg-white rounded border border-slate-200 shadow-sm flex items-center justify-center w-8 h-8">
                {activeTab === 'adicionais' ? (
                   <Plus className="w-4 h-4 text-emerald-600" />
                ) : (
                   <span className="text-[14px] leading-none">{(CHECKLIST_DATA as any)[activeTab]?.icon}</span>
                )}
             </div>
             <div>
                <h3 className="text-[13px] font-black text-slate-800 uppercase tracking-tight">
                  {activeTab === 'adicionais' ? 'Itens Customizados' : (CHECKLIST_DATA as any)[activeTab]?.title}
                </h3>
                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-none mt-1">Conformidade Técnica S.S.</p>
             </div>
          </div>
          <div className="text-[10px] font-black text-emerald-600 uppercase tracking-widest bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-sm">
            {Object.keys(itensWatch || {}).length} Itens
          </div>
        </div>

        <div className="p-4 md:p-6 bg-white">
          {activeTab === 'adicionais' ? (
            <div className="space-y-4">
               <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                 <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Inclusão de serviços e ambientes específicos fora do padrão.</p>
                 <button type="button" onClick={addCustomItem} className="flex items-center gap-2 bg-emerald-600 text-white px-4 py-2 rounded-sm text-[10px] font-black uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-sm">
                   <Plus className="w-4 h-4" /> Adicionar Item
                 </button>
               </div>

               <div className="space-y-2">
                 {Object.entries(itensWatch)
                   .filter(([k]) => k.startsWith('_CUSTOM_'))
                   .map(([id, data]: [string, any]) => (
                     <div key={id} className="grid grid-cols-1 md:grid-cols-12 gap-3 p-3 bg-slate-50 border border-slate-200 rounded-sm">
                        <div className="md:col-span-8 flex flex-col gap-1">
                          <label className="text-[8px] font-black text-slate-400 uppercase">Descrição do Item</label>
                          <input type="text" value={data.label} onChange={(e) => updateCustomItem(id, 'label', e.target.value)} className="w-full bg-white border border-slate-200 rounded-sm px-3 py-1.5 text-[11px] font-black text-slate-700" />
                        </div>
                        <div className="md:col-span-2 flex flex-col gap-1">
                          <label className="text-[8px] font-black text-slate-400 uppercase">Qtd</label>
                          <input type="text" value={data.qty} onChange={(e) => updateCustomItem(id, 'qty', e.target.value)} className="w-full bg-white border border-slate-200 rounded-sm px-3 py-1.5 text-[11px] font-black text-slate-700 text-center" />
                        </div>
                        <div className="md:col-span-2 flex items-center justify-end gap-2 pt-4">
                           <button type="button" onClick={() => removeCustomItem(id)} className="p-2 text-slate-300 hover:text-rose-500 transition-colors"><Trash2 className="w-4 h-4" /></button>
                        </div>
                     </div>
                   ))}
               </div>
            </div>
          ) : (CHECKLIST_DATA as any)[activeTab]?.subsections ? (
            <div className="space-y-8">
              {Object.entries(CHECKLIST_DATA[activeTab].subsections || {}).map(([subKey, subsection]: [string, any]) => (
                <div key={subKey} className="space-y-2">
                  <div className="border-b border-slate-100 pb-1 mb-2">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{subsection.title}</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-1">
                    {subsection.items.map((item: any) => (
                      <ItemRow 
                        key={item.id} 
                        item={item} 
                        checked={!!itensWatch[item.id]} 
                        qty={itensWatch[item.id]?.qty || ''}
                        valor={itensWatch[item.id]?.valor || ''}
                        photo={fotosWatch[item.id]}
                        onCheck={(c) => handleItemChange(item.id, c)}
                        onQtyChange={(q) => handleQtyChange(item.id, q)}
                        onValueChange={(v) => handleValueChange(item.id, v)}
                        onPhotoChange={(f) => handleItemPhoto(item.id.toString(), f)}
                        onPhotoRemove={() => removeItemPhoto(item.id.toString())}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-1">
              {CHECKLIST_DATA[activeTab].items?.map((item: any) => (
                <ItemRow 
                  key={item.id} 
                  item={item} 
                  checked={!!itensWatch[item.id]} 
                  qty={itensWatch[item.id]?.qty || ''}
                  valor={itensWatch[item.id]?.valor || ''}
                  photo={fotosWatch[item.id]}
                  onCheck={(c) => handleItemChange(item.id, c)}
                  onQtyChange={(q) => handleQtyChange(item.id, q)}
                  onValueChange={(v) => handleValueChange(item.id, v)}
                  onPhotoChange={(f) => handleItemPhoto(item.id.toString(), f)}
                  onPhotoRemove={() => removeItemPhoto(item.id.toString())}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Área de Submissão */}
      <div className="mt-6 bg-white border border-gray-200 p-5 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4 shadow-sm mb-6">
         <div className="flex items-center gap-3">
            <div className="p-3 bg-emerald-100 rounded-xl">
               <Activity className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
               <p className="text-[14px] font-bold text-gray-900 leading-none">Salvar Inspecção</p>
               <p className="text-[12px] font-medium text-[#8E8E93] mt-0.5">Distribuição e sincronização em nuvem</p>
            </div>
         </div>
         <div className="flex flex-col md:flex-row items-center gap-2 w-full md:w-auto">
             <button
                type="button"
                onClick={() => generateChecklistPDF(watch(), { withValues: true })}
                className="btn-secondary text-[12px] w-full md:w-auto"
             >
                 <Printer className="w-4 h-4" />
                 Salvar em PDF
             </button>
             <button
                type="button"
                onClick={() => toast.success('Notificação encaminhada com sucesso para a equipe técnica.')}
                className="btn-secondary text-[12px] w-full md:w-auto"
             >
                 <Activity className="w-4 h-4" />
                 Enviar Notificação
             </button>
             <button
                type="submit"
                disabled={isSubmitting}
                className="btn-primary text-[13px] w-full md:w-auto px-6"
             >
                {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                Salvar Inspecção
             </button>
         </div>
      </div>
    </form>
  );
};

const ItemRow = ({ item, checked, qty, valor, photo, onCheck, onQtyChange, onValueChange, onPhotoChange, onPhotoRemove }: any) => {
  return (
    <div className={`flex items-center gap-2 py-1 px-2 rounded-sm transition-all border ${checked ? 'bg-emerald-50/20 border-emerald-100 shadow-sm' : 'bg-transparent border-transparent hover:bg-slate-50' }`}>
      <label className="flex-1 flex items-center gap-2 cursor-pointer">
        <input type="checkbox" checked={checked} onChange={(e) => onCheck(e.target.checked)} className="h-3.5 w-3.5 rounded-sm border-slate-300 transition-all checked:bg-brand-navy focus:ring-0" />
        <span className={`text-[11px] uppercase tracking-tight transition-colors ${checked ? 'text-slate-900 font-black' : 'text-slate-500 font-bold'}`}>{item.text}</span>
      </label>
      
      {checked && (
        <div className="flex items-center gap-2 animate-in slide-in-from-right-2 duration-200">
          <div className="flex items-center">
            {photo ? (
              <div className="relative">
                <img src={photo} alt="Preview" className="w-7 h-7 object-cover rounded-sm border border-emerald-500 shadow-sm" />
                <button type="button" onClick={onPhotoRemove} className="absolute -top-1 -right-1 bg-rose-500 text-white rounded-full p-0.5"><Trash2 className="w-2 h-2" /></button>
              </div>
            ) : (
              <label className="w-7 h-7 bg-white text-slate-300 rounded-sm border border-dashed border-slate-200 hover:text-emerald-500 hover:border-emerald-500 transition-all cursor-pointer flex items-center justify-center">
                <Camera className="w-3.5 h-3.5" />
                <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => e.target.files?.[0] && onPhotoChange(e.target.files[0])} />
              </label>
            )}
          </div>
          {item.hasQty && (
            <input type="text" placeholder="QTD" value={qty} onChange={(e) => onQtyChange(e.target.value)} className="w-10 h-6 bg-white border border-slate-200 rounded-sm text-[9px] font-black text-center text-slate-800 outline-none focus:border-emerald-500" />
          )}
          <div className="flex items-center gap-1">
             <span className="text-[8px] font-black text-slate-300">R$</span>
             <input type="text" placeholder="0.00" value={valor} onChange={(e) => onValueChange(e.target.value)} className="w-14 h-6 bg-white border border-slate-200 rounded-sm text-[9px] font-black text-right text-slate-800 outline-none focus:border-emerald-500" />
          </div>
        </div>
      )}
    </div>
  );
};
