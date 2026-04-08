'use client';

import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { osSchema, type OSInput } from '@/schemas/osSchema';
import { PropertySearch } from './PropertySearch';
import { SignaturePad } from './SignaturePad';
import { 
  Save,
  ChevronLeft,
  Calendar, 
  FileText, 
  Building2, 
  HardHat, 
  Trash2, 
  Plus, 
  Info, 
  Import, 
  CheckCircle2, 
  Loader2, 
  DollarSign,
  Clock,
  MapPin,
  Layers,
  ShieldCheck,
  AlertTriangle,
  Mountain,
  Camera,
  ImageIcon
} from 'lucide-react';
import { generateNextOSNumber, fetchChecklistsByLocal, fetchChecklistsByIds, logOrderChange } from '@/app/actions/os.actions';
import { useCreateOrder, useUpdateOrder } from '@/hooks/useOS';
import { useAuth } from '@/hooks/useAuth';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { uploadFile } from '@/lib/supabase/storage-client';
import { toast } from 'sonner';

interface OSFormProps {
  initialData?: any;
  isEditMode?: boolean;
}

const EPI_OPTIONS = [
  { id: 'capacete', text: 'Capacete' },
  { id: 'oculos', text: 'Óculos de Proteção' },
  { id: 'luvas', text: 'Luvas de Proteção' },
  { id: 'botina', text: 'Botina de Segurança' },
  { id: 'mascara', text: 'Máscara PFF2' },
  { id: 'cinto_seguranca', text: 'Cinto de Segurança' },
  { id: 'trava_quedas', text: 'Trava Quedas' },
  { id: 'talabarte', text: 'Talabarte' },
  { id: 'uniforme', text: 'Uniforme Completo' },
];

const ALTURA_OPTIONS = [
  { id: 'escada', text: 'Uso de Escada' },
  { id: 'andaime', text: 'Uso de Andaime' },
  { id: 'telhado', text: 'Trabalho em Telhado' },
  { id: 'fachada', text: 'Trabalho em Fachada' },
  { id: 'nao_aplica', text: 'Não se aplica' },
];

export const OSForm = ({ initialData, isEditMode = false }: OSFormProps = {}) => {
  const router = useRouter();
  const searchParams = useSearchParams();

  const createMutation = useCreateOrder();
  const updateMutation = useUpdateOrder();
  const [nextNumber, setNextNumber] = useState('...');
  const [selectedLocations, setSelectedLocations] = useState<any[]>([]);
  const [availableChecklists, setAvailableChecklists] = useState<any[]>([]);
  const [selectedChecklists, setSelectedChecklists] = useState<string[]>([]);
  const [isImporting, setIsImporting] = useState(false);
  const [manualSubmitting, setManualSubmitting] = useState(false);
  const [priceMap, setPriceMap] = useState<Record<string, string>>({});
  const [tempPhotos, setTempPhotos] = useState<string[]>(initialData?.fotos_os || []);
  const [isUploading, setIsUploading] = useState(false);

  // Fotos de finalização (múltiplas + descrição)
  const [finalPhotos, setFinalPhotos] = useState<{ url: string; descricao: string }[]>(
    (initialData?.fotos_finalizacao || []).map((u: string) => ({ url: u, descricao: '' }))
  );
  const [tipoOS, setTipoOS] = useState<'imovel' | 'obra'>(initialData?.tipo_os || 'imovel');
  const { user } = useAuth();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting: isFormSubmitting }
  } = useForm<OSInput>({
    resolver: zodResolver(osSchema),
    defaultValues: {
      numero_os: initialData?.numero_os || '',
      data_abertura: initialData?.data_abertura || new Date().toISOString().split('T')[0],
      status: initialData?.status || 'pendente',
      complemento: initialData?.complemento || [],
      itens_servico: (() => {
        if (!initialData?.itens_servico) return [];
        if (Array.isArray(initialData.itens_servico)) return initialData.itens_servico;
        try { return JSON.parse(initialData.itens_servico); } catch { return []; }
      })(),
      epis_necessarios: initialData?.epis_necessarios || '',
      trabalho_altura: initialData?.trabalho_altura || '',
      tipo_escopo: initialData?.tipo_escopo || '',
      escopo: initialData?.escopo || '',
      empresa: initialData?.empresa || '',
      prazo_estimado: initialData?.prazo_estimado ? initialData.prazo_estimado.split('T')[0] : '',
      rateio_imoveis: (() => {
        if (!initialData?.rateio_imoveis) return [];
        if (typeof initialData.rateio_imoveis === 'string') {
          try { return JSON.parse(initialData.rateio_imoveis); } catch { return []; }
        }
        return Array.isArray(initialData.rateio_imoveis) ? initialData.rateio_imoveis : [];
      })(),
      obs_seguranca: initialData?.obs_seguranca || '',
      assinatura_solicitante: initialData?.assinatura_solicitante || null,
      assinatura_executante: initialData?.assinatura_executante || null,
      nome_solicitante: initialData?.nome_solicitante || '',
      nome_executante: initialData?.nome_executante || '',
      motivo_edicao: ''
    },
  });
  
  const isSubmitting = isFormSubmitting || manualSubmitting;
  const itensServico = watch('itens_servico') || [];
  const selectedEpis = watch('epis_necessarios')?.split(',').filter(Boolean) || [];
  const selectedAltura = watch('trabalho_altura')?.split(',').filter(Boolean) || [];
  const rateio = watch('rateio_imoveis') || [];
  const currentVal = watch('valor') || '';

  useEffect(() => {
    if (isEditMode && initialData && selectedLocations.length === 0) {
      // Restore locations from initialData
      let rateioObj = initialData.rateio_imoveis || [];
      if (typeof rateioObj === 'string') { try { rateioObj = JSON.parse(rateioObj); } catch { rateioObj = []; } }
      if (Array.isArray(rateioObj) && rateioObj.length > 0) {
        setSelectedLocations(rateioObj.map((r:any) => ({ id: Math.random(), complemento: r.complemento, modelo: 'OUTROS' })));
      }
    }
  }, [isEditMode, initialData]);

  useEffect(() => {
    generateNextOSNumber().then(setNextNumber);
  }, []);

  useEffect(() => {
    if (nextNumber !== '...' && !isEditMode) setValue('numero_os', nextNumber);
  }, [nextNumber, isEditMode, setValue]);

  const handleLocationSelect = async (property: any) => {
    if (selectedLocations.find(l => l.complemento === property.complemento)) return;
    const newLocs = [...selectedLocations, property];
    setSelectedLocations(newLocs);
    setValue('complemento', newLocs.map(l => l.complemento));
    const checklists = await fetchChecklistsByLocal(property.complemento);
    setAvailableChecklists(prev => [...prev, ...checklists]);
  };

  const removeLocation = (idx: number) => {
    const property = selectedLocations[idx];
    const newLocs = selectedLocations.filter((_, i) => i !== idx);
    setSelectedLocations(newLocs);
    setValue('complemento', newLocs.map(l => l.complemento));
    setAvailableChecklists(prev => prev.filter(c => c.complemento !== property.complemento));
  };

  const toggleChecklist = (id: string) => {
    setSelectedChecklists(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const importItensFromChecklists = () => {
    setIsImporting(true);
    const checklistsToImport = availableChecklists.filter(cl => selectedChecklists.includes(cl.id));
    const newItens: any[] = [...itensServico];
    checklistsToImport.forEach(cl => {
      const items = cl.itens_json || {};
      Object.entries(items).forEach(([itemId, data]: [string, any]) => {
        if (data.checked) {
          newItens.push({
            descricao: `Reparo: ${itemId}`, // simplistic
            quantidade: data.qty || 1,
            unidade: 'un',
            propertyName: cl.complemento,
            valor_unitario: ''
          });
        }
      });
    });
    setValue('itens_servico', newItens);
    setIsImporting(false);
  };

  const addItemManual = () => {
    setValue('itens_servico', [...itensServico, { descricao: '', quantidade: 1, unidade: 'un', propertyName: 'DIVERSOS', valor_unitario: '' }]);
  };

  const removeItemManual = (index: number) => {
    const current = [...itensServico];
    current.splice(index, 1);
    setValue('itens_servico', current);
  };

  const toggleEpi = (id: string) => {
    const current = [...selectedEpis];
    const idx = current.indexOf(id);
    if (idx > -1) current.splice(idx, 1); else current.push(id);
    setValue('epis_necessarios', current.join(','));
  };

  const toggleAltura = (id: string) => {
    const current = [...selectedAltura];
    const idx = current.indexOf(id);
    if (idx > -1) current.splice(idx, 1); else current.push(id);
    setValue('trabalho_altura', current.join(','));
  };

  const base64ToFile = (base64: string, filename: string) => {
    const arr = base64.split(',');
    const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/png';
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) u8arr[n] = bstr.charCodeAt(n);
    return new File([u8arr], filename, { type: mime });
  };

  const onSubmit = async (data: OSInput) => {
    setManualSubmitting(true);
    try {
      let sigSol = data.assinatura_solicitante;
      let sigExe = data.assinatura_executante;
      if (sigSol?.startsWith('data:image')) {
        const res = await uploadFile(base64ToFile(sigSol, 'sol.png'), 'checklists', 'os/sigs');
        if (res.success) sigSol = res.url!;
      }
      if (sigExe?.startsWith('data:image')) {
        const res = await uploadFile(base64ToFile(sigExe, 'exe.png'), 'checklists', 'os/sigs');
        if (res.success) sigExe = res.url!;
      }

      const finalData = { ...data, assinatura_solicitante: sigSol, assinatura_executante: sigExe, checklist_vinculado: selectedChecklists.join(',') };
      
      if (isEditMode) {
        await updateMutation.mutateAsync({ id: initialData.id, data: finalData });
        toast.success('O.S. Atualizada!');
      } else {
        await createMutation.mutateAsync(finalData);
        toast.success('O.S. Criada com sucesso!');
      }
      router.push('/os');
    } catch (err) {
      toast.error('Erro ao processar O.S.');
    } finally {
      setManualSubmitting(false);
    }
  };

  // Handler fotos de finalização
  const handleFinalPhoto = (file: File) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      setFinalPhotos(prev => [...prev, { url: reader.result as string, descricao: '' }]);
    };
    reader.readAsDataURL(file);
  };

  const removeFinalPhoto = (idx: number) => {
    setFinalPhotos(prev => prev.filter((_, i) => i !== idx));
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 animate-in fade-in duration-500 pb-20">
      {/* Section 1: Identifying */}
      <div className="card-enterprise !p-4 space-y-4 relative overflow-hidden bg-white border-slate-200 shadow-sm rounded-md">
        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
          <div className="flex items-center gap-3">
             <div className="p-2 bg-emerald-100 rounded-xl">
                <FileText className="w-4 h-4 text-emerald-600" />
             </div>
             <div className="flex flex-col">
               <h2 className="text-[15px] font-bold text-gray-900 leading-none">
                 {isEditMode ? `Edição de O.S. ${initialData.numero_os}` : 'Abertura de Ordem de Serviço'}
               </h2>
               <p className="text-[12px] font-medium text-[#8E8E93] mt-0.5">Serra Sul Engenharia SST</p>
             </div>
          </div>
          <span className="badge-green text-[11px]">{watch('status') || 'Pendente'}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="space-y-1">
            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Nº da Ordem</label>
            <input {...register('numero_os')} className="w-full bg-slate-50 border border-slate-200 rounded-sm px-3 py-2 text-[11px] font-black text-slate-800" placeholder="OS-XXXX" />
          </div>
          <div className="md:col-span-2 space-y-1">
            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Empresa Contratada</label>
            <select {...register('empresa')} className="w-full bg-slate-50 border border-slate-200 rounded-sm px-3 py-2 text-[11px] font-black text-slate-800 uppercase outline-none focus:ring-1 focus:ring-emerald-500">
               <option value="">Selecione...</option>
               <option value="JC PROJETOS E CONSTRUCOES LTDA">JC PROJETOS E CONSTRUCOES LTDA</option>
               <option value="K2 ENGENHARIA">K2 ENGENHARIA</option>
               <option value="JN MATERIAIS">JN MATERIAIS</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Prazo Limite</label>
            <input type="date" {...register('prazo_estimado')} className="w-full bg-slate-50 border border-slate-200 rounded-sm px-3 py-2 text-[11px] font-black text-slate-800" />
          </div>
        </div>

        <div className="space-y-3 pt-3 border-t border-slate-100 uppercase">
          <label className="text-[9px] font-black text-slate-400 tracking-widest block">Unidades Habitacionais Vinculadas</label>
          <div className="flex flex-col md:flex-row gap-2">
            <div className="flex-1">
              <PropertySearch onSelect={handleLocationSelect} placeholder="Localizar e vincular unidade..." />
            </div>
          </div>
          
          <div className="flex flex-wrap gap-1.5">
            {selectedLocations.map((loc, idx) => (
              <div key={idx} className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-800 px-2.5 py-1.5 rounded-xl text-[12px] font-semibold">
                <MapPin className="w-3 h-3 text-emerald-500" />
                {loc.complemento}
                <button type="button" onClick={() => removeLocation(idx)} className="text-emerald-400 hover:text-rose-500 transition-colors ml-1">
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Section 2: Scopes & Import */}
      <div className="card-enterprise !p-0 overflow-hidden rounded-md border-slate-200 shadow-sm">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
           <div className="flex items-center gap-3">
              <div className="p-2 bg-white rounded border border-slate-200">
                 <Import className="w-4 h-4 text-emerald-600" />
              </div>
              <h3 className="text-[13px] font-black text-slate-800 uppercase tracking-tighter leading-none">Escopo de Serviços</h3>
           </div>
           <div className="flex gap-2">
             <button type="button" onClick={importItensFromChecklists} disabled={selectedChecklists.length === 0} className="px-3 py-1.5 bg-brand-navy text-white rounded-sm text-[9px] font-black uppercase tracking-widest hover:bg-black disabled:opacity-20 transition-all shadow-lg flex items-center gap-2">
               <Plus className="w-3.5 h-3.5 text-emerald-500" /> Importar de Checklist
             </button>
             <button type="button" onClick={addItemManual} className="px-3 py-1.5 bg-white border border-slate-200 text-slate-600 rounded-sm text-[9px] font-black uppercase tracking-widest hover:bg-slate-100 transition-all shadow-sm">
               Item Manual
             </button>
           </div>
        </div>

        <div className="p-4 bg-white space-y-4">
           {/* Available Checklists */}
           {availableChecklists.length > 0 && (
             <div className="space-y-2 mb-4 animate-in slide-in-from-top-1">
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Checklists Técnicos Disponíveis</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                   {availableChecklists.map(cl => (
                      <div key={cl.id} onClick={() => toggleChecklist(cl.id)} className={`flex items-center gap-3 p-2 rounded-sm border cursor-pointer transition-all ${selectedChecklists.includes(cl.id) ? 'bg-emerald-50 border-emerald-400 ring-1 ring-emerald-400/20 shadow-sm' : 'bg-slate-50 border-slate-100 border-dashed hover:border-emerald-200'}`}>
                         <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black ${selectedChecklists.includes(cl.id) ? 'bg-emerald-500 text-white' : 'bg-white text-slate-300'}`}>
                            <CheckCircle2 className="w-4 h-4" />
                         </div>
                         <div className="min-w-0">
                            <p className="text-[10px] font-black text-slate-800 uppercase tracking-tight truncate">{cl.num_checklist}</p>
                            <p className="text-[8px] font-bold text-slate-400 leading-none">{cl.complemento}</p>
                         </div>
                      </div>
                   ))}
                </div>
             </div>
           )}

           {/* Itens Grid */}
           <div className="overflow-x-auto border border-slate-100 rounded shadow-inner">
              <table className="w-full text-left border-collapse">
                 <thead className="bg-slate-50 border-b border-slate-100 uppercase text-[9px] font-black text-slate-400 tracking-widest">
                    <tr>
                       <th className="px-3 py-2">Item / Unidade</th>
                       <th className="px-3 py-2 w-20 text-center">Qtd</th>
                       <th className="px-3 py-2 w-32 text-right">Unitário R$</th>
                       <th className="px-1 py-2 w-10"></th>
                    </tr>
                 </thead>
                 <tbody className="divide-y divide-slate-50">
                    {itensServico.map((item: any, idx: number) => (
                      <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                         <td className="px-3 py-2">
                            <div className="flex flex-col gap-1">
                               <input value={item.descricao} onChange={(e) => {
                                  const current = [...itensServico];
                                  current[idx].descricao = e.target.value;
                                  setValue('itens_servico', current);
                               }} className="w-full bg-transparent border-none p-0 text-[11px] font-black text-slate-800 outline-none placeholder:text-slate-300" placeholder="Descrição do serviço técnico..." />
                               <span className="text-[8px] font-bold text-emerald-600 uppercase tracking-widest">{item.propertyName}</span>
                            </div>
                         </td>
                         <td className="px-3 py-2">
                            <input value={item.quantidade} onChange={(e) => {
                               const current = [...itensServico];
                               current[idx].quantidade = e.target.value;
                               setValue('itens_servico', current);
                            }} className="w-full bg-slate-50 border border-slate-100 rounded-sm py-1 text-[10px] font-black text-center text-slate-800 outline-none focus:border-emerald-500" />
                         </td>
                         <td className="px-3 py-2">
                            <input value={item.valor_unitario} onChange={(e) => {
                               const current = [...itensServico];
                               current[idx].valor_unitario = e.target.value;
                               setValue('itens_servico', current);
                            }} className="w-full bg-slate-50 border border-slate-100 rounded-sm py-1 text-[10px] font-black text-right text-slate-800 outline-none focus:border-emerald-500 tabular-nums" placeholder="0,00" />
                         </td>
                         <td className="px-1 py-2">
                            <button onClick={() => removeItemManual(idx)} className="p-1.5 text-slate-200 hover:text-rose-500 transition-colors"><Trash2 className="w-4 h-4" /></button>
                         </td>
                      </tr>
                    ))}
                    {itensServico.length === 0 && (
                      <tr>
                        <td colSpan={4} className="py-12 text-center">
                           <Info className="w-8 h-8 text-slate-100 mx-auto mb-2" />
                           <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Nenhum item gerado para este escopo comercial.</p>
                        </td>
                      </tr>
                    )}
                 </tbody>
              </table>
           </div>
        </div>
      </div>

      {/* Section 3: Safety (High Density Grid) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
         <div className="card-enterprise !p-4 space-y-4 rounded-md border-slate-200 shadow-sm">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-2 uppercase text-slate-800">
               <HardHat className="w-4 h-4 text-emerald-600" />
               <h3 className="text-[12px] font-black tracking-tighter">EPI / Segurança Obrigatória</h3>
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2">
               {EPI_OPTIONS.map(epi => (
                 <label key={epi.id} className={`flex items-center gap-2 p-1.5 rounded-xl border cursor-pointer transition-all ${selectedEpis.includes(epi.id) ? 'bg-emerald-50 border-emerald-300 text-emerald-800' : 'bg-white border-gray-200 hover:border-emerald-300'}`}>
                    <input type="checkbox" checked={selectedEpis.includes(epi.id)} onChange={() => toggleEpi(epi.id)} className="hidden" />
                    <span className={`w-3.5 h-3.5 rounded-md border flex items-center justify-center transition-all ${selectedEpis.includes(epi.id) ? 'bg-emerald-500 border-emerald-500' : 'bg-white border-gray-300'}`}>
                       {selectedEpis.includes(epi.id) && <CheckCircle2 className="w-2.5 h-2.5 text-white" />}
                    </span>
                    <span className="text-[12px] font-semibold">{epi.text}</span>
                 </label>
               ))}
            </div>
         </div>

         <div className="card-enterprise !p-4 space-y-4 rounded-md border-slate-200 shadow-sm">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-2 uppercase text-slate-800">
               <Mountain className="w-4 h-4 text-emerald-600" />
               <h3 className="text-[12px] font-black tracking-tighter">Logística de Acesso (Altura)</h3>
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2">
               {ALTURA_OPTIONS.map(alt => (
                 <label key={alt.id} className={`flex items-center gap-2 p-1.5 rounded-xl border cursor-pointer transition-all ${selectedAltura.includes(alt.id) ? 'bg-blue-50 border-blue-300 text-blue-800' : 'bg-white border-gray-200 hover:border-blue-300'}`}>
                    <input type="checkbox" checked={selectedAltura.includes(alt.id)} onChange={() => toggleAltura(alt.id)} className="hidden" />
                    <span className={`w-3.5 h-3.5 rounded-md border flex items-center justify-center transition-all ${selectedAltura.includes(alt.id) ? 'bg-[#007AFF] border-blue-500' : 'bg-white border-gray-300'}`}>
                       {selectedAltura.includes(alt.id) && <CheckCircle2 className="w-2.5 h-2.5 text-white" />}
                    </span>
                    <span className="text-[12px] font-semibold">{alt.text}</span>
                 </label>
               ))}
            </div>
         </div>
      </div>

      {/* Section 5: Observations */}
      <div className="card-enterprise !p-4 space-y-3 rounded-md border-slate-200 shadow-sm">
         <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Notas Adicionais e Condicionantes</label>
         <textarea {...register('obs_seguranca')} rows={2} className="w-full bg-slate-50 border border-slate-100 rounded-sm px-3 py-2 text-[11px] font-medium text-slate-700 outline-none resize-none" placeholder="Complementar informações de segurança ou restrições de local..." />
      </div>

      {/* Section 4: Finalização — Fotos + Tipo + Nome Obra */}
      <div className="card-enterprise !p-4 space-y-4 rounded-md border-slate-200 shadow-sm">
        <div className="flex items-center gap-3 border-b border-gray-100 pb-3">
          <div className="p-2 bg-emerald-100 rounded-xl">
            <Camera className="w-4 h-4 text-emerald-600" />
          </div>
          <div>
            <h3 className="text-[14px] font-bold text-gray-900">Finalização e Evidências</h3>
            <p className="text-[12px] text-[#8E8E93]">Fotos do serviço, local e vínculo com obra</p>
          </div>
        </div>

        {/* Tipo de OS — só admin vê */}
        {user?.role === 'ADMIN' && (
          <div className="space-y-2">
            <label className="label">Tipo de Ordem de Serviço</label>
            <div className="flex gap-2">
              {[{ v: 'imovel', l: 'Imóvel Residencial' }, { v: 'obra', l: 'Obra / Infraestrutura' }].map(opt => (
                <button
                  key={opt.v}
                  type="button"
                  onClick={() => setTipoOS(opt.v as 'imovel' | 'obra')}
                  className={`flex-1 py-2 px-3 rounded-xl border text-[13px] font-semibold transition-all ${
                    tipoOS === opt.v
                      ? 'bg-[#10B981] border-emerald-500 text-white shadow-sm'
                      : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  {opt.l}
                </button>
              ))}
            </div>
            {tipoOS === 'obra' && (
              <div className="pt-1">
                <label className="label">Nome da Obra (vinculação)</label>
                <input
                  {...register('escopo')}
                  className="input"
                  placeholder="Ex: Reforma Quadra Esportiva — Bloco C"
                />
              </div>
            )}
          </div>
        )}

        {/* Fotos de finalização */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="label mb-0">Fotos do Serviço / Local</label>
            <span className="text-[11px] text-[#8E8E93]">{finalPhotos.length} foto(s)</span>
          </div>

          <div className="flex flex-wrap gap-3">
            {finalPhotos.map((fp, idx) => (
              <div key={idx} className="space-y-1">
                <div className="relative w-24 h-24 rounded-xl overflow-hidden border border-gray-200 group">
                  <img src={fp.url} alt={`Foto ${idx + 1}`} className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removeFinalPhoto(idx)}
                    className="absolute top-1 right-1 bg-red-500 text-white rounded-lg p-1 opacity-0 group-hover:opacity-100 transition-all"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
                <input
                  type="text"
                  value={fp.descricao}
                  onChange={e => setFinalPhotos(prev => prev.map((p, i) => i === idx ? { ...p, descricao: e.target.value } : p))}
                  className="w-24 text-[10px] border border-gray-200 rounded-lg px-2 py-1 outline-none focus:border-[#10B981]"
                  placeholder="Local..."
                />
              </div>
            ))}

            {/* Câmera */}
            <label className="w-24 h-24 bg-[#F2F2F7] border border-gray-200 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:border-[#10B981] hover:bg-emerald-50 transition-all group">
              <Camera className="w-5 h-5 text-gray-400 group-hover:text-[#10B981] mb-1" />
              <span className="text-[9px] font-bold text-gray-400 group-hover:text-[#10B981]">CÂMERA</span>
              <input type="file" accept="image/*" capture="environment" className="hidden"
                onChange={e => e.target.files?.[0] && handleFinalPhoto(e.target.files[0])} />
            </label>

            {/* Galeria */}
            <label className="w-24 h-24 bg-[#F2F2F7] border border-gray-200 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:border-[#007AFF] hover:bg-blue-50 transition-all group">
              <ImageIcon className="w-5 h-5 text-gray-400 group-hover:text-[#007AFF] mb-1" />
              <span className="text-[9px] font-bold text-gray-400 group-hover:text-[#007AFF]">GALERIA</span>
              <input type="file" accept="image/*" multiple className="hidden"
                onChange={e => Array.from(e.target.files || []).forEach(f => handleFinalPhoto(f))} />
            </label>
          </div>
        </div>
      </div>
      <div className="bg-white border border-gray-200 p-5 rounded-2xl flex items-center justify-between gap-4 shadow-sm">
         <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-100 rounded-xl">
               <ShieldCheck className="w-5 h-5 text-blue-600" />
            </div>
            <div>
               <p className="text-[14px] font-bold text-gray-900 leading-none">Salvar Ordem de Serviço</p>
               <p className="text-[12px] font-medium text-[#8E8E93] mt-0.5">Manifesto estruturado Serra Sul</p>
            </div>
         </div>
         <button type="submit" disabled={isSubmitting} className="btn-primary text-[13px] px-6">
            {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Salvar O.S.
         </button>
      </div>
    </form>
  );
};
