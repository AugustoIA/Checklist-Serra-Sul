'use client';

import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useRouter } from 'next/navigation';
import { useOrders } from '@/hooks/useOS';
import { createRelatorioDiario, uploadRDOPhoto } from '@/app/actions/rdo.actions';
import { 
  Sun, 
  Cloud, 
  CloudRain, 
  CloudLightning, 
  Camera, 
  Users, 
  FileText, 
  Calendar, 
  Save, 
  X,
  Plus,
  Package,
  Trash2,
  Scanner,
  CheckCircle,
  AlertCircle,
  WifiOff,
  RefreshCw,
  Search,
  MapPin
} from 'lucide-react';
import { fetchInventory } from '@/app/actions/inventory.actions';
import { fetchCurrentWeather } from '@/app/actions/weather.actions';
import { get, set, del } from 'idb-keyval';
import { toast } from 'sonner';
import { SignaturePad } from '@/components/ui/SignaturePad';

export const RDOForm = () => {
  const router = useRouter();
  const { data: ordens } = useOrders();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [tempPhotos, setTempPhotos] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  
  // Insumos States (Fase 7)
  const [insumosCatalog, setInsumosCatalog] = useState<any[]>([]);
  const [selectedInsumos, setSelectedInsumos] = useState<any[]>([]);
  const [showInsumoSearch, setShowInsumoSearch] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Weather & GPS State (Fase 8)
  const [isDetectingWeather, setIsDetectingWeather] = useState(false);
  const [weatherCity, setWeatherCity] = useState('');

  // Offline Sync State (Fase 10)
  const [isOnline, setIsOnline] = useState(true);
  const [hasOfflineData, setHasOfflineData] = useState(false);

  // Signature State (Fase 12)
  const [signatureBase64, setSignatureBase64] = useState<string>('');
  const [signatureLocation, setSignatureLocation] = useState<{lat: number, lng: number} | null>(null);

  const { register, handleSubmit, watch, setValue, reset } = useForm({
    defaultValues: {
      data: new Date().toISOString().split('T')[0],
      clima: '☀️ Sol',
      condicao_solo: 'Seco',
      efetivo_proprio: 0,
      efetivo_terceiro: 0,
      desvio_clima: false,
      atividades_realizadas: '',
      ocorrencias_obs: '',
      responsavel_nome: 'Eng. Augusto',
      os_id: ''
    }
  });

  // Autodetect Weather on Mount (Fase 8)
  useEffect(() => {
    // Detect Online Status
    setIsOnline(navigator.onLine);
    const handleOnline = () => {
      setIsOnline(true);
      toast.success('Conexão restabelecida! Pronto para sincronizar.');
    };
    const handleOffline = () => {
      setIsOnline(false);
      toast.warning('Você está offline. O RDO será salvo localmente.');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    if ("geolocation" in navigator && navigator.onLine) {
      setIsDetectingWeather(true);
      navigator.geolocation.getCurrentPosition(async (position) => {
        const { latitude, longitude } = position.coords;
        setSignatureLocation({ lat: latitude, lng: longitude }); // Track location for signature geo-stamp
        const res = await fetchCurrentWeather(latitude, longitude);
        
        if (res.success) {
           setValue('clima', res.clima);
           setValue('condicao_solo', res.solo);
           setWeatherCity(res.cidade || '');
        }
        setIsDetectingWeather(false);
      }, () => {
         setIsDetectingWeather(false);
      }, { timeout: 10000 });
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [setValue]);

  useEffect(() => {
    async function loadInsumos() {
      const res = await fetchInventory();
      if (res.success) setInsumosCatalog(res.data || []);
    }
    loadInsumos();
  }, []);

  const selectedClima = watch('clima');

  const onSubmit = async (data: any) => {
    try {
      setIsSubmitting(true);
      
      let finalSignatureUrl = '';
      if (signatureBase64 && isOnline) {
        toast.info('Validando Assinatura Digital...');
        const signatureRes = await uploadRDOPhoto(signatureBase64, `signature_${Date.now()}.png`, 'image/png');
        if (signatureRes.success) {
          finalSignatureUrl = signatureRes.url!;
        }
      }

      const payload = {
        ...data,
        os_id: Number(data.os_id),
        efetivo_proprio: Number(data.efetivo_proprio),
        efetivo_terceiro: Number(data.efetivo_terceiro),
        assinatura_url: finalSignatureUrl,
        assinatura_lat: signatureLocation?.lat,
        assinatura_lng: signatureLocation?.lng,
        is_sandbox: isSandbox
      };

      if (!isOnline) {
        // MODO OFFLINE: Salvar no IndexedDB
        const offlineRDO = {
          payload,
          photos: tempPhotos,
          insumos: selectedInsumos,
          timestamp: new Date().toISOString()
        };
        const currentBuffer = await get('rdo-buffer') || [];
        await set('rdo-buffer', [...currentBuffer, offlineRDO]);
        
        toast.info('RDO salvo localmente! Sincronize quando tiver sinal.', {
          icon: <WifiOff className="w-5 h-5 text-amber-500" />
        });
        router.push('/rdo');
        return;
      }

      // MODO ONLINE: Submeter normalmente
      const result = await createRelatorioDiario(payload, tempPhotos, selectedInsumos);

      if (result.success) {
        toast.success('RDO Sincronizado com Sucesso! ✅');
        router.push('/rdo');
      } else {
        toast.error('Erro ao salvar RDO: ' + result.error);
      }
    } catch (err) {
      toast.error('Erro inesperado ao salvar.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePhotoAdd = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        setIsUploading(true);
        const reader = new FileReader();
        
        const fileBase64 = await new Promise<string>((resolve) => {
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(file);
        });

        const result = await uploadRDOPhoto(fileBase64, file.name, file.type);
        
        if (result.success && result.url) {
          setTempPhotos(prev => [...prev, result.url!]);
        } else {
          alert('Erro no upload: ' + result.error);
        }
      } catch (err) {
        alert('Erro ao processar imagem.');
      } finally {
        setIsUploading(false);
      }
    }
  };

  const climas = [
    { label: 'Sol', icon: Sun, value: '☀️ Sol', color: 'text-amber-500', bg: 'bg-amber-50' },
    { label: 'Nublado', icon: Cloud, value: '☁️ Nublado', color: 'text-slate-500', bg: 'bg-slate-50' },
    { label: 'Chuva', icon: CloudRain, value: '🌧️ Chuva', color: 'text-blue-500', bg: 'bg-blue-50' },
    { label: 'Tempestade', icon: CloudLightning, value: '⛈️ Tempestade', color: 'text-indigo-600', bg: 'bg-indigo-50' }
  ];

  const filteredInsumos = insumosCatalog.filter(i => 
    i.nome.toLowerCase().includes(searchTerm.toLowerCase()) && 
    !selectedInsumos.find(s => s.id === i.id)
  );

  const addInsumo = (insumo: any) => {
    setSelectedInsumos([...selectedInsumos, { ...insumo, quantidade: 0 }]);
    setShowInsumoSearch(false);
    setSearchTerm('');
  };

  const updateInsumoQty = (id: string, qty: number) => {
    setSelectedInsumos(prev => prev.map(i => i.id === id ? { ...i, quantidade: qty } : i));
  };

  const removeInsumo = (id: string) => {
    setSelectedInsumos(prev => prev.filter(i => i.id !== id));
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 pb-20 animate-in fade-in slide-in-from-bottom-4 duration-700">
      
      {/* Seção 1: Cabeçalho do Dia */}
      <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm space-y-6">
        <div className="flex items-center gap-4 border-b border-slate-50 pb-4">
          <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center">
            <Calendar className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-800 tracking-tight">Registro do Dia</h2>
            <p className="text-[10px] uppercase font-black tracking-widest text-slate-400">Dados Gerais e Clima</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-[10px] uppercase font-black tracking-widest text-slate-400">Data da Visita</label>
            <input 
              type="date"
              {...register('data')}
              className="w-full bg-slate-50 border-none px-4 py-4 rounded-2xl text-lg font-black text-slate-800 focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div className="space-y-2">
            <label className="text-[10px] uppercase font-black tracking-widest text-slate-400">Vincular Ordem de Serviço</label>
            <select 
              {...register('os_id', { required: true })}
              className="w-full bg-slate-50 border-none px-4 py-4 rounded-2xl font-black text-slate-800 focus:ring-2 focus:ring-emerald-500/20"
            >
              <option value="">Selecione a O.S.</option>
              {ordens?.map((os: any) => (
                <option key={os.id} value={os.id}>{os.numero_os} - {os.empresa}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Clima Selector (Horizontal Mobile Friendly) */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <label className="text-[10px] uppercase font-black tracking-widest text-slate-400">Condição Climática</label>
            {isDetectingWeather && (
               <div className="flex items-center gap-1.5 px-3 py-1 bg-blue-50 text-blue-500 rounded-full animate-pulse">
                  <RefreshCw className="w-3 h-3 animate-spin" />
                  <span className="text-[9px] font-black uppercase">Localizando via GPS...</span>
               </div>
            )}
            {weatherCity && !isDetectingWeather && (
               <div className="flex items-center gap-1 text-[9px] font-black uppercase text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-100 italic">
                  <MapPin className="w-3 h-3" /> Clima detectado em {weatherCity}
               </div>
            )}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {climas.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => setValue('clima', c.value)}
                className={`flex flex-col items-center justify-center p-4 rounded-3xl border-2 transition-all gap-2 ${
                  selectedClima === c.value 
                    ? `border-emerald-500 ${c.bg} scale-95` 
                    : 'border-slate-50 bg-white hover:border-slate-200'
                }`}
              >
                <c.icon className={`w-8 h-8 ${c.color}`} />
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-600">{c.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Seção 2: Efetivo (Equipes) */}
      <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm space-y-6">
        <div className="flex items-center gap-4 border-b border-slate-50 pb-4">
          <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-800 tracking-tight">Equipe em Campo</h2>
            <p className="text-[10px] uppercase font-black tracking-widest text-slate-400">Contagem de Mão de Obra</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-[10px] uppercase font-black tracking-widest text-slate-400">Equipe Própria</label>
            <div className="flex items-center bg-slate-50 rounded-2xl px-2">
              <button type="button" onClick={() => setValue('efetivo_proprio', Math.max(0, Number(watch('efetivo_proprio')) - 1))} className="w-12 h-12 flex items-center justify-center text-slate-400 font-black text-2xl">-</button>
              <input 
                type="number"
                {...register('efetivo_proprio')}
                className="flex-1 bg-transparent border-none text-center text-xl font-black text-slate-800 p-0"
              />
              <button type="button" onClick={() => setValue('efetivo_proprio', Number(watch('efetivo_proprio')) + 1)} className="w-12 h-12 flex items-center justify-center text-slate-400 font-black text-2xl">+</button>
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-[10px] uppercase font-black tracking-widest text-slate-400">Terceirizados</label>
            <div className="flex items-center bg-slate-50 rounded-2xl px-2">
              <button type="button" onClick={() => setValue('efetivo_terceiro', Math.max(0, Number(watch('efetivo_terceiro')) - 1))} className="w-12 h-12 flex items-center justify-center text-slate-400 font-black text-2xl">-</button>
              <input 
                type="number"
                {...register('efetivo_terceiro')}
                className="flex-1 bg-transparent border-none text-center text-xl font-black text-slate-800 p-0"
              />
              <button type="button" onClick={() => setValue('efetivo_terceiro', Number(watch('efetivo_terceiro')) + 1)} className="w-12 h-12 flex items-center justify-center text-slate-400 font-black text-2xl">+</button>
            </div>
          </div>
        </div>
      </div>

      {/* Seção 3: Atividades e Fotos */}
      <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm space-y-6">
        <div className="flex items-center gap-4 border-b border-slate-50 pb-4">
          <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-800 tracking-tight">Ocorrências do Dia</h2>
            <p className="text-[10px] uppercase font-black tracking-widest text-slate-400">Atividades e Registros</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-[10px] uppercase font-black tracking-widest text-slate-400">Serviços Executados</label>
            <textarea 
              {...register('atividades_realizadas')}
              rows={4}
              placeholder="Ex: Execução de gesso na Casa 45, Pintura na Casa 10..."
              className="w-full bg-slate-50 border-none px-6 py-4 rounded-3xl text-sm font-medium focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-[10px] uppercase font-black tracking-widest text-slate-400">Insumos Aplicados (Baixa de Estoque)</label>
              <button 
                type="button" 
                onClick={() => setShowInsumoSearch(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-brand-gold/10 text-brand-gold rounded-xl border border-brand-gold/20 font-black text-[9px] uppercase tracking-widest"
              >
                <Plus className="w-3 h-3" /> Adicionar Material
              </button>
            </div>

            {selectedInsumos.length > 0 ? (
              <div className="space-y-3">
                {selectedInsumos.map((insumo) => (
                  <div key={insumo.id} className="flex items-center gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-100 group">
                    <div className="w-8 h-8 bg-white border border-slate-100 rounded-lg flex items-center justify-center text-slate-400">
                      <Package className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] font-black text-slate-800 line-clamp-1 italic">{insumo.nome}</p>
                      <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Unid: {insumo.unidade_medida}</p>
                    </div>
                    <div className="w-20">
                      <input 
                        type="number" 
                        step="0.01" 
                        placeholder="Qtd"
                        value={insumo.quantidade || ''}
                        onChange={(e) => updateInsumoQty(insumo.id, Number(e.target.value))}
                        className="w-full bg-white border-none text-center text-xs font-black text-slate-800 p-2 rounded-xl"
                      />
                    </div>
                    <button 
                      type="button" 
                      onClick={() => removeInsumo(insumo.id)}
                      className="p-2 text-slate-300 hover:text-rose-500 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[10px] text-slate-400 italic text-center py-4 bg-slate-50 rounded-2xl border border-dashed border-slate-200 uppercase tracking-widest font-black">Nenhum material informado</p>
            )}

            {showInsumoSearch && (
              <div className="fixed inset-0 z-[200] flex flex-col p-4 bg-slate-900/95 backdrop-blur-md animate-in fade-in duration-300">
                <div className="flex items-center justify-between mb-8">
                  <h3 className="text-xl font-black text-white italic tracking-tight">Vincular Material</h3>
                  <button type="button" onClick={() => setShowInsumoSearch(false)} className="p-3 bg-white/10 text-white rounded-2xl"><X className="w-6 h-6" /></button>
                </div>
                <div className="relative mb-6">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                  <input 
                    type="text" 
                    autoFocus
                    placeholder="Filtrar por nome do insumo..." 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-12 pr-6 py-5 bg-white/10 rounded-2xl border border-white/20 text-white outline-none focus:border-brand-gold transition-all"
                  />
                </div>
                <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
                   {filteredInsumos.map((ins) => (
                      <div 
                        key={ins.id} 
                        onClick={() => addInsumo(ins)}
                        className="p-5 bg-white/5 hover:bg-white/10 rounded-3xl border border-white/5 cursor-pointer transition-all flex items-center justify-between active:scale-95 group"
                      >
                         <div className="space-y-1">
                            <p className="font-black text-white italic group-hover:text-brand-gold transition-colors">{ins.nome}</p>
                            <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">{ins.categoria} • {ins.unidade_medida}</span>
                         </div>
                         <Plus className="w-5 h-5 text-brand-gold" />
                      </div>
                   ))}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-3">
             <label className="text-[10px] uppercase font-black tracking-widest text-slate-400">Galeria de Fotos (Geo-tagueadas)</label>
             <div className="grid grid-cols-3 gap-3">
                {tempPhotos.map((p, idx) => (
                  <div key={idx} className="aspect-square rounded-2xl overflow-hidden relative group">
                    <img src={p} className="w-full h-full object-cover" />
                    <button 
                      type="button" 
                      onClick={() => setTempPhotos(prev => prev.filter((_, i) => i !== idx))}
                      className="absolute top-1 right-1 bg-black/50 text-white p-1 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                
                <label className={`aspect-square rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-2 cursor-pointer transition-all ${isUploading ? 'bg-slate-50 border-slate-200 opacity-50' : 'border-slate-100 hover:border-emerald-300 hover:bg-emerald-50/10'}`}>
                  {isUploading ? (
                    <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Camera className="w-6 h-6 text-slate-300" />
                  )}
                  <span className="text-[9px] font-black uppercase text-slate-400">
                    {isUploading ? 'Subindo...' : 'Capturar'}
                  </span>
                  <input 
                    type="file" 
                    capture="environment" 
                    accept="image/*" 
                    onChange={handlePhotoAdd} 
                    className="hidden" 
                    disabled={isUploading}
                  />
                </label>
             </div>
          </div>
        </div>
      </div>

      {/* Seção 4: Assinatura Digital (Fase 12) */}
      <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm space-y-6">
        <div className="flex items-center gap-4 border-b border-slate-50 pb-4">
          <div className="w-12 h-12 bg-slate-900 text-brand-gold rounded-2xl flex items-center justify-center shadow-lg shadow-brand-gold/10">
            <Package className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-800 tracking-tight italic">Assinatura Digital</h2>
            <p className="text-[10px] uppercase font-black tracking-widest text-slate-400">Validação Técnica em Campo</p>
          </div>
        </div>
        
        <div className="p-1 bg-slate-50 rounded-[2.5rem] border border-slate-100">
           <SignaturePad 
              onSave={(b64) => setSignatureBase64(b64)} 
              onClear={() => setSignatureBase64('')} 
           />
        </div>
      </div>

      <div className="fixed bottom-6 left-6 right-6 z-[100]">
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-emerald-700 text-white py-6 rounded-3xl font-black text-lg flex items-center justify-center gap-3 shadow-[0_20px_50px_rgba(5,150,105,0.4)] hover:bg-emerald-800 active:scale-95 transition-all outline-none"
        >
          {isSubmitting ? (
             <div className="w-6 h-6 border-4 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
             <Save className="w-6 h-6" />
          )}
          Finalizar & Assinar RDO
        </button>
      </div>

    </form>
  );
};
