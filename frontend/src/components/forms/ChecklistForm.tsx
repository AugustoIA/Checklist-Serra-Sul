'use client';

import React, { useState, useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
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
  ClipboardCheck,
  Home,
  Loader2,
  MapPin,
  Printer,
  BarChart3,
  Plus,
  Trash2
} from 'lucide-react';
import { generateNextChecklistNumber } from '@/app/actions/checklist.actions';
import { useCreateChecklist, useUpdateChecklist } from '@/hooks/useChecklists';
import { useOrders } from '@/hooks/useOS';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { generateChecklistPDF } from '@/lib/utils/pdf.utils';
import { 
  FileText 
} from 'lucide-react';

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
    formState: { errors, isSubmitting, isDirty },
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
    
    // Armazenar bairro no JSON para persistência sem mudar o schema do banco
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

    // Also remove photo
    const currentFotos = { ...fotosWatch };
    delete currentFotos[id];
    setValue('fotos_json', currentFotos, { shouldDirty: true });
  };

  const handleCustomPhoto = async (id: string, file: File) => {
    if (!file) return;
    
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      const currentFotos = { ...fotosWatch };
      currentFotos[id] = base64String;
      setValue('fotos_json', currentFotos, { shouldDirty: true });
    };
    reader.readAsDataURL(file);
  };

  const removeCustomPhoto = (id: string) => {
    const currentFotos = { ...fotosWatch };
    delete currentFotos[id];
    setValue('fotos_json', currentFotos, { shouldDirty: true });
  };

  const handleItemPhoto = async (id: number | string, file: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      const currentFotos = { ...fotosWatch };
      currentFotos[id] = base64String;
      setValue('fotos_json', currentFotos, { shouldDirty: true });
    };
    reader.readAsDataURL(file);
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

  // Logic to find linked OS
  const checklistData = watch();
  const linkedOS = React.useMemo(() => {
    if (!allOSs || !initialData) return null;
    
    const clId = initialData.id?.toString();
    const clNum = initialData.num_checklist;
    const clAddr = initialData.complemento;

    return allOSs.find((os: any) => {
      if (os.status === 'finalizada') return false;
      
      const links = os.checklist_vinculado 
        ? os.checklist_vinculado.split(',').map((s: string) => s.trim()).filter(Boolean)
        : [];
        
      if (links.includes(clId) || links.includes(`CK-${clId}`) || links.includes(clNum)) return true;
      
      if (clAddr && (os.complemento === clAddr || (Array.isArray(os.complemento) && os.complemento.includes(clAddr)))) return true;
      
      return false;
    });
  }, [allOSs, initialData]);

  const onSubmit = async (data: ChecklistInput) => {
    try {
      if (initialData?.id) {
        const result = await updateMutation.mutateAsync({ id: initialData.id, data });
        if (result.success) {
          router.push('/checklists');
        } else {
          alert('Erro ao atualizar: ' + result.error);
        }
      } else {
        const result = await createMutation.mutateAsync(data);
        if (result.success) {
          router.push('/checklists');
        } else {
          alert('Erro ao salvar checklist: ' + result.error);
        }
      }
    } catch (error) {
      console.error(error);
      alert('Erro catastrófico ao salvar.');
    }
  };

  const tabs = [
    ...Object.entries(CHECKLIST_DATA),
    ['adicionais', { title: 'Adicionais', icon: <Plus className="w-4 h-4" /> }]
  ];

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
      {/* Header Info - Explicit overflow-visible and high z-index */}
      <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6 relative z-40 overflow-visible">
        <div className="flex items-center justify-between relative z-10">
          <div className="flex items-center gap-4">
            <Link href="/checklists" className="p-2 hover:bg-slate-100 rounded-xl transition-colors">
              <ChevronLeft className="w-6 h-6 text-slate-400" />
            </Link>
            <div>
              <h2 className="text-2xl font-black text-slate-800">
                {initialData ? `Editar Checklist ${initialData.num_checklist}` : 'Novo Checklist de Inspeção'}
              </h2>
              {isDirty && (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-orange-100 text-orange-600 text-[10px] font-black uppercase tracking-widest mt-1 animate-pulse">
                  <Activity className="w-3 h-3" />
                  Modificado
                </span>
              )}
            </div>
          </div>

          {initialData && (
            <div className="relative group/pdf z-50">
              <button
                type="button"
                className="flex items-center gap-2 bg-white text-slate-600 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider hover:bg-slate-50 transition-all border border-slate-200 shadow-sm"
              >
                <Printer className="w-4 h-4 text-brand-gold" />
                Gerar PDF
                <ChevronLeft className="w-3 h-3 -rotate-90 group-hover/pdf:rotate-90 transition-transform" />
              </button>

              <div className="absolute right-0 bottom-full mb-2 w-56 bg-white rounded-2xl shadow-2xl border border-slate-100 py-3 hidden group-hover/pdf:block z-[999] animate-in fade-in slide-in-from-bottom-2 duration-200">
                <p className="px-4 pb-2 mb-2 border-b border-slate-50 text-[9px] font-black text-slate-400 uppercase tracking-widest">Opções de Exportação</p>
                <button
                  type="button"
                  onClick={() => generateChecklistPDF(watch(), { withValues: false })}
                  className="w-full text-left px-4 py-2.5 text-[10px] font-black uppercase text-slate-600 hover:bg-brand-green/5 hover:text-brand-green transition-colors flex items-center gap-3"
                >
                  <div className="p-1.5 bg-slate-50 rounded-lg group-hover/pdf:bg-brand-green/10 transition-colors">
                    <FileText className="w-4 h-4" />
                  </div>
                  Para Empresa (Sem Valor)
                </button>
                <button
                  type="button"
                  onClick={() => generateChecklistPDF(watch(), { withValues: true })}
                  className="w-full text-left px-4 py-2.5 text-[10px] font-black uppercase text-slate-600 hover:bg-brand-gold/5 hover:text-brand-gold transition-colors flex items-center gap-3"
                >
                  <div className="p-1.5 bg-slate-50 rounded-lg group-hover/pdf:bg-brand-gold/10 transition-colors">
                    <BarChart3 className="w-4 h-4" />
                  </div>
                  Uso Interno (Com Valor)
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative z-10">
          <div className="space-y-2">
            <label className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <Hash className="w-3 h-3" />
              Nº do Checklist
            </label>
            <input
              {...register('num_checklist')}
              className="w-full bg-slate-50 border-none rounded-xl py-3 px-4 text-sm font-bold focus:ring-2 focus:ring-brand-green/20 outline-none"
              placeholder="Ex: CL2026001"
            />
            {errors.num_checklist && <p className="text-rose-500 text-[10px] font-bold">{errors.num_checklist.message}</p>}
          </div>

          <div className="space-y-2 md:col-span-2">
            <label className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <MapPin className="w-3 h-3" />
              Localização (Complemento)
            </label>
            <PropertySearch 
              onSelect={onPropertySelect} 
              placeholder="Busque o endereço ou complemento do imóvel..." 
            />
            <input type="hidden" {...register('complemento')} />
            {errors.complemento && <p className="text-rose-500 text-[10px] font-bold">{errors.complemento.message}</p>}
          </div>

          <div className="space-y-2">
            <label className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <Home className="w-3 h-3" />
              Modelo de Imóvel
            </label>
            <select
              {...register('modelo')}
              className="w-full bg-slate-50 border-none rounded-xl py-3 px-4 text-sm font-bold focus:ring-2 focus:ring-brand-green/20 outline-none"
            >
              <option value="">Selecione...</option>
              <option value="CASA AMEC">CASA AMEC</option>
              <option value="IMPERIAL">IMPERIAL</option>
              <option value="FLAT">FLAT</option>
              <option value="APARTAMENTO">APARTAMENTO</option>
              <option value="OUTROS">OUTROS</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <Activity className="w-3 h-3" />
              Tipo de Escopo
            </label>
            <select
              {...register('tipo_escopo')}
              className="w-full bg-slate-50 border-none rounded-xl py-3 px-4 text-sm font-bold focus:ring-2 focus:ring-brand-green/20 outline-none"
            >
              <option value="Reforma Completa">Reforma Completa</option>
              <option value="Escopo Reduzido">Escopo Reduzido</option>
              <option value="Manutenção">Manutenção</option>
              <option value="Outros">Outros</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <Calendar className="w-3 h-3" />
              Data da Inspeção
            </label>
            <input
              type="date"
              {...register('data_inspecao')}
              className="w-full bg-slate-50 border-none rounded-xl py-3 px-4 text-sm font-bold focus:ring-2 focus:ring-brand-green/20 outline-none"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <Camera className="w-3 h-3" />
              Relatório de Fotos
            </label>
            <select
              {...register('tipo_relatorio_fotos')}
              className="w-full bg-slate-50 border-none rounded-xl py-3 px-4 text-sm font-bold focus:ring-2 focus:ring-brand-green/20 outline-none"
            >
              <option value="Antes">Antes</option>
              <option value="Depois">Depois</option>
              <option value="Antes e Depois">Antes e Depois</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <User className="w-3 h-3" />
              Fiscal Vale / Fiscalizadora
            </label>
            <input
              {...register('fiscal')}
              className="w-full bg-slate-50 border-none rounded-xl py-3 px-4 text-sm font-bold focus:ring-2 focus:ring-brand-green/20 outline-none"
              placeholder="Nome do fiscal"
            />
          </div>
        </div>
      </div>

      {/* Tabs Navigation - Sticky on mobile for better accessibility */}
      <div className="sticky top-0 md:relative z-30 bg-slate-50/80 backdrop-blur-md py-2 -mx-4 px-4 md:mx-0 md:px-0 md:bg-transparent md:backdrop-blur-none overflow-x-auto custom-scrollbar flex flex-nowrap gap-2 md:gap-3">
        {tabs.map(([key, section]) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            className={`flex-shrink-0 px-4 py-2.5 rounded-xl text-[10px] md:text-xs font-black tracking-wider uppercase transition-all flex items-center gap-2 ${
              activeTab === key
                ? 'bg-brand-green text-white shadow-lg shadow-brand-green/20 -translate-y-1'
                : 'bg-white text-slate-400 hover:text-slate-600 border border-slate-200 shadow-sm'
            }`}
          >
            <span className="text-sm md:text-base">{section.icon}</span>
            <span className="inline">{section.title}</span>
          </button>
        ))}
      </div>

      {/* Active Tab Content */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden animate-in slide-in-from-bottom-4 duration-500">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-lg font-black text-slate-800 flex items-center gap-3">
            <span className="p-2 bg-slate-100 rounded-xl text-xl">
              {activeTab === 'adicionais' ? <Plus className="w-5 h-5 text-brand-gold" /> : (CHECKLIST_DATA as any)[activeTab]?.icon}
            </span>
            {activeTab === 'adicionais' ? 'Itens Adicionais / Personalizados' : (CHECKLIST_DATA as any)[activeTab]?.title}
          </h3>
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest bg-slate-50 px-3 py-1 rounded-full">
            {activeTab === 'adicionais' 
              ? Object.keys(itensWatch || {}).filter(k => k.startsWith('_CUSTOM_')).length
              : Object.keys(itensWatch || {}).filter(id => {
                  const section = (CHECKLIST_DATA as any)[activeTab];
                  if (!section) return false;
                  const itemIds = section.items?.map((i: any) => i.id.toString()) || [];
                  const subIds = Object.values(section.subsections || {}).flatMap((sub: any) => sub.items.map((i: any) => i.id.toString()));
                  return [...itemIds, ...subIds].includes(id);
                }).length
            } Itens Marcados
          </div>
        </div>

        <div className="p-6">
          {activeTab === 'adicionais' ? (
            <div className="space-y-6">
               <div className="flex items-center justify-between mb-2">
                 <p className="text-xs font-bold text-slate-500 italic">Adicione locais ou serviços que não estão no padrão (ex: Calçada, Muro externo).</p>
                 <button 
                   type="button"
                   onClick={addCustomItem}
                   className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider hover:bg-slate-800 transition-all active:scale-95"
                 >
                   <Plus className="w-4 h-4" /> Adicionar Item
                 </button>
               </div>

               <div className="space-y-3">
                 {Object.entries(itensWatch)
                   .filter(([k]) => k.startsWith('_CUSTOM_'))
                   .map(([id, data]: [string, any]) => (
                     <div key={id} className="flex flex-col md:flex-row gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-200 animate-in zoom-in-95 duration-200">
                        <div className="flex-1 space-y-1">
                          <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest pl-1">Descrição do Local/Serviço</label>
                          <input 
                            type="text"
                            value={data.label}
                            onChange={(e) => updateCustomItem(id, 'label', e.target.value)}
                            placeholder="Ex: Calçada externa / Limpeza de entulho"
                            className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-4 text-sm font-bold focus:ring-2 focus:ring-brand-gold/20 outline-none"
                          />
                        </div>
                        <div className="w-full md:w-32 space-y-1">
                          <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest pl-1">Quantidade</label>
                          <input 
                            type="text"
                            value={data.qty}
                            onChange={(e) => updateCustomItem(id, 'qty', e.target.value)}
                            placeholder="Ex: 10m²"
                            className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-4 text-sm font-bold focus:ring-2 focus:ring-brand-gold/20 outline-none text-center"
                          />
                        </div>
                        <div className="w-full md:w-40 space-y-1">
                          <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest pl-1">Valor Unitário</label>
                          <div className="relative">
                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[10px] font-black text-slate-300">R$</span>
                            <input 
                              type="text"
                              value={data.valor}
                              onChange={(e) => updateCustomItem(id, 'valor', e.target.value)}
                              placeholder="0,00"
                              className="w-full bg-white border border-slate-200 rounded-xl py-2.5 pl-10 pr-4 text-sm font-bold focus:ring-2 focus:ring-brand-gold/20 outline-none text-right"
                            />
                          </div>
                        </div>
                        <div className="flex items-end gap-2 pb-1">
                          {/* Photo Capture */}
                          <div className="relative group/photo">
                            {fotosWatch[id] ? (
                              <div className="relative">
                                <img 
                                  src={fotosWatch[id]} 
                                  alt="Preview" 
                                  className="w-10 h-10 object-cover rounded-xl border-2 border-brand-gold shadow-sm" 
                                />
                                <button
                                  type="button"
                                  onClick={() => removeCustomPhoto(id)}
                                  className="absolute -top-1 -right-1 bg-rose-500 text-white rounded-full p-0.5 shadow-lg hover:bg-rose-600 transition-colors"
                                >
                                  <Trash2 className="w-2.5 h-2.5" />
                                </button>
                              </div>
                            ) : (
                              <label className="p-2.5 bg-slate-100 text-slate-400 rounded-xl hover:bg-brand-gold/10 hover:text-brand-gold transition-all border-2 border-dashed border-slate-200 cursor-pointer flex items-center justify-center shadow-sm">
                                <Camera className="w-4 h-4" />
                                <input 
                                  type="file" 
                                  accept="image/*" 
                                  capture="environment"
                                  className="hidden" 
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) handleCustomPhoto(id, file);
                                  }}
                                />
                              </label>
                            )}
                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-slate-800 text-white text-[8px] font-bold rounded opacity-0 group-hover/photo:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                              Tirar Foto
                            </div>
                          </div>

                          <button 
                            type="button"
                            onClick={() => removeCustomItem(id)}
                            className="p-2.5 bg-rose-50 text-rose-500 rounded-xl hover:bg-rose-500 hover:text-white transition-all shadow-sm active:scale-95"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                     </div>
                   ))}

                 {Object.keys(itensWatch).filter(k => k.startsWith('_CUSTOM_')).length === 0 && (
                   <div className="py-12 text-center border-2 border-dashed border-slate-200 rounded-[2rem] bg-slate-50/50">
                     <Plus className="w-8 h-8 text-slate-200 mx-auto mb-2" />
                     <p className="text-sm font-bold text-slate-400">Nenhum item adicional adicionado.</p>
                   </div>
                 )}
               </div>
            </div>
          ) : (CHECKLIST_DATA as any)[activeTab].subsections ? (
            <div className="space-y-10">
              {Object.entries(CHECKLIST_DATA[activeTab].subsections || {}).map(([subKey, subsection]) => (
                <div key={subKey} className="space-y-4">
                  <h4 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] pl-2 border-l-4 border-brand-gold">
                    {subsection.title}
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-2">
                    {subsection.items.map(item => (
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
                        onPhotoChange={(f) => handleItemPhoto(item.id, f)}
                        onPhotoRemove={() => removeItemPhoto(item.id)}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-2">
              {CHECKLIST_DATA[activeTab].items?.map(item => (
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
                  onPhotoChange={(f) => handleItemPhoto(item.id, f)}
                  onPhotoRemove={() => removeItemPhoto(item.id)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Observations */}
      <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        <label className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
          <Info className="w-3 h-3" />
          Observações Adicionais
        </label>
        <textarea
          {...register('observacoes')}
          rows={4}
          className="w-full bg-slate-50 border-none rounded-2xl py-4 px-4 text-sm focus:ring-2 focus:ring-brand-green/20 outline-none resize-none"
          placeholder="Digite aqui observações relevantes encontradas durante a inspeção..."
        />
      </div>

      {/* Footer / Save */}
      <div className="flex items-center justify-between bg-slate-900 p-6 rounded-3xl shadow-2xl relative group">
        <div className="absolute inset-0 bg-brand-green/10 translate-y-full group-hover:translate-y-0 transition-transform duration-700 pointer-events-none" />
        
        <div className="relative z-10 flex items-center gap-4">
          <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center text-brand-gold">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div className="hidden sm:block">
            <p className="text-white font-black">Concluir Inspeção</p>
            <p className="text-white/40 text-[10px] font-bold uppercase tracking-widest">
              {linkedOS 
                ? `Vínculo: O.S. ${linkedOS.os_number || linkedOS.num_os}` 
                : initialData ? "Falta gerar OS" : "Sincronização em tempo real"}
            </p>
          </div>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => generateChecklistPDF(watch())}
            className="flex items-center gap-2 bg-white/10 text-white px-5 py-3 rounded-2xl text-xs font-black uppercase tracking-wider hover:bg-white/20 transition-all border border-white/10"
          >
            <Printer className="w-4 h-4 text-brand-gold" />
            Exportar PDF
          </button>

          <button
            type="submit"
            disabled={isSubmitting}
            className="flex items-center gap-3 bg-brand-green text-white px-8 py-3.5 rounded-2xl font-black hover:bg-emerald-700 transition-all hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed group/btn"
          >
            {isSubmitting ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Save className="w-5 h-5" />
            )}
            <span>Salvar Checklist</span>
            <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
          </button>
        </div>
      </div>
    </form>
  );
};

interface ItemRowProps {
  item: any;
  checked: boolean;
  qty: string;
  valor: string;
  photo?: string;
  onCheck: (checked: boolean) => void;
  onQtyChange: (qty: string) => void;
  onValueChange: (valor: string) => void;
  onPhotoChange: (file: File) => void;
  onPhotoRemove: () => void;
}

const ItemRow = ({ 
  item, 
  checked, 
  qty, 
  valor, 
  photo,
  onCheck, 
  onQtyChange, 
  onValueChange,
  onPhotoChange,
  onPhotoRemove
}: ItemRowProps) => {
  return (
    <div 
      className={`flex items-center gap-4 py-2.5 px-3 rounded-xl transition-all border ${
        checked 
          ? 'bg-brand-green/[0.03] border-brand-green/20' 
          : 'bg-transparent border-transparent hover:bg-slate-50 hover:border-slate-100'
      }`}
    >
      <label className="flex-1 flex items-center gap-3 cursor-pointer select-none">
        <div className="relative flex items-center">
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => onCheck(e.target.checked)}
            className="peer h-5 w-5 cursor-pointer appearance-none rounded-md border-2 border-slate-200 transition-all checked:border-brand-green checked:bg-brand-green focus:outline-none"
          />
          <svg
            className="pointer-events-none absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 text-white opacity-0 transition-opacity peer-checked:opacity-100"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
        </div>
        <span className={`text-sm font-medium transition-colors ${checked ? 'text-slate-800' : 'text-slate-500'}`}>
          {item.text}
        </span>
      </label>

      {checked && (
        <div className="flex items-center gap-3 animate-in zoom-in-95 duration-200">
          {/* Photo Capture */}
          <div className="relative group/photo flex items-center">
            {photo ? (
              <div className="relative">
                <img 
                  src={photo} 
                  alt="Preview" 
                  className="w-8 h-8 object-cover rounded-lg border-2 border-brand-gold shadow-sm" 
                />
                <button
                  type="button"
                  onClick={onPhotoRemove}
                  className="absolute -top-1 -right-1 bg-rose-500 text-white rounded-full p-0.5 shadow-lg hover:bg-rose-600 transition-colors"
                >
                  <Trash2 className="w-2 h-2" />
                </button>
              </div>
            ) : (
              <label className="p-1.5 bg-slate-50 text-slate-400 rounded-lg hover:bg-brand-gold/10 hover:text-brand-gold transition-all border border-dashed border-slate-200 cursor-pointer flex items-center justify-center">
                <Camera className="w-3.5 h-3.5" />
                <input 
                  type="file" 
                  accept="image/*" 
                  capture="environment"
                  className="hidden" 
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onPhotoChange(file);
                  }}
                />
              </label>
            )}
          </div>

          {item.hasQty && (
            <input
              type="text"
              className="w-16 h-8 bg-white border border-slate-200 rounded-lg px-2 text-xs font-bold text-slate-700 focus:ring-1 focus:ring-brand-green focus:border-brand-green outline-none text-center"
              placeholder="Qtd"
              value={qty}
              onChange={(e) => onQtyChange(e.target.value)}
            />
          )}

          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-black text-slate-400">R$</span>
            <input
              type="text"
              className="w-20 h-8 bg-white border border-slate-200 rounded-lg px-2 text-xs font-bold text-slate-700 focus:ring-1 focus:ring-brand-green focus:border-brand-green outline-none text-right"
              placeholder="Valor"
              value={valor}
              onChange={(e) => onValueChange(e.target.value)}
            />
          </div>
        </div>
      )}
    </div>
  );
};
