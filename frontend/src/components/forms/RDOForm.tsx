'use client';

import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useRouter } from 'next/navigation';
import { useOrders } from '@/hooks/useOS';
import { createRelatorioDiario } from '@/app/actions/rdo.actions';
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
  CheckCircle,
  WifiOff,
  RefreshCw,
  Search,
  MapPin,
  Loader2,
  Info
} from 'lucide-react';
import { fetchInventory } from '@/app/actions/inventory.actions';
import { fetchCurrentWeather } from '@/app/actions/weather.actions';
import { get, set } from 'idb-keyval';
import { toast } from 'sonner';
import { SignaturePad } from '@/components/ui/SignaturePad';
import { uploadFile } from '@/lib/supabase/storage-client';

export const RDOForm = () => {
  const router = useRouter();
  const { data: ordens } = useOrders();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [tempPhotos, setTempPhotos] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  
  const [insumosCatalog, setInsumosCatalog] = useState<any[]>([]);
  const [selectedInsumos, setSelectedInsumos] = useState<any[]>([]);
  const [showInsumoSearch, setShowInsumoSearch] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const [isDetectingWeather, setIsDetectingWeather] = useState(false);
  const [weatherCity, setWeatherCity] = useState('');
  const [isOnline, setIsOnline] = useState(true);
  const [signatureBase64, setSignatureBase64] = useState<string>('');
  const [signatureLocation, setSignatureLocation] = useState<{lat: number, lng: number} | null>(null);

  const { register, handleSubmit, watch, setValue } = useForm({
    defaultValues: {
      data: new Date().toISOString().split('T')[0],
      clima: '☀️ Sol',
      condicao_solo: 'Seco',
      efetivo_proprio: 0,
      efetivo_terceiro: 0,
      desvio_clima: false,
      atividades_realizadas: '',
      ocorrencias_obs: '',
      os_id: '',
      obra_manual: '',
      empresa_manual: ''
    }
  });

  const [modoManual, setModoManual] = React.useState(false);

  useEffect(() => {
    setIsOnline(navigator.onLine);
    if ("geolocation" in navigator && navigator.onLine) {
      setIsDetectingWeather(true);
      navigator.geolocation.getCurrentPosition(async (position) => {
        const { latitude, longitude } = position.coords;
        setSignatureLocation({ lat: latitude, lng: longitude });
        const res = await fetchCurrentWeather(latitude, longitude);
        if (res.success) {
           setValue('clima', res.clima);
           setValue('condicao_solo', res.solo);
           setWeatherCity(res.cidade || '');
        }
        setIsDetectingWeather(false);
      }, () => setIsDetectingWeather(false), { timeout: 10000 });
    }
  }, [setValue]);

  useEffect(() => {
    fetchInventory().then(res => res.success && setInsumosCatalog(res.data || []));
  }, []);

  const selectedClima = watch('clima');

  const onSubmit = async (data: any) => {
    try {
      setIsSubmitting(true);
      let finalSignatureUrl = '';
      if (signatureBase64 && isOnline) {
        const arr = signatureBase64.split(',');
        const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/png';
        const bstr = atob(arr[1]);
        let n = bstr.length;
        const u8arr = new Uint8Array(n);
        while (n--) u8arr[n] = bstr.charCodeAt(n);
        const sigFile = new File([u8arr], `sig_${Date.now()}.png`, { type: mime });
        const res = await uploadFile(sigFile, 'checklists', 'obras/rdo/assinaturas');
        if (res.success) finalSignatureUrl = res.url!;
      }

      const payload = {
        ...data,
        os_id: Number(data.os_id),
        efetivo_proprio: Number(data.efetivo_proprio),
        efetivo_terceiro: Number(data.efetivo_terceiro),
        assinatura_url: finalSignatureUrl,
        assinatura_lat: signatureLocation?.lat,
        assinatura_lng: signatureLocation?.lng
      };

      if (!isOnline) {
        const buffer = await get('rdo-buffer') || [];
        await set('rdo-buffer', [...buffer, { payload, photos: tempPhotos, insumos: selectedInsumos, timestamp: new Date().toISOString() }]);
        toast.info('RDO salvo localmente (Offline).');
        router.push('/rdo');
        return;
      }

      const result = await createRelatorioDiario(payload, tempPhotos, selectedInsumos);
      if (result.success) {
        toast.success('RDO enviado com sucesso!');
        router.push('/rdo');
      } else {
        toast.error('Erro ao enviar RDO: ' + result.error);
      }
    } catch (err) {
      toast.error('Ocorreu uma falha na emissão do RDO.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePhotoAdd = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        setIsUploading(true);
        const res = await uploadFile(file, 'checklists', 'obras/rdo');
        if (res.success && res.url) setTempPhotos(prev => [...prev, res.url!]);
      } finally {
        setIsUploading(false);
      }
    }
  };

  const climas = [
    { label: 'Sol', icon: Sun, value: '☀️ Sol', color: 'text-amber-500' },
    { label: 'Nublado', icon: Cloud, value: '☁️ Nublado', color: 'text-slate-500' },
    { label: 'Chuva', icon: CloudRain, value: '🌧️ Chuva', color: 'text-blue-500' },
    { label: 'Tempestade', icon: CloudLightning, value: '⛈️ Tempestade', color: 'text-indigo-600' }
  ];

  const filteredInsumos = insumosCatalog.filter(i => i.nome.toLowerCase().includes(searchTerm.toLowerCase()) && !selectedInsumos.find(s => s.id === i.id));
  const addInsumo = (insumo: any) => { setSelectedInsumos([...selectedInsumos, { ...insumo, quantidade: 0 }]); setShowInsumoSearch(false); setSearchTerm(''); };
  const updateInsumoQty = (id: string, qty: number) => setSelectedInsumos(prev => prev.map(i => i.id === id ? { ...i, quantidade: qty } : i));
  const removeInsumo = (id: string) => setSelectedInsumos(prev => prev.filter(i => i.id !== id));

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 animate-in fade-in duration-500 pb-24">
      
      {/* Section 1: Header */}
      <div className="card-enterprise !p-4 space-y-4 relative overflow-hidden bg-white border-slate-200 shadow-sm rounded-md">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-3">
             <div className="p-2 bg-slate-50 rounded border border-slate-200 shadow-sm">
                <Calendar className="w-4 h-4 text-emerald-600" />
             </div>
             <div className="flex flex-col">
               <h2 className="text-[15px] font-black text-slate-800 tracking-tight leading-none uppercase">Relatório Diário de Obra (RDO)</h2>
               <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] mt-1">SST - Serra Sul Technical Sync</p>
             </div>
          </div>
          {isOnline ? (
            <div className="flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-700 rounded-sm text-[9px] font-black uppercase tracking-widest border border-emerald-100 shadow-sm">
               <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" /> Conectado
            </div>
          ) : (
            <div className="flex items-center gap-1.5 px-3 py-1 bg-rose-50 text-rose-700 rounded-sm text-[9px] font-black uppercase tracking-widest border border-rose-100 shadow-sm">
               <WifiOff className="w-3 h-3" /> Offline
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Data Operacional</label>
            <input type="date" {...register('data')} className="w-full bg-slate-50 border border-slate-200 px-3 py-2 rounded-sm text-[11px] font-black text-slate-800 focus:ring-1 focus:ring-[#007E7A] outline-none" />
          </div>

          {/* Vincular OS ou Preencher Manualmente */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Ordem de Serviço (Ref.)</label>
              <button
                type="button"
                onClick={() => setModoManual(prev => !prev)}
                className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-sm border transition-all ${
                  modoManual
                    ? 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-white'
                    : 'bg-[#007E7A]/5 text-[#007E7A] border-[#007E7A]/20 hover:bg-[#007E7A]/10'
                }`}
              >
                {modoManual ? '← Vincular O.S.' : '+ Preencher Manual'}
              </button>
            </div>

            {!modoManual ? (
              <select {...register('os_id')} className="w-full bg-slate-50 border border-slate-200 px-3 py-2 rounded-sm text-[11px] font-black text-slate-800 focus:ring-1 focus:ring-[#007E7A] outline-none uppercase">
                <option value="">VINCULAR O.S...</option>
                {ordens?.map((os: any) => (
                  <option key={os.id} value={os.id}>{os.numero_os} - {os.empresa}</option>
                ))}
              </select>
            ) : (
              <div className="space-y-2">
                <div className="space-y-1">
                  <label className="text-[9px] font-black text-amber-600 uppercase tracking-widest">Nome da Obra (Manual)</label>
                  <input
                    type="text"
                    {...register('obra_manual')}
                    placeholder="Ex: Obra Complexo Esportivo Bloco B..."
                    className="w-full bg-amber-50 border border-amber-200 px-3 py-2 rounded-sm text-[11px] font-medium text-slate-800 focus:ring-1 focus:ring-amber-400 outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-black text-amber-600 uppercase tracking-widest">Empresa Executora (Manual)</label>
                  <input
                    type="text"
                    {...register('empresa_manual')}
                    placeholder="Ex: Construtora ABC Ltda..."
                    className="w-full bg-amber-50 border border-amber-200 px-3 py-2 rounded-sm text-[11px] font-medium text-slate-800 focus:ring-1 focus:ring-amber-400 outline-none"
                  />
                </div>
                <p className="text-[8px] text-amber-600 font-bold uppercase tracking-widest">
                  ⚠ Registrado como diário avulso — sem O.S. vinculada
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Weather Selector */}
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Monitoramento Climático</label>
            {isDetectingWeather && (
               <div className="flex items-center gap-1.5 px-2 py-0.5 bg-blue-50 text-blue-500 rounded-sm animate-pulse">
                  <RefreshCw className="w-2.5 h-2.5 animate-spin" />
                  <span className="text-[8px] font-black uppercase tracking-widest tracking-tighter">GPS SYNC...</span>
               </div>
            )}
            {weatherCity && !isDetectingWeather && (
               <div className="flex items-center gap-1 text-[8px] font-black uppercase text-emerald-600 tracking-[0.1em]">
                  <MapPin className="w-2.5 h-2.5" /> geoloc: {weatherCity}
               </div>
            )}
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {climas.map((c) => (
              <button key={c.value} type="button" onClick={() => setValue('clima', c.value)} className={`flex flex-col items-center justify-center p-2 rounded-sm border transition-all gap-1.5 group ${selectedClima === c.value ? `bg-brand-navy border-slate-900 shadow-xl shadow-slate-900/20 scale-[1.02]` : 'border-slate-100 bg-white hover:border-slate-200 shadow-sm'}`}>
                <c.icon className={`w-4 h-4 transition-transform group-active:scale-90 ${selectedClima === c.value ? 'text-emerald-500' : c.color}`} />
                <span className={`text-[8px] font-black uppercase tracking-widest ${selectedClima === c.value ? 'text-white' : 'text-slate-400'}`}>{c.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Section 2: Efetivo */}
      <div className="card-enterprise !p-4 space-y-4 rounded-md shadow-sm border-slate-200">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-3 uppercase">
          <div className="p-2 bg-slate-50 rounded border border-slate-200">
            <Users className="w-4 h-4 text-emerald-600" />
          </div>
          <h2 className="text-[13px] font-black text-slate-800 tracking-tight leading-none">Gestão de Efetivo</h2>
          <p className="text-[9px] font-black text-slate-400 tracking-[0.2em] ml-auto">Recursos Humanos</p>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Equipe Própria</label>
            <div className="flex items-center bg-slate-50 rounded-sm border border-slate-200 h-9">
              <button type="button" onClick={() => setValue('efetivo_proprio', Math.max(0, Number(watch('efetivo_proprio')) - 1))} className="w-10 h-full flex items-center justify-center text-slate-400 font-bold hover:bg-slate-100">-</button>
              <input type="number" {...register('efetivo_proprio')} className="flex-1 bg-transparent border-none text-center text-[13px] font-black text-slate-800 p-0 outline-none tabular-nums" />
              <button type="button" onClick={() => setValue('efetivo_proprio', Number(watch('efetivo_proprio')) + 1)} className="w-10 h-full flex items-center justify-center text-slate-400 font-bold hover:bg-slate-100">+</button>
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Subcontratados</label>
            <div className="flex items-center bg-slate-50 rounded-sm border border-slate-200 h-9">
              <button type="button" onClick={() => setValue('efetivo_terceiro', Math.max(0, Number(watch('efetivo_terceiro')) - 1))} className="w-10 h-full flex items-center justify-center text-slate-400 font-bold hover:bg-slate-100">-</button>
              <input type="number" {...register('efetivo_terceiro')} className="flex-1 bg-transparent border-none text-center text-[13px] font-black text-slate-800 p-0 outline-none tabular-nums" />
              <button type="button" onClick={() => setValue('efetivo_terceiro', Number(watch('efetivo_terceiro')) + 1)} className="w-10 h-full flex items-center justify-center text-slate-400 font-bold hover:bg-slate-100">+</button>
            </div>
          </div>
        </div>
      </div>

      {/* Section 3: Activities & Materials */}
      <div className="card-enterprise !p-4 space-y-4 rounded-md shadow-sm border-slate-200">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-3 uppercase">
          <div className="p-2 bg-slate-50 rounded border border-slate-200">
            <FileText className="w-4 h-4 text-emerald-600" />
          </div>
          <h2 className="text-[13px] font-black text-slate-800 tracking-tight leading-none">Resumo Técnico</h2>
          <p className="text-[9px] font-black text-slate-400 tracking-[0.2em] ml-auto">Execução e Insumos</p>
        </div>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Descrição das Atividades Diárias</label>
            <textarea {...register('atividades_realizadas')} rows={3} placeholder="Descrever marcos físicos atingidos..." className="w-full bg-slate-50 border border-slate-200 px-3 py-2 rounded-sm text-[11px] font-medium text-slate-800 focus:ring-1 focus:ring-emerald-500 outline-none resize-none leading-relaxed" />
          </div>
          <div className="space-y-3 pt-3 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Apropriação de Materiais</label>
              <button type="button" onClick={() => setShowInsumoSearch(true)} className="flex items-center gap-2 px-3 py-1.5 bg-brand-navy text-white rounded-sm text-[9px] font-black uppercase tracking-widest hover:bg-black transition-all shadow-lg">
                <Plus className="w-3.5 h-3.5 text-emerald-500" /> Adicionar Mat.
              </button>
            </div>
            {selectedInsumos.length > 0 ? (
              <div className="space-y-1.5">
                {selectedInsumos.map((insumo) => (
                  <div key={insumo.id} className="flex items-center gap-3 bg-white p-2 rounded-sm border border-slate-200 group hover:border-emerald-500 transition-all shadow-sm">
                    <div className="w-8 h-8 bg-slate-50 rounded-sm flex items-center justify-center text-slate-400 border border-slate-100">
                      <Package className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] font-black text-slate-800 truncate uppercase tracking-tight">{insumo.nome}</p>
                      <p className="text-[8px] font-black text-emerald-600 uppercase tracking-wider">{insumo.unidade_medida}</p>
                    </div>
                    <input type="number" step="0.01" value={insumo.quantidade || ''} onChange={(e) => updateInsumoQty(insumo.id, Number(e.target.value))} className="w-20 bg-slate-50 border border-slate-200 text-center text-[11px] font-black text-slate-800 p-1.5 rounded-sm outline-none tabular-nums" />
                    <button type="button" onClick={() => removeInsumo(insumo.id)} className="p-2 text-slate-300 hover:text-rose-500 transition-colors"><Trash2 className="w-4.5 h-4.5" /></button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center border border-dashed border-slate-200 rounded-sm bg-slate-50/50">
                <Info className="w-8 h-8 text-slate-100 mx-auto mb-2" />
                <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest">Nenhum Material Vinculado</p>
              </div>
            )}
          </div>
          {/* Photo Gallery */}
          <div className="space-y-3 pt-3 border-t border-slate-100 uppercase">
             <label className="text-[9px] font-black text-slate-400 tracking-widest block">Galeria de Evidências</label>
             <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                {tempPhotos.map((p, idx) => (
                  <div key={idx} className="aspect-square rounded-sm border border-slate-200 overflow-hidden relative group shadow-sm">
                    <img src={p} className="w-full h-full object-cover transition-all" />
                    <button type="button" onClick={() => setTempPhotos(prev => prev.filter((_, i) => i !== idx))} className="absolute top-1 right-1 bg-black/80 text-white p-1 rounded-sm opacity-0 group-hover:opacity-100 transition-all"><X className="w-3.5 h-3.5" /></button>
                  </div>
                ))}
                <label className={`aspect-square rounded-sm border-2 border-dashed flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-all ${isUploading ? 'bg-slate-50 border-slate-200' : 'border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/20 shadow-sm'}`}>
                  {isUploading ? <Loader2 className="w-5 h-5 text-emerald-500 animate-spin" /> : <Camera className="w-6 h-6 text-slate-300" />}
                  <span className="text-[7px] font-black text-slate-400 tracking-widest text-center px-1">CAPTURA</span>
                  <input type="file" capture="environment" accept="image/*" onChange={handlePhotoAdd} className="hidden" disabled={isUploading} />
                </label>
             </div>
          </div>
        </div>
      </div>

      {/* Signature Section */}
      <div className="card-enterprise !p-4 space-y-4 rounded-md shadow-sm border-slate-200">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-3 uppercase">
           <div className="p-2 bg-slate-50 rounded border border-slate-200 shadow-sm">
             <CheckCircle className="w-4 h-4 text-emerald-600" />
           </div>
           <h2 className="text-[13px] font-black text-slate-800 tracking-tight leading-none">Validação Digital</h2>
           <p className="text-[9px] font-black text-slate-400 tracking-[0.2em] ml-auto">Biometria</p>
        </div>
        <div className="p-1 bg-slate-50 rounded-sm border border-slate-200 overflow-hidden shadow-inner">
           <SignaturePad onSave={(b64) => setSignatureBase64(b64 || '')} onClear={() => setSignatureBase64('')} defaultValue={signatureBase64} label="Manifesto Digital SST" />
        </div>
      </div>

      {/* Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-brand-navy p-4 border-t border-brand-dark z-50 flex items-center justify-between shadow-2xl">
         <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-500/10 rounded-sm flex items-center justify-center text-emerald-500 border border-emerald-500/20">
               <FileText className="w-5 h-5" />
            </div>
            <div className="hidden sm:block">
               <p className="text-white text-[13px] font-black uppercase tracking-tight">Emitir Reporte RDO</p>
               <p className="text-slate-500 text-[9px] font-bold uppercase tracking-widest mt-0.5">Sincronização Enterprise SST</p>
            </div>
         </div>
         <button type="submit" disabled={isSubmitting} className="bg-emerald-600 text-white px-10 py-3 rounded-sm text-[11px] font-black uppercase tracking-[0.1em] hover:bg-emerald-700 transition-all shadow-xl flex items-center gap-2">
            {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Confirmar Envio
         </button>
      </div>

      {/* Search Overlay */}
      {showInsumoSearch && (
        <div className="fixed inset-0 z-[200] flex flex-col p-4 bg-brand-navy/98 backdrop-blur-2xl animate-in fade-in duration-300">
           <div className="flex items-center justify-between mb-8">
             <div className="flex flex-col gap-1">
               <h3 className="text-2xl font-black text-white uppercase tracking-tighter">Catálogo de Insumos</h3>
               <p className="text-[10px] font-black text-emerald-500 uppercase tracking-[0.3em]">Consumo Técnico SST</p>
             </div>
             <button type="button" onClick={() => setShowInsumoSearch(false)} className="p-3 bg-white/5 text-slate-400 rounded-lg hover:text-white transition-all"><X className="w-7 h-7" /></button>
           </div>
           <div className="relative mb-6">
             <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-emerald-500" />
             <input type="text" autoFocus placeholder="BUSCAR MATERIAL..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-14 pr-8 py-5 bg-white/10 rounded-sm border border-white/10 text-white text-[16px] font-black outline-none focus:border-emerald-500 focus:bg-white/20 transition-all uppercase placeholder:text-slate-600 shadow-xl" />
           </div>
           <div className="flex-1 overflow-y-auto space-y-1.5 custom-scrollbar">
              {filteredInsumos.map((ins) => (
                 <div key={ins.id} onClick={() => addInsumo(ins)} className="p-5 bg-white/5 hover:bg-emerald-600/10 rounded-sm border border-white/5 cursor-pointer transition-all flex items-center justify-between group">
                    <div className="space-y-1">
                       <p className="font-black text-slate-200 group-hover:text-white transition-all uppercase text-[13px] tracking-tight">{ins.nome}</p>
                       <span className="text-[9px] font-black text-emerald-500 uppercase tracking-widest bg-emerald-500/10 px-2 py-0.5 rounded-sm">{ins.unidade_medida}</span>
                    </div>
                    <Plus className="w-5 h-5 text-emerald-500 opacity-40 group-hover:opacity-100 transition-all" />
                 </div>
              ))}
           </div>
        </div>
      )}
    </form>
  );
};
