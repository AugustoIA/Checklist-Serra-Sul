'use client';

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { 
  ChevronLeft, 
  School, 
  Hash, 
  Calendar, 
  CheckCircle2, 
  Clock, 
  Camera, 
  Save, 
  X, 
  Plus, 
  Trash2,
  Printer,
  FileText,
  AlertCircle,
  Loader2,
  MapPin,
  Eye
} from 'lucide-react';
import { useSchoolInspection, useResolveSchoolItem, useUpdateSchoolSapId } from '@/hooks/useSchools';
import Link from 'next/link';
import { Skeleton } from '@/components/ui/Skeleton';
import { toast } from 'sonner';
import { generateSchoolInspectionPDF } from '@/lib/utils/school-pdf';
import { uploadImage } from '@/app/actions/storage.actions';
import { ISchoolEvidence } from '@/types/database.types';

export default function SchoolDetailClient() {
  const params = useParams();
  const idFromParams = Array.isArray(params.id) ? params.id[0] : (params.id as string);
  const router = useRouter();
  const { data: inspection, isLoading, error, refetch } = useSchoolInspection(idFromParams);
  const updateSapMutation = useUpdateSchoolSapId();
  
  const [sapId, setSapId] = useState('');
  const [isEditingSap, setIsEditingSap] = useState(false);

  React.useEffect(() => {
    if (inspection?.sap_id) setSapId(inspection.sap_id);
  }, [inspection]);

  const handleUpdateSap = async () => {
    try {
      await updateSapMutation.mutateAsync({ id: idFromParams, sapId });
      setIsEditingSap(false);
      toast.success('ID SAP atualizado com sucesso!');
      refetch();
    } catch (err) {
      toast.error('Erro ao atualizar SAP ID');
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-8 max-w-5xl mx-auto py-10 animate-pulse">
        <Skeleton className="h-8 w-40 mb-4 rounded-sm" />
        <Skeleton className="h-40 w-full rounded-sm" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
           <Skeleton className="h-64 w-full rounded-sm" />
           <Skeleton className="h-64 w-full rounded-sm" />
        </div>
      </div>
    );
  }

  if (error || !inspection) {
    return (
      <div className="max-w-xl mx-auto py-20 text-center">
        <AlertCircle className="w-16 h-16 text-rose-500 mx-auto mb-4" />
        <h2 className="text-xl font-black text-slate-800 uppercase tracking-widest">Inspeção não encontrada</h2>
        <p className="text-slate-500 mt-2 font-medium">O registro que você procura pode ter sido removido ou o ID está incorreto.</p>
        <Link href="/escolas" className="inline-flex items-center gap-2 mt-6 text-brand-navy font-black uppercase text-[10px] tracking-widest hover:underline">
          <ChevronLeft className="w-4 h-4" /> Voltar para o painel
        </Link>
      </div>
    );
  }

  const resolvedCount = inspection.items?.filter((i: any) => i.concluido).length || 0;
  const totalCount = inspection.items?.length || 0;
  const progress = Math.round((resolvedCount / totalCount) * 100);

  return (
    <div className="space-y-6 max-w-5xl mx-auto py-8 pb-32 animate-in fade-in slide-in-from-bottom-2 duration-500">
      {/* Navigation & Actions */}
      <div className="flex items-center justify-between px-2 md:px-0">
        <Link href="/escolas" className="group flex items-center gap-2 text-slate-500 hover:text-brand-navy transition-all">
          <div className="p-1.5 bg-white rounded-sm border border-slate-200 shadow-sm transition-all">
            <ChevronLeft className="w-4 h-4" />
          </div>
          <span className="text-[10px] font-black uppercase tracking-widest">Painel Gerencial</span>
        </Link>
        <div className="flex items-center gap-2">
          <button 
            onClick={async () => {
              toast.loading('Preparando laudo técnico...', { id: 'pdf-gen' });
              await generateSchoolInspectionPDF(inspection);
              toast.success('Laudo gerado!', { id: 'pdf-gen' });
            }}
            className="flex items-center gap-2 px-4 py-2 bg-brand-navy text-white rounded-sm font-black text-[10px] uppercase tracking-widest hover:bg-slate-900 transition-all shadow-sm border border-slate-800"
          >
            <Printer className="w-3.5 h-3.5" />
            Emitir Laudo Técnico
          </button>
        </div>
      </div>

      {/* Main Stats Card */}
      <div className="bg-white rounded-sm border border-slate-200 overflow-hidden shadow-sm">
        <div className="p-5 md:p-6 space-y-6">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
             <div className="space-y-4">
                <div className="flex items-center gap-3">
                   {inspection.status === 'concluido' ? (
                     <span className="px-2 py-0.5 bg-emerald-50 text-emerald-600 text-[9px] font-black rounded-sm uppercase tracking-wider border border-emerald-100 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3 h-3" /> Certificado
                     </span>
                   ) : (
                     <span className="px-2 py-0.5 bg-brand-gold/10 text-brand-gold text-[9px] font-black rounded-sm uppercase tracking-wider border border-brand-gold/20 flex items-center gap-1.5 animate-pulse">
                        <Clock className="w-3 h-3" /> {inspection.status === 'resolvido' ? 'Em Auditoria' : 'Em Campo'}
                     </span>
                   )}
                </div>
                
                <div className="space-y-1">
                   <h1 className="text-lg font-black text-slate-900 tracking-tight uppercase leading-none">
                      {inspection.escola_nome}
                   </h1>
                   <div className="flex flex-wrap items-center gap-4 text-slate-400 font-black text-[9px] uppercase tracking-[0.2em] mt-2">
                      <div className="flex items-center gap-2 bg-slate-50 px-2 py-1 border border-slate-100 rounded-sm">
                         <Hash className="w-3 h-3 text-brand-green" /> {inspection.num_inspeccao}
                      </div>
                      <div className="flex items-center gap-2 bg-slate-50 px-2 py-1 border border-slate-100 rounded-sm">
                         <Calendar className="w-3 h-3 text-brand-gold" /> {new Date(inspection.data_inspecao).toLocaleDateString()}
                      </div>
                   </div>
                </div>
             </div>
 
             <div className="bg-slate-50 border border-slate-100 p-4 rounded-sm min-w-[300px] space-y-4 shadow-inner">
                <div className="flex items-center justify-between border-b border-slate-200/50 pb-2">
                   <div className="flex items-center gap-2">
                     <div className="w-1.5 h-1.5 rounded-full bg-brand-gold animate-pulse" />
                     <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Interface SAP ID</span>
                   </div>
                   {!isEditingSap && (
                     <button 
                       onClick={() => setIsEditingSap(true)} 
                       className="text-[9px] font-bold text-brand-navy uppercase tracking-widest px-2 py-1 bg-white border border-slate-200 rounded-sm shadow-sm active:scale-95 transition-all"
                     >
                       Vincular
                     </button>
                   )}
                </div>
                
                {isEditingSap ? (
                   <div className="space-y-2">
                     <input 
                       type="text" 
                       value={sapId} 
                       onChange={(e) => setSapId(e.target.value)}
                       className="w-full bg-white border border-slate-200 rounded-sm px-3 py-2 text-[11px] font-black text-slate-800 outline-none focus:border-brand-gold/50 transition-all placeholder:text-slate-300 uppercase tracking-widest"
                       placeholder="ID SAP..."
                       autoFocus
                     />
                     <div className="flex items-center gap-1">
                        <button onClick={handleUpdateSap} className="flex-1 bg-brand-navy text-white py-1.5 rounded-sm text-[9px] font-black uppercase tracking-widest hover:bg-black transition-all">Salvar</button>
                        <button onClick={() => setIsEditingSap(false)} className="px-2 py-1.5 bg-slate-200 text-slate-600 rounded-sm hover:bg-slate-300 transition-colors"><X className="w-3.5 h-3.5" /></button>
                     </div>
                   </div>
                ) : (
                  <div className="flex items-center gap-4 bg-white/50 p-2 rounded-sm border border-slate-100">
                     <div className="w-10 h-10 bg-slate-100 rounded-sm flex items-center justify-center text-slate-400 border border-slate-200 shadow-inner">
                        <FileText className="w-5 h-5" />
                     </div>
                     <div className="flex flex-col">
                        <span className={`text-[11px] font-black tracking-widest uppercase ${sapId ? 'text-slate-900' : 'text-slate-300 italic'}`}>
                           {sapId || 'Não Sincronizado'}
                        </span>
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] mt-0.5">Reference ID</span>
                     </div>
                  </div>
                )}
             </div>
          </div>
 
          <div className="pt-5 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-6">
             <div className="space-y-2">
                <div className="flex items-center justify-between text-[9px] font-black text-slate-400 uppercase tracking-widest">
                   <div className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                      Status de Conformidade
                   </div>
                   <span className="text-slate-900 font-bold">{resolvedCount} / {totalCount} AMBIENTES</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-sm overflow-hidden">
                   <div 
                    className="h-full bg-emerald-500 transition-all duration-700 ease-out" 
                    style={{ width: `${progress}%` }} 
                   />
                </div>
             </div>
             <div className="flex items-center gap-6 bg-slate-50 p-3 border border-slate-100 rounded-sm">
                <div className="space-y-0.5">
                   <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Auditor SST</p>
                   <p className="text-[10px] font-black text-slate-700 uppercase">{inspection.fiscal_nome || 'Augusto'}</p>
                </div>
                <div className="space-y-0.5 ml-auto text-right">
                   <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Validade do Laudo</p>
                   <p className="text-[10px] font-black text-slate-700 uppercase tracking-tighter">Outubro / 2026</p>
                </div>
             </div>
          </div>
        </div>
      </div>

      {/* Items Section */}
      <div className="space-y-4">
         <div className="flex items-center justify-between px-1">
            <h3 className="text-[11px] font-black text-slate-500 uppercase tracking-[0.2em]">Painel de Evidências por Ambiente</h3>
         </div>

         <div className="grid grid-cols-1 gap-6">
            {inspection.items?.map((item: any) => (
              <ResolutionCard key={item.id} item={item} refetch={refetch} />
            ))}
         </div>
      </div>

      {/* Footer Audit Message */}
      <div className="bg-brand-navy p-5 rounded-sm flex items-center gap-5 shadow-sm border border-slate-800 overflow-hidden">
         <div className="p-3 bg-white/5 rounded-sm text-brand-gold border border-white/10 shrink-0">
            <AlertCircle className="w-5 h-5" />
         </div>
         <div className="space-y-1">
            <h4 className="text-white text-[12px] font-black uppercase tracking-widest leading-none">Integridade de Dados As-Built</h4>
            <p className="text-slate-400 text-[9px] font-bold uppercase tracking-widest opacity-80 leading-tight">Registros protegidos por RLS e carimbo de auditoria permanente.</p>
         </div>
      </div>
    </div>
  );
}

function ResolutionCard({ item, refetch }: { item: any; refetch: () => void }) {
  const resolveMutation = useResolveSchoolItem();
  const [isResolving, setIsResolving] = useState(false);
  const [solucao, setSolucao] = useState('');
  const [fotosDepois, setFotosDepois] = useState<ISchoolEvidence[]>([]);
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAddPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result as string;
      setFotosDepois(prev => [...prev, { url: base64, local: '', comentario: '' }]);
    };
    reader.readAsDataURL(file);
  };

  const updatePhotoDetail = (idx: number, field: 'local' | 'comentario', value: string) => {
    setFotosDepois(prev => prev.map((item, i) => i === idx ? { ...item, [field]: value } : item));
  };

  const removePhoto = (idx: number) => {
    setFotosDepois(prev => prev.filter((_, i) => i !== idx));
  };

  const handleResolve = async () => {
    if (!solucao || fotosDepois.length === 0) {
      toast.error('Informe a solução e envie ao menos uma foto.');
      return;
    }
    if (fotosDepois.some(ev => !ev.local || !ev.comentario)) {
      toast.error('Preencha os detalhes técnicos de todas as fotos.');
      return;
    }

    setIsSubmitting(true);
    try {
      const uploadedEvidences: ISchoolEvidence[] = [];
      for (const ev of fotosDepois) {
        if (ev.url.startsWith('data:image')) {
          const res = await uploadImage(ev.url, 'checklists', 'escolas/resolucoes');
          if (!res.success) throw new Error(res.error);
          uploadedEvidences.push({ ...ev, url: res.url });
        } else {
          uploadedEvidences.push(ev);
        }
      }

      await resolveMutation.mutateAsync({
        itemId: item.id,
        data: { descricao_solucao: solucao, fotos_depois: uploadedEvidences }
      });
      toast.success('Ambiente resolvido!');
      setIsResolving(false);
      refetch();
    } catch (err: any) {
      console.error('Erro na resolução:', err);
      toast.error('Falha ao salvar resolução: ' + (err.message || 'Erro desconhecido'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={`bg-white rounded-sm border border-slate-200 overflow-hidden transition-all duration-300 ${item.concluido ? 'border-emerald-200 shadow-sm' : 'hover:shadow-md'}`}>
       {/* Card Header */}
       <div className={`px-4 py-2 flex items-center justify-between border-b ${item.concluido ? 'bg-emerald-50/10 border-emerald-100' : 'bg-slate-50/50 border-slate-100'}`}>
          <div className="flex items-center gap-3">
             <div className={`px-2 py-0.5 rounded-sm text-[8px] font-black tracking-widest uppercase ${item.concluido ? 'bg-emerald-500 text-white' : 'bg-brand-navy text-white'}`}>
                {item.bloco}
             </div>
             <h4 className="text-[10px] font-black text-slate-800 uppercase tracking-widest">{item.local}</h4>
          </div>
          {item.concluido ? (
            <div className="px-2 py-0.5 bg-white border border-emerald-100 rounded-sm flex items-center gap-1.5 text-emerald-600 font-black text-[8px] uppercase tracking-widest">
               <CheckCircle2 className="w-3 h-3" /> Certificado
            </div>
          ) : (
            <div className="px-2 py-0.5 bg-white border border-slate-200 rounded-sm flex items-center gap-1.5 text-slate-400 font-black text-[8px] uppercase tracking-widest">
               <Clock className="w-3 h-3 text-brand-gold" /> Em Aberto
            </div>
          )}
       </div>

       <div className="p-4 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-b border-slate-100 pb-6">
             <div className="space-y-3">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">Laudo da Anomalia</p>
                <div className="p-3 bg-rose-50/30 rounded-sm border border-rose-100/50 text-[11px] font-medium text-slate-700 leading-relaxed uppercase tracking-tight">
                   {item.descricao_problema}
                </div>
             </div>

             <div className="space-y-3">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">Registro Inicial (As-Found)</p>
                <div className="flex flex-col gap-2">
                   {item.fotos_antes?.map((ev: any, i: number) => {
                     const url = typeof ev === 'object' ? ev.url : ev;
                     const loc = typeof ev === 'object' ? ev.local : 'Registro Geral';
                     return (
                       <div key={i} className="flex gap-3 bg-slate-50 p-2 rounded-sm border border-slate-100 group">
                          <div className="w-16 h-16 rounded-sm border border-slate-200 overflow-hidden shrink-0 cursor-pointer shadow-inner" onClick={() => setPreviewPhoto(url)}>
                             <img src={url} alt="Antes" className="w-full h-full object-cover" />
                          </div>
                          <div className="flex flex-col justify-center gap-0.5">
                             <div className="flex items-center gap-1.5 text-[9px] font-black text-slate-800 uppercase tracking-widest">
                                <MapPin className="w-3 h-3 text-brand-gold" /> {loc}
                             </div>
                             {ev.comentario && <p className="text-[10px] text-slate-500 uppercase font-bold tracking-tight mt-1 opacity-70">"{ev.comentario}"</p>}
                          </div>
                       </div>
                     );
                   })}
                </div>
             </div>
          </div>

          <div className="space-y-6">
             {item.concluido ? (
               <div className="animate-in slide-in-from-right-2 duration-300 space-y-6">
                  <div className="space-y-3">
                     <p className="text-[9px] font-black text-emerald-600 uppercase tracking-[0.2em]">Memória de Execução (As-Built)</p>
                     <div className="p-4 bg-emerald-50/20 rounded-sm border border-emerald-100 text-[11px] font-bold text-slate-800 leading-relaxed uppercase tracking-tight border-l-4 border-l-emerald-500">
                        {item.descricao_solucao}
                     </div>
                  </div>

                  <div className="space-y-3">
                     <p className="text-[9px] font-black text-emerald-600 uppercase tracking-[0.2em]">Controle de Qualidade Fotográfico</p>
                     <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {item.fotos_depois?.map((ev: any, i: number) => (
                           <div key={i} className="bg-white rounded-sm border border-slate-200 overflow-hidden flex flex-col group transition-all">
                              <div className="px-2 py-1.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                                 <span className="text-[8px] font-black text-slate-800 uppercase tracking-widest">{ev.local || 'Registro'}</span>
                                 <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                              </div>
                              <div className="aspect-video relative cursor-pointer" onClick={() => setPreviewPhoto(ev.url)}>
                                 <img src={ev.url} alt="Depois" className="w-full h-full object-cover" />
                              </div>
                              {ev.comentario && (
                                <div className="p-2 bg-white text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none border-t border-slate-50">
                                   {ev.comentario}
                                </div>
                              )}
                           </div>
                        ))}
                     </div>
                  </div>
               </div>
             ) : (
                <div className="p-4 bg-slate-50/80 rounded-sm border border-slate-200">
                   {!isResolving ? (
                     <div className="flex flex-col items-center py-6 space-y-3 text-center">
                        <div className="w-10 h-10 bg-white rounded-sm flex items-center justify-center text-slate-300 shadow-inner border border-slate-100">
                           <Plus className="w-5 h-5" />
                        </div>
                        <div className="space-y-1">
                           <p className="text-[11px] font-black text-slate-800 uppercase tracking-widest">Aguardando Execução Técnica</p>
                           <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">A resolução exige evidência fotográfica estruturada.</p>
                        </div>
                        <button onClick={() => setIsResolving(true)} className="px-6 py-2 bg-brand-navy text-white rounded-sm font-black text-[9px] uppercase tracking-widest hover:bg-black transition-all shadow-sm">Iniciar Chamado</button>
                     </div>
                   ) : (
                     <div className="space-y-4 animate-in fade-in zoom-in-95 duration-200">
                        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                           <p className="text-[9px] font-black text-brand-navy uppercase tracking-widest">Relatório de Solução</p>
                           <button onClick={() => setIsResolving(false)} className="text-[8px] font-black text-rose-500 uppercase tracking-widest border border-rose-100 px-2 py-0.5 rounded-sm bg-white">Abandonar</button>
                        </div>
                        <textarea 
                          value={solucao}
                          onChange={(e) => setSolucao(e.target.value)}
                          placeholder="DESCREVA A SOLUÇÃO TÉCNICA EXECUTADA..."
                          className="w-full bg-white border border-slate-200 rounded-sm p-3 text-[11px] font-black text-slate-800 outline-none focus:border-brand-gold/50 h-28 resize-none shadow-inner placeholder:text-slate-300 uppercase tracking-tight"
                        />
                        
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                           {fotosDepois.map((ev, i) => (
                              <div key={i} className="bg-white rounded-sm border border-slate-200 overflow-hidden shadow-sm">
                                 <div className="px-2 py-1.5 border-b border-slate-100 bg-slate-50 flex items-center gap-2">
                                    <MapPin className="w-3 h-3 text-brand-gold" />
                                    <input value={ev.local} onChange={e => updatePhotoDetail(i, 'local', e.target.value)} placeholder="LOCAL..." className="flex-1 bg-transparent border-none text-[9px] font-black text-slate-800 outline-none uppercase tracking-widest" />
                                    <button onClick={() => removePhoto(i)} className="text-rose-300 hover:text-rose-500 p-1"><X className="w-3.5 h-3.5" /></button>
                                 </div>
                                 <div className="aspect-video relative shadow-inner"><img src={ev.url} className="w-full h-full object-cover" /></div>
                                 <textarea value={ev.comentario} onChange={e => updatePhotoDetail(i, 'comentario', e.target.value)} placeholder="COMENTÁRIO TÉCNICO..." className="w-full bg-white border-none p-2 text-[10px] font-medium h-16 uppercase tracking-tight" />
                              </div>
                           ))}
                           <label className="aspect-video bg-white border border-dashed border-slate-300 rounded-sm flex flex-col items-center justify-center cursor-pointer hover:border-brand-green hover:bg-emerald-50/10 group transition-all shadow-inner">
                              <Camera className="w-5 h-5 text-slate-200 group-hover:text-brand-green mb-2" />
                              <span className="text-[9px] font-black text-slate-400 group-hover:text-brand-green uppercase tracking-widest">Adicionar Captura</span>
                              <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handleAddPhoto} />
                           </label>
                        </div>

                        <button 
                          onClick={handleResolve}
                          disabled={isSubmitting}
                          className="w-full bg-brand-navy text-white py-3 rounded-sm font-black text-[10px] uppercase tracking-[0.2em] shadow-lg active:scale-95 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
                        >
                          {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                          Protocolar Encerramento
                        </button>
                     </div>
                   )}
                </div>
             )}
          </div>
       </div>
       
       {/* Modal de preview interno ao card para contexto ou global se preferir */}
       {previewPhoto && (
        <div className="fixed inset-0 z-[200] bg-black/95 flex items-center justify-center p-4" onClick={() => setPreviewPhoto(null)}>
          <button className="absolute top-6 right-6 text-white/50 hover:text-white" onClick={() => setPreviewPhoto(null)}>
            <X className="w-8 h-8" />
          </button>
          <img src={previewPhoto} alt="Review" className="max-w-full max-h-full rounded-sm shadow-2xl border border-white/10" />
        </div>
       )}
    </div>
  );
}
