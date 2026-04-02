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
  User, 
  FileText, 
  Building2, 
  HardHat, 
  Mountain, 
  Trash2, 
  PenTool, 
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
  AlertTriangle
} from 'lucide-react';
import { CHECKLIST_DATA } from '@/lib/checklist-data';
import { generateNextOSNumber, createOrder, fetchChecklistsByLocal, fetchChecklistsByIds, logOrderChange } from '@/app/actions/os.actions';
import { useCreateOrder, useUpdateOrder } from '@/hooks/useOS';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';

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
  const checklistIdParam = searchParams.get('checklistId');
  const complementoParam = searchParams.get('complemento');

  const createMutation = useCreateOrder();
  const updateMutation = useUpdateOrder();
  const [nextNumber, setNextNumber] = useState('...');
  const [selectedLocations, setSelectedLocations] = useState<any[]>([]);
  const [availableChecklists, setAvailableChecklists] = useState<any[]>([]);
  const [selectedChecklists, setSelectedChecklists] = useState<string[]>([]);
  const [isImporting, setIsImporting] = useState(false);
  const [priceMap, setPriceMap] = useState<Record<string, string>>({});

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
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

  // Hidratar os locations pré-existentes caso seja edição
  useEffect(() => {
    if (isEditMode && initialData && selectedLocations.length === 0) {
      
      // Decodificador de O.S com múltiplos: O CSV antigo salvou "Múltiplos Locais (4 unidades)". 
      // Precisamos pegar as verdadeiras casas dentro da tabela matricial de rateios!
      let rateioObj = initialData.rateio_imoveis || [];
      if (typeof rateioObj === 'string') {
         try { rateioObj = JSON.parse(rateioObj); } catch { rateioObj = []; }
      }

      if (Array.isArray(rateioObj) && rateioObj.length > 0) {
        const buildLocs = rateioObj.map((rateioItem: any, idx: number) => ({
          id: `initial-rateio-${idx}`,
          complemento: rateioItem.complemento,
          modelo: rateioItem.tipo_escopo || initialData.modelo || 'OUTROS'
        }));
        setSelectedLocations(buildLocs);
        setValue('complemento', buildLocs.map(l => l.complemento));
      } 
      // Se não tiver rateio detalhado, recua para tentar fatiar o campo 'complemento'
      else if (initialData.complemento) {
        let parsedLocs: string[] = [];
        if (Array.isArray(initialData.complemento)) {
          parsedLocs = initialData.complemento;
        } else {
          try {
            parsedLocs = JSON.parse(initialData.complemento);
            if (!Array.isArray(parsedLocs)) parsedLocs = [initialData.complemento];
          } catch {
            parsedLocs = initialData.complemento.includes(',') 
              ? initialData.complemento.split(',').map((s: string) => s.trim()) 
              : [initialData.complemento];
          }
        }
        
        const buildLocs = parsedLocs.map((comp: string, idx: number) => ({
          id: `initial-${idx}`,
          complemento: comp,
          modelo: initialData.modelo || 'OUTROS'
        }));
        setSelectedLocations(buildLocs);
      }
    }
  }, [isEditMode, initialData, setValue]);

  const itensServico = watch('itens_servico');
  const selectedEpis = watch('epis_necessarios')?.split(',').filter(Boolean) || [];
  const selectedAltura = watch('trabalho_altura')?.split(',').filter(Boolean) || [];
  const rateio = watch('rateio_imoveis') || [];
  const currentVal = watch('valor') || '';

  // 1. Memória de Preços: Observar mudanças nos itens e salvar valores por descrição
  useEffect(() => {
    const newPrices = { ...priceMap };
    let changed = false;
    itensServico.forEach((item: any) => {
      if (item.descricao && item.valor_unitario && newPrices[item.descricao] !== item.valor_unitario) {
        newPrices[item.descricao] = item.valor_unitario;
        changed = true;
      }
    });
    if (changed) setPriceMap(newPrices);
  }, [itensServico]);

  // 2. Sincronizar Rateio Individual baseado na soma dos Itens por Imóvel
  useEffect(() => {
    const propertyTotals: Record<string, number> = {};
    
    // Todos os locais selecionados entram no escopo inicialmente com 0, 
    // para garantirmos que apareçam no card de rateio.
    selectedLocations.forEach(loc => {
      propertyTotals[loc.complemento] = 0;
    });

    itensServico.forEach((item: any) => {
      const propName = item.propertyName || 'Outros / Itens Manuais';
      const qty = parseFloat(item.quantidade?.toString().replace(/\./g, '').replace(',', '.') || '0') || 0;
      
      let valStr = item.valor_unitario?.toString() || '0';
      valStr = valStr.replace(/R\$\s?/g, '').replace(/\./g, '').replace(',', '.');
      const unitPrice = parseFloat(valStr) || 0;
      
      const itemTotal = qty * unitPrice;
      propertyTotals[propName] = (propertyTotals[propName] || 0) + itemTotal;
    });

    const newRateio = Object.keys(propertyTotals).map(propName => {
      const existing = rateio.find((r: any) => r.complemento === propName);
      const itemsLinked = itensServico.filter((i: any) => (i.propertyName || 'Outros / Itens Manuais') === propName);
      
      let outputVal = existing?.valor || '';
      if (itemsLinked.length > 0) {
        // Motor Assume Controle e Sobrecreve a mão humana
        const total = propertyTotals[propName] || 0;
        outputVal = total > 0 ? total.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '';
      }

      return { 
        complemento: propName, 
        tipo_escopo: existing?.tipo_escopo || '',
        valor: outputVal 
      };
    });

    if (JSON.stringify(rateio) !== JSON.stringify(newRateio)) {
      setValue('rateio_imoveis', newRateio);
    }
  }, [itensServico, selectedLocations, setValue]);

  // 3. Valor Total Global (Soma do Rateio)
  useEffect(() => {
    const total = rateio.reduce((acc: number, curr: any) => {
      if (!curr.valor) return acc;
      const valStr = curr.valor.toString().replace(/\./g, '').replace(',', '.').replace(/[^\d.-]/g, '');
      const num = parseFloat(valStr);
      return acc + (isNaN(num) ? 0 : num);
    }, 0);
    
    const formatted = total > 0 ? total.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '';
    if (formatted !== currentVal) {
      setValue('valor', formatted);
    }
  }, [rateio, currentVal, setValue]);

  useEffect(() => {
    generateNextOSNumber().then(setNextNumber);
  }, []);

  useEffect(() => {
    if (nextNumber !== '...') {
      setValue('numero_os', nextNumber);
    }
  }, [nextNumber, setValue]);

  // Handle URL Params for quick creation
  useEffect(() => {
    const checklistIds = searchParams.get('checklistIds')?.split(',').filter(Boolean) || [];
    const singleChecklistId = searchParams.get('checklistId');
    const idsToFetch = singleChecklistId ? [singleChecklistId, ...checklistIds] : checklistIds;
    const complemento = searchParams.get('complemento');

    if (complemento) {
      handleLocationSelect({ complemento, id: 'temp-' + Date.now(), modelo: 'OUTROS' });
    }

    if (idsToFetch.length > 0) {
      const loadInitialChecklists = async () => {
        setIsImporting(true);
        const checklists = await fetchChecklistsByIds(idsToFetch);
        
        if (checklists.length > 0) {
          // 1. Add unique locations
          const newLocs: any[] = [];
          checklists.forEach(cl => {
            if (!selectedLocations.find(l => l.complemento === cl.complemento)) {
              newLocs.push({ complemento: cl.complemento, id: cl.id, modelo: cl.modelo || 'OUTROS' });
            }
          });
          
          if (newLocs.length > 0) {
            const updatedLocs = [...selectedLocations, ...newLocs];
            setSelectedLocations(updatedLocs);
            setValue('complemento', updatedLocs.map(l => l.complemento));
            if (updatedLocs.length === 1) setValue('modelo', updatedLocs[0].modelo || 'OUTROS');
          }

          // 2. Set available and selected checklists
          setAvailableChecklists(prev => {
            const existingIds = new Set(prev.map(p => p.id));
            const filteredNew = checklists.filter(cl => !existingIds.has(cl.id));
            return [...prev, ...filteredNew];
          });
          setSelectedChecklists(idsToFetch);
          
          // Note: importItensFromChecklists will be called manually or via a button
          // Actually, let's auto-import if requested
          // We need to wait for state updates, so we use a flag or call it directly with data
        }
        setIsImporting(false);
      };
      loadInitialChecklists();
    }
  }, [searchParams]);

  const handleLocationSelect = async (property: any) => {
    if (selectedLocations.find(l => l.id === property.id)) return;
    
    const newLocs = [...selectedLocations, property];
    setSelectedLocations(newLocs);
    setValue('complemento', newLocs.map(l => l.complemento));
    if (newLocs.length === 1) setValue('modelo', property.modelo || 'OUTROS');

    // Fetch checklists for this new location
    const checklists = await fetchChecklistsByLocal(property.complemento);
    setAvailableChecklists(prev => [...prev, ...checklists]);
  };

  const removeLocation = (id: string | number) => {
    const property = selectedLocations.find(l => l.id === id);
    const newLocs = selectedLocations.filter(l => l.id !== id);
    setSelectedLocations(newLocs);
    setValue('complemento', newLocs.map(l => l.complemento));
    
    // Remove checklists of this location
    if (property) {
      setAvailableChecklists(prev => prev.filter(c => c.complemento !== property.complemento));
      setSelectedChecklists(prev => prev.filter(cid => {
        const cl = availableChecklists.find(ac => ac.id === cid);
        return cl?.complemento !== property.complemento;
      }));
    }
  };

  const toggleChecklist = (id: string) => {
    setSelectedChecklists(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const getItemText = (id: number) => {
    for (const section of Object.values(CHECKLIST_DATA)) {
      if (section.items) {
        const item = section.items.find(i => i.id === id);
        if (item) return item.text;
      }
      if (section.subsections) {
        for (const subsection of Object.values(section.subsections)) {
          const item = subsection.items.find(i => i.id === id);
          if (item) return item.text;
        }
      }
    }
    return `Item #${id}`;
  };

  const importItensFromChecklists = () => {
    setIsImporting(true);
    const checklistsToImport = availableChecklists.filter(cl => selectedChecklists.includes(cl.id));
    
    const newItens: any[] = [...itensServico];
    let scopeText = watch('escopo') || '';

    checklistsToImport.forEach(cl => {
      const items = cl.itens_json || {};
      Object.entries(items).forEach(([itemId, data]: [string, any]) => {
        if (data.checked) {
          const itemDesc = getItemText(parseInt(itemId));
          newItens.push({
            descricao: itemDesc,
            quantidade: data.qty || 1,
            unidade: 'un',
            concluido: false,
            propertyId: cl.id.toString(),
            checklistNum: cl.num_checklist,
            propertyName: cl.complemento,
            valor_unitario: priceMap[itemDesc] || ''
          });
        }
      });
      if (cl.observacoes) scopeText += `\nObs Checklist ${cl.num_checklist}: ${cl.observacoes}`;
    });

    setValue('itens_servico', newItens);
    setValue('escopo', scopeText);
    setIsImporting(false);
  };

  const addItemManual = () => {
    const current = [...itensServico];
    current.push({ 
      descricao: '', 
      quantidade: 1, 
      unidade: 'un', 
      concluido: false, 
      propertyName: 'Manual / Diversos' 
    });
    setValue('itens_servico', current);
  };

  const removeItemManual = (index: number) => {
    const current = [...itensServico];
    current.splice(index, 1);
    setValue('itens_servico', current);
  };

  const toggleEpi = (id: string) => {
    const current = [...selectedEpis];
    const index = current.indexOf(id);
    if (index > -1) current.splice(index, 1);
    else current.push(id);
    setValue('epis_necessarios', current.join(','));
  };

  const toggleAltura = (id: string) => {
    const current = [...selectedAltura];
    const index = current.indexOf(id);
    if (index > -1) current.splice(index, 1);
    else current.push(id);
    setValue('trabalho_altura', current.join(','));
  };

  const onSubmit = async (data: OSInput) => {
    try {
      if (isEditMode && !data.motivo_edicao) {
        alert('⚠️ ATENÇÃO: É obrigatório informar o motivo da edição da O.S. (Aditivo, etc).');
        return;
      }

      // Add linked checklist IDs to the submission data
      const finalData = {
        ...data,
        checklist_vinculado: selectedChecklists.join(', ')
      };
      
      const { motivo_edicao, ...dataToSave } = finalData;

      if (isEditMode) {
        const result = await updateMutation.mutateAsync({ id: initialData.id, data: dataToSave });
        if (result.success) {
          await logOrderChange({
            os_id: initialData.id,
            usuario_nome: 'Gestor (Sistema)', 
            campo_alterado: 'Rateios/Itens/Valores (Edição Profunda)',
            valor_antigo: 'Edição',
            valor_novo: 'O.S Recalculada',
            motivo: data.motivo_edicao || 'Revisão Financeira da Ordem de Serviço'
          });
          router.push(`/os/${initialData.id}`);
        } else {
          alert('Erro ao atualizar O.S.: ' + result.error);
        }
      } else {
        const result = await createMutation.mutateAsync(dataToSave as any);
        if (result.success) {
          router.push('/os');
        } else {
          alert('Erro ao salvar O.S.: ' + result.error);
        }
      }
    } catch (error) {
      console.error(error);
      alert('Erro catastrófico.');
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-8 animate-in fade-in duration-700 pb-20">
      {/* Header Info */}
      <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-5 text-brand-green">
          <FileText className="w-32 h-32" />
        </div>
        
        <div className="flex items-center gap-4 relative z-10">
          <Link href={isEditMode ? `/os/${initialData?.id}` : "/os"} className="p-2 hover:bg-slate-100 rounded-xl transition-colors">
            <ChevronLeft className="w-6 h-6 text-slate-400" />
          </Link>
          <h2 className="text-2xl font-black text-slate-800">
            {isEditMode ? `Edição de Escopo: OS ${watch('numero_os') || initialData?.numero_os || 'Desconhecida'}` : 'Criação de Ordem de Serviço'}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 relative z-10">
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <Plus className="w-3 h-3" />
              Número da O.S.
            </label>
            <input
              {...register('numero_os')}
              className="w-full bg-slate-50 border-none rounded-xl py-3.5 px-4 text-sm font-bold focus:ring-2 focus:ring-brand-green/20 outline-none"
              placeholder="OS2026001"
            />
            {errors.numero_os && <p className="text-rose-500 text-[10px] font-bold">{errors.numero_os.message}</p>}
          </div>

          <div className="space-y-2 md:col-span-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <Building2 className="w-3 h-3" />
              Empresa Executora
            </label>
            <select
              {...register('empresa')}
              className="w-full bg-slate-50 border-none rounded-xl py-3.5 px-4 text-sm font-bold focus:ring-2 focus:ring-brand-green/20 outline-none appearance-none"
            >
              <option value="">Selecione a empresa responsável...</option>
              <option value="JC PROJETOS E CONSTRUCOES LTDA">JC PROJETOS E CONSTRUCOES LTDA</option>
              <option value="K2 ENGENHARIA E CONSTRUCAO INDUSTRIAL LTDA">K2 ENGENHARIA E CONSTRUCAO INDUSTRIAL LTDA</option>
              <option value="JN MATERIAIS E SERVICOS LTDA">JN MATERIAIS E SERVICOS LTDA</option>
            </select>
            {errors.empresa && <p className="text-rose-500 text-[10px] font-bold">{errors.empresa.message}</p>}
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <Clock className="w-3 h-3" />
              Status da OS
            </label>
            <div className="w-fit bg-amber-50 text-amber-600 border border-amber-100 rounded-xl py-2 px-4 text-xs font-black flex items-center gap-2">
              <FileText className="w-3 h-3" />
              Pendente
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <Calendar className="w-3 h-3" />
              Data de Abertura
            </label>
            <input
              type="date"
              {...register('data_abertura')}
              className="w-full bg-slate-50 border-none rounded-xl py-3.5 px-4 text-sm font-bold focus:ring-2 focus:ring-brand-green/20 outline-none"
            />
          </div>
        </div>

        {/* Location Multi-Select */}
        <div className="space-y-4 pt-4 border-t border-slate-100">
          <div className="flex flex-col md:flex-row md:items-end gap-6">
            <div className="flex-1 space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <MapPin className="w-3 h-3" />
                Vincular Localizações (Casas)
              </label>
              <PropertySearch onSelect={handleLocationSelect} placeholder="Pesquisar casa para adicionar à O.S." />
            </div>
            
            <div className="space-y-2 w-full md:w-48">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <Layers className="w-3 h-3" />
                Tipo de Escopo
              </label>
              <select 
                {...register('tipo_escopo')}
                className="w-full bg-slate-50 border-none rounded-xl py-3.5 px-4 text-sm font-bold focus:ring-2 focus:ring-brand-green/20 outline-none appearance-none"
              >
                <option value="">Selecione...</option>
                <option value="Reforma Completa">Reforma Completa</option>
                <option value="Escopo Reduzido">Escopo Reduzido</option>
                <option value="Manutenção">Manutenção</option>
                <option value="Outros">Outros</option>
              </select>
            </div>
            <div className="space-y-2 w-full md:w-48">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <Clock className="w-3 h-3" />
                Prazo Estimado
              </label>
              <input 
                type="date" 
                {...register('prazo_estimado')}
                className="w-full bg-slate-50 border-none rounded-xl py-3.5 px-4 text-sm font-bold focus:ring-2 focus:ring-brand-green/20 outline-none"
              />
            </div>
            <div className="space-y-2 w-full md:w-48">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <DollarSign className="w-3 h-3" />
                Valor da OS
              </label>
              <input 
                type="text" 
                {...register('valor')}
                readOnly
                className="w-full bg-slate-100/50 text-slate-500 cursor-not-allowed border-none rounded-xl py-3.5 px-4 text-sm font-bold outline-none font-mono"
                placeholder="0,00"
              />
            </div>
          </div>

          {rateio.length > 0 && (
            <div className="mt-8 space-y-4 animate-in fade-in slide-in-from-bottom-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h4 className="text-sm font-black text-slate-800 flex items-center gap-2 uppercase tracking-tight">
                  <DollarSign className="w-5 h-5 text-emerald-500 bg-emerald-50 rounded-md p-0.5" />
                  Painel de Rateio e Custos
                </h4>
                <div className="bg-emerald-50 px-3 py-1 rounded-full text-[10px] font-black tracking-widest text-emerald-600 uppercase">
                  Cálculo Total: R$ {currentVal || '0,00'}
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {rateio.map((r: any, index: number) => {
                  const valStr = r.valor?.toString().replace(/\./g, '').replace(',', '.').replace(/[^\d.-]/g, '');
                  const numValue = parseFloat(valStr) || 0;
                  const hasValue = numValue > 0;

                  return (
                    <div 
                      key={r.complemento} 
                      className={`relative flex flex-col justify-between p-5 rounded-3xl border transition-all duration-300 hover:shadow-lg hover:-translate-y-1 ${
                        hasValue 
                          ? 'bg-gradient-to-br from-white to-emerald-50/30 border-emerald-100' 
                          : 'bg-slate-50 border-slate-100 grayscale hover:grayscale-0'
                      }`}
                    >
                      <div className="space-y-4">
                        <div className="flex items-start justify-between gap-3">
                          <p className="font-black text-slate-800 text-sm leading-tight">{r.complemento}</p>
                          {hasValue && (
                            <div className="flex-shrink-0 w-6 h-6 bg-emerald-100 rounded-full flex items-center justify-center">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            </div>
                          )}
                        </div>
                        
                        <div>
                          <select 
                            {...register(`rateio_imoveis.${index}.tipo_escopo`)}
                            className="w-full bg-white border border-slate-200 rounded-xl py-2 px-3 text-[11px] font-bold focus:ring-2 focus:ring-emerald-500/20 outline-none appearance-none cursor-pointer hover:border-emerald-300 transition-colors"
                          >
                            <option value="">Definir Escopo Específico...</option>
                            <option value="Reforma Completa">Reforma Completa</option>
                            <option value="Escopo Reduzido">Escopo Reduzido</option>
                            <option value="Manutenção">Manutenção</option>
                            <option value="Outros">Outros</option>
                          </select>
                        </div>
                      </div>

                      <div className="pt-4 mt-4 border-t border-slate-100 flex flex-col gap-1">
                        <div className="flex items-center justify-between">
                          <div className="flex flex-col">
                            <span className="text-[10px] uppercase font-black tracking-widest text-slate-400">Total Alocado</span>
                            <span className={`text-[8px] uppercase font-bold tracking-widest ${itensServico.some((i: any) => (i.propertyName || 'Outros / Itens Manuais') === r.complemento) ? 'text-emerald-600' : 'text-slate-400 italic'}`}>
                              {itensServico.some((i: any) => (i.propertyName || 'Outros / Itens Manuais') === r.complemento) ? '(Auto-Calculado)' : '(Estimado/Manual)'}
                            </span>
                          </div>
                          <div className="relative group/input flex items-center">
                            <span className={`text-[10px] font-black mr-1 ${hasValue ? 'text-emerald-500' : 'text-slate-400'}`}>R$</span>
                            <input 
                              type="text" 
                              {...register(`rateio_imoveis.${index}.valor`)}
                              readOnly={itensServico.some((i: any) => (i.propertyName || 'Outros / Itens Manuais') === r.complemento)}
                              className={`w-28 text-right bg-transparent border-none p-0 text-xl font-black outline-none transition-colors ${
                                itensServico.some((i: any) => (i.propertyName || 'Outros / Itens Manuais') === r.complemento) 
                                  ? 'text-emerald-700 cursor-not-allowed' 
                                  : 'text-slate-800 focus:text-emerald-600 cursor-text'
                              }`}
                              placeholder="0,00"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          {errors.complemento && <p className="text-rose-500 text-[10px] font-bold">{errors.complemento.message}</p>}
        </div>
      </div>

      {/* Checklist Link Section */}
      {availableChecklists.length > 0 && (
        <div className="bg-emerald-900 p-8 rounded-3xl shadow-xl text-white space-y-6 animate-in zoom-in-95 duration-500">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <h3 className="text-xl font-black tracking-tight flex items-center gap-3">
                <Import className="w-6 h-6 text-brand-gold" />
                Vincular Checklists de Inspeção
              </h3>
              <p className="text-emerald-300 text-xs font-medium">Selecione os checklists para importar itens automaticamente para esta O.S.</p>
            </div>
            <button
              type="button"
              onClick={importItensFromChecklists}
              disabled={selectedChecklists.length === 0 || isImporting}
              className="bg-brand-gold text-brand-dark px-6 py-3 rounded-2xl font-black text-sm flex items-center gap-2 hover:bg-yellow-500 transition-all disabled:opacity-30 disabled:grayscale"
            >
              {isImporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              Importar Itens
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {availableChecklists.map(cl => (
              <div 
                key={cl.id}
                onClick={() => toggleChecklist(cl.id)}
                className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                  selectedChecklists.includes(cl.id)
                    ? 'bg-white/10 border-brand-gold shadow-lg shadow-black/20 translate-y-[-4px]'
                    : 'bg-black/20 border-white/10 hover:border-white/30'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-black uppercase tracking-widest text-brand-gold">
                    {cl.num_checklist}
                  </span>
                  {selectedChecklists.includes(cl.id) && <CheckCircle2 className="w-4 h-4 text-brand-gold" />}
                </div>
                <p className="text-sm font-bold text-white truncate">{cl.complemento}</p>
                <div className="mt-3 flex items-center gap-2 text-[10px] font-black text-white/50 uppercase">
                  <Calendar className="w-3 h-3" />
                  {cl.created_at && !isNaN(new Date(cl.created_at).getTime()) 
                    ? new Date(cl.created_at).toLocaleDateString() 
                    : 'Data não informada'}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Itens de Serviço */}
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden h-fit">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <h3 className="text-lg font-black text-slate-800 flex items-center gap-3">
              <PenTool className="w-5 h-5 text-brand-green" />
              Itens de Serviço e Cronograma
            </h3>
            <button
              type="button"
              onClick={addItemManual}
              className="flex items-center gap-2 px-4 py-2 bg-brand-green/10 text-brand-green rounded-xl font-black text-xs hover:bg-brand-green hover:text-white transition-all"
            >
              <Plus className="w-4 h-4" />
              Adicionar Manual
            </button>
          </div>

          <div className="p-6 space-y-8">
            {itensServico.length === 0 ? (
              <div className="py-12 text-center space-y-3 opacity-30 italic">
                <Info className="w-10 h-10 mx-auto" />
                <p className="text-sm font-bold">Nenhum item adicionado. Importe de um checklist ou adicione manualmente.</p>
              </div>
            ) : (
              Object.entries(
                itensServico.reduce((acc: any, item, idx) => {
                  const key = item.propertyName || 'Outros / Itens Manuais';
                  if (!acc[key]) acc[key] = [];
                  acc[key].push({ ...item, idx });
                  return acc;
                }, {})
              ).map(([propertyName, items]: [string, any]) => (
                <div key={propertyName} className="space-y-4">
                  <div className="flex items-center gap-3 pb-2 border-b border-slate-100">
                    <div className="p-2 bg-brand-green/10 rounded-lg text-brand-green">
                      <Building2 className="w-4 h-4" />
                    </div>
                    <span className="text-sm font-black text-slate-800 uppercase tracking-tight">{propertyName}</span>
                  </div>
                  
                  <div className="space-y-3">
                    {items.map((item: any) => (
                      <div key={item.idx} className="flex flex-col md:flex-row gap-4 p-4 bg-slate-50 rounded-2xl group animate-in slide-in-from-right-4 transition-all hover:bg-white hover:shadow-md border border-transparent hover:border-slate-100">
                        <div className="flex-1 space-y-1">
                          <input
                            {...register(`itens_servico.${item.idx}.descricao`)}
                            onChange={(e) => {
                              const desc = e.target.value;
                              setValue(`itens_servico.${item.idx}.descricao`, desc);
                              if (priceMap[desc]) {
                                setValue(`itens_servico.${item.idx}.valor_unitario`, priceMap[desc]);
                              }
                            }}
                            className="w-full bg-transparent border-none p-0 text-sm font-black text-slate-800 focus:ring-0 outline-none"
                            placeholder="Descrição do serviço..."
                          />
                          <div className="flex items-center gap-2 text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">
                            {item.checklistNum ? (
                              <span>CL: {item.checklistNum}</span>
                            ) : (
                              <div className="flex items-center gap-1.5">
                                <MapPin className="w-3 h-3 text-brand-green" />
                                <select 
                                  {...register(`itens_servico.${item.idx}.propertyName`)}
                                  className="bg-slate-100 border-none rounded-md px-1.5 py-0.5 outline-none focus:ring-2 focus:ring-brand-green/20 text-slate-600 cursor-pointer appearance-none pr-4"
                                >
                                  <option value="Outros / Itens Manuais">Sem Alocação</option>
                                  {selectedLocations.map(loc => (
                                    <option key={loc.complemento} value={loc.complemento}>{loc.complemento}</option>
                                  ))}
                                </select>
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                          <div className="flex items-center gap-2">
                            <input
                              {...register(`itens_servico.${item.idx}.quantidade`)}
                              className="w-14 bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-xs font-bold text-center outline-none focus:ring-1 focus:ring-brand-green"
                              placeholder="Qtd"
                            />
                            <select
                              {...register(`itens_servico.${item.idx}.unidade`)}
                              className="bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-[10px] font-black uppercase outline-none focus:ring-1 focus:ring-brand-green"
                            >
                              <option value="un">UN</option>
                              <option value="m">M</option>
                              <option value="m2">M²</option>
                              <option value="m3">M³</option>
                              <option value="kg">KG</option>
                              <option value="vb">VB</option>
                            </select>
                          </div>

                          <div className="relative">
                            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] font-black text-slate-400">R$</span>
                            <input
                              {...register(`itens_servico.${item.idx}.valor_unitario`)}
                              className="w-24 bg-white border border-slate-200 rounded-lg pl-7 pr-2 py-1.5 text-xs font-bold outline-none focus:ring-1 focus:ring-brand-green"
                              placeholder="Preço"
                            />
                          </div>

                          <button 
                            type="button" 
                            onClick={() => removeItemManual(item.idx)}
                            className="p-2 text-rose-300 hover:text-rose-600 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Segurança e Observações */}
        <div className="space-y-8">
          <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
            <h3 className="text-lg font-black text-slate-800 flex items-center gap-3">
              <ShieldCheck className="w-5 h-5 text-brand-green" />
              Segurança do Trabalho
            </h3>
            
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 mb-3">
                <HardHat className="w-3 h-3" />
                EPIs Obrigatórios
              </label>
              <div className="grid grid-cols-2 gap-2">
                {EPI_OPTIONS.map(epi => (
                  <button
                    key={epi.id}
                    type="button"
                    onClick={() => toggleEpi(epi.id)}
                    className={`text-left px-3 py-2 rounded-xl text-[10px] font-bold transition-all border ${
                      selectedEpis.includes(epi.id)
                        ? 'bg-brand-green text-white border-brand-green shadow-md shadow-brand-green/20'
                        : 'bg-slate-50 text-slate-500 border-transparent hover:bg-slate-100'
                    }`}
                  >
                    {epi.text}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 mb-3">
                <Mountain className="w-3 h-3" />
                Trabalho em Altura
              </label>
              <div className="flex flex-wrap gap-2">
                {ALTURA_OPTIONS.map(alt => (
                  <button
                    key={alt.id}
                    type="button"
                    onClick={() => toggleAltura(alt.id)}
                    className={`px-3 py-2 rounded-xl text-[10px] font-bold transition-all border ${
                      selectedAltura.includes(alt.id)
                        ? 'bg-brand-gold text-brand-dark border-brand-gold shadow-md shadow-brand-gold/20'
                        : 'bg-slate-50 text-slate-500 border-transparent hover:bg-slate-100'
                    }`}
                  >
                    {alt.text}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-amber-50 p-6 rounded-3xl border border-amber-100 space-y-3">
            <label className="text-[10px] font-black text-amber-600 uppercase tracking-widest flex items-center gap-2">
              <AlertTriangle className="w-3 h-3" />
              Observações Críticas
            </label>
            <textarea
              {...register('obs_seguranca')}
              className="w-full bg-white/50 border-none rounded-2xl py-3 px-4 text-xs font-medium focus:ring-2 focus:ring-amber-500/20 outline-none resize-none"
              rows={4}
              placeholder="Digite aqui alertas de segurança ou prazos críticos..."
            />
          </div>
        </div>
      </div>

      {/* Signatures */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
        <div className="space-y-4">
          <SignaturePad 
            label="Assinatura do Solicitante" 
            onSave={(data) => setValue('assinatura_solicitante', data)} 
          />
          <input
            {...register('nome_solicitante')}
            className="w-full bg-slate-50 border-none rounded-xl py-3 px-4 text-xs font-bold outline-none focus:ring-2 focus:ring-brand-green/20"
            placeholder="Nome Completo do Solicitante"
          />
        </div>
        <div className="space-y-4">
          <SignaturePad 
            label="Assinatura do Executante" 
            onSave={(data) => setValue('assinatura_executante', data)} 
          />
          <input
            {...register('nome_executante')}
            className="w-full bg-slate-50 border-none rounded-xl py-3 px-4 text-xs font-bold outline-none focus:ring-2 focus:ring-brand-green/20"
            placeholder="Nome Responsável pela Execução"
          />
        </div>
      </div>

      {isEditMode && (
        <div className="bg-rose-50 p-8 rounded-3xl border border-rose-100 shadow-sm space-y-4 animate-in fade-in slide-in-from-bottom-2">
          <div className="flex items-center gap-3 text-rose-600">
            <AlertTriangle className="w-5 h-5" />
            <h3 className="text-lg font-black tracking-tight">Registro de Aditivo / Motivo da Edição</h3>
          </div>
          <p className="text-xs font-bold text-rose-500/70">
            Como você está alterando uma Ordem de Serviço já emitida, é obrigatório registrar no livro de Auditoria Financeira o que motivou esta mudança de projeto.
          </p>
          <textarea
            {...register('motivo_edicao')}
            className="w-full bg-white/70 border border-rose-200/50 rounded-2xl py-4 px-5 text-sm font-medium focus:ring-2 focus:ring-rose-500/20 outline-none resize-none placeholder:text-rose-300"
            rows={3}
            placeholder="Ex: Cliente solicitou alteração de tintas da Casa 12 adicionando R$ 500 no orçamento original..."
          />
        </div>
      )}

      {/* Footer / Action */}
      <div className="flex flex-col sm:flex-row gap-6 items-center justify-between bg-slate-900 p-6 rounded-3xl shadow-2xl relative overflow-hidden group">
        <div className="absolute inset-0 bg-brand-green/10 translate-y-full group-hover:translate-y-0 transition-transform duration-700 pointer-events-none" />
        
        <div className="relative z-10 flex items-center gap-4">
          <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center text-brand-gold">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div className="hidden sm:block">
            <p className="text-white font-black">{isEditMode ? 'Salvar Configurações da O.S.' : 'Finalizar Criação de O.S.'}</p>
            <p className="text-white/40 text-[10px] font-bold uppercase tracking-widest">
              {isEditMode ? `Registrando na OS ${initialData?.numero_os}` : `Gera número sequencial ${nextNumber}`}
            </p>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="relative z-10 w-full sm:w-auto flex items-center justify-center gap-3 bg-brand-green text-white px-10 py-4 rounded-2xl font-black hover:bg-emerald-700 transition-all hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed group/btn"
        >
          {isSubmitting ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <Save className="w-5 h-5" />
          )}
          <span>{isEditMode ? 'Salvar Rateio e Alterações' : 'Emitir Ordem de Serviço'}</span>
        </button>
      </div>
    </form>
  );
};
