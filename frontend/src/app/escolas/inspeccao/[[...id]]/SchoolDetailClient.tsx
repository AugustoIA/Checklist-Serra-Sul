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
  Loader2
} from 'lucide-react';
import { useSchoolInspection, useResolveSchoolItem, useUpdateSchoolSapId } from '@/hooks/useSchools';
import Link from 'next/link';
import { Skeleton } from '@/components/ui/Skeleton';
import { toast } from 'sonner';
import { generateSchoolInspectionPDF } from '@/lib/utils/school-pdf';
import { uploadImage } from '@/app/actions/storage.actions';
import { ISchoolEvidence } from '@/types/database.types';
import { MapPin, Eye } from 'lucide-react';

export default function SchoolDetailClient() {
  const params = useParams();
  
  // No Next.js com [[...id]], o parâmetro 'id' retorna como array.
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
        <Skeleton className="h-8 w-40 mb-4" />
        <Skeleton className="h-40 w-full rounded-3xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
           <Skeleton className="h-64 w-full rounded-3xl" />
           <Skeleton className="h-64 w-full rounded-3xl" />
        </div>
      </div>
    );
  }

  if (error || !inspection) {
    return (
      <div className="max-w-xl mx-auto py-20 text-center">
        <AlertCircle className="w-16 h-16 text-rose-500 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-slate-800">Inspeção não encontrada</h2>
        <p className="text-slate-500 mt-2">O registro que você procura pode ter sido removido ou o ID está incorreto.</p>
        <Link href="/escolas" className="inline-flex items-center gap-2 mt-6 text-brand-green font-bold hover:underline">
          <ChevronLeft className="w-4 h-4" /> Voltar para a lista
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
      <div className="flex items-center justify-between">
        <Link href="/escolas" className="group flex items-center gap-2 text-slate-500 hover:text-brand-green transition-all">
          <div className="p-2 bg-white rounded-full border border-slate-200 shadow-sm group-hover:border-brand-green/30 group-hover:bg-brand-green/5 transition-all">
            <ChevronLeft className="w-4 h-4" />
          </div>
          <span className="text-xs font-bold uppercase tracking-widest">Lista de Inspeções</span>
        </Link>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => generateSchoolInspectionPDF(inspection)}
            className="flex items-center gap-2 px-5 py-2.5 bg-brand-gold text-brand-dark rounded-xl font-bold text-[10px] uppercase tracking-wider hover:bg-yellow-500 transition-all shadow-lg shadow-brand-gold/20 border-none"
          >
            <FileText className="w-3.5 h-3.5" />
            Exportar PDF
          </button>
        </div>
      </div>

      {/* Main Stats Card - iOS Inset Group Style */}
      <div className="bg-white rounded-[24px] border border-slate-100 overflow-hidden">
        <div className="p-6 md:p-8 space-y-8">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-8">
             <div className="space-y-4">
                <div className="flex items-center gap-3">
                   {inspection.status === 'concluido' ? (
                     <span className="px-3 py-1 bg-emerald-50 text-emerald-600 text-[10px] font-bold rounded-lg uppercase tracking-wider border border-emerald-100 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3 h-3" /> Concluído
                     </span>
                   ) : (
                     <span className="px-3 py-1 bg-amber-50 text-amber-600 text-[10px] font-bold rounded-lg uppercase tracking-wider border border-amber-100 flex items-center gap-1.5 animate-pulse">
                        <Clock className="w-3 h-3" /> {inspection.status === 'resolvido' ? 'Aguardando Aceite' : 'Pendente'}
                     </span>
                   )}
                </div>
                
                <div className="space-y-1">
                   <h1 className="text-xl font-bold text-slate-900 tracking-tight leading-tight">
                      {inspection.escola_nome}
                   </h1>
                   <div className="flex flex-wrap items-center gap-4 text-slate-500 font-bold text-[10px] uppercase tracking-widest">
                      <div className="flex items-center gap-1.5 px-2 py-0.5 bg-slate-100 rounded-md">
                         <Hash className="w-3 h-3 text-slate-400" /> {inspection.num_inspeccao}
                      </div>
                      <div className="flex items-center gap-1.5 px-2 py-0.5 bg-slate-100 rounded-md">
                         <Calendar className="w-3 h-3 text-slate-400" /> {new Date(inspection.data_inspecao).toLocaleDateString()}
                      </div>
                   </div>
                </div>
             </div>
 
             <div className="bg-slate-50/80 p-5 rounded-2xl border border-slate-100 min-w-[320px] space-y-4">
                <div className="flex items-center justify-between">
                   <div className="flex items-center gap-2">
                     <div className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                     <span className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em]">Sincronização SAP</span>
                   </div>
                   {!isEditingSap && (
                     <button 
                       onClick={() => setIsEditingSap(true)} 
                       className="text-[10px] font-bold text-[#007AFF] uppercase tracking-wider px-3 py-1 bg-white border border-slate-100 rounded-lg shadow-sm active:scale-95 transition-all"
                     >
                       Editar
                     </button>
                   )}
                </div>
                
                {isEditingSap ? (
                   <div className="space-y-3">
                     <input 
                       type="text" 
                       value={sapId} 
                       onChange={(e) => setSapId(e.target.value)}
                       className="w-full bg-white border border-slate-200 rounded-lg px-4 py-3 text-sm font-bold text-slate-800 outline-none focus:ring-4 focus:ring-brand-gold/10 transition-all"
                       placeholder="ID SAP de Ordem de Serviço..."
                       autoFocus
                     />
                     <div className="flex items-center gap-2">
                        <button onClick={handleUpdateSap} className="flex-1 bg-brand-dark text-white py-2.5 rounded-lg text-[10px] font-bold uppercase tracking-widest hover:bg-black transition-all shadow-md">Confirmar</button>
                        <button onClick={() => setIsEditingSap(false)} className="px-3 py-2.5 bg-slate-200 text-slate-600 rounded-lg hover:bg-slate-300 transition-colors"><X className="w-4 h-4" /></button>
                     </div>
                   </div>
                ) : (
                  <div className="flex items-center gap-4">
                     <div className="w-11 h-11 bg-white rounded-xl flex items-center justify-center text-slate-300 border border-slate-100 shadow-sm relative">
                        <FileText className="w-5 h-5" />
                        {sapId && <div className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-[#34C759] rounded-full border-2 border-white" />}
                     </div>
                     <div className="flex flex-col">
                        <span className={`text-[12px] font-bold tracking-tight ${sapId ? 'text-slate-900' : 'text-slate-300 italic'}`}>
                           {sapId || 'Aguardando Vínculo'}
                        </span>
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Ordem de Serviço</span>
                     </div>
                  </div>
                )}
             </div>
          </div>
 
          <div className="pt-6 border-t border-slate-50 grid grid-cols-1 md:grid-cols-2 gap-8">
             <div className="space-y-3">
                <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                   <div className="flex items-center gap-2">
                      <div className="w-1 h-1 rounded-full bg-emerald-500" />
                      Status de Entrega
                   </div>
                   <span className="text-slate-900">{resolvedCount} <span className="text-slate-300">/</span> {totalCount}</span>
                </div>
                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                   <div 
                    className="h-full bg-[#34C759] transition-all duration-700 ease-out" 
                    style={{ width: `${progress}%` }} 
                   />
                </div>
             </div>
             <div className="flex items-center gap-8 bg-slate-50/50 p-4 rounded-xl border border-slate-100/30">
                <div className="space-y-0.5">
                   <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Responsável</p>
                   <p className="text-[12px] font-bold text-slate-800">{inspection.responsavel_nome || 'Augusto'}</p>
                </div>
                <div className="space-y-0.5 ml-auto text-right">
                   <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Deadline</p>
                   <p className="text-[13px] font-bold text-slate-800">Out/2026</p>
                </div>
             </div>
          </div>
        </div>
      </div>

      {/* Items Section - iOS Table Style Title */}
      <div className="space-y-6">
         <div className="flex items-center justify-between px-2">
            <h3 className="text-lg font-bold text-slate-900 tracking-tight">Relatório Fotográfico</h3>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{totalCount} AMBIENTES</span>
         </div>

         <div className="grid grid-cols-1 gap-6">
            {inspection.items?.map((item: any) => (
              <ResolutionCard key={item.id} item={item} refetch={refetch} />
            ))}
         </div>
      </div>

      {/* Footer Audit Message */}
      <div className="bg-brand-dark p-6 rounded-2xl flex items-center gap-6 shadow-xl relative overflow-hidden">
         <div className="relative z-10 p-4 bg-white/10 rounded-xl text-brand-gold border border-white/10">
            <AlertCircle className="w-6 h-6" />
         </div>
         <div className="relative z-10 space-y-0.5">
            <h4 className="text-white text-lg font-bold tracking-tight">Rastreabilidade Total</h4>
            <p className="text-slate-400 text-[11px] font-medium opacity-80">Cada alteração neste registro é carimbada com data e usuário. A resolução exige evidência fotográfica obrigatória.</p>
         </div>
         <div className="absolute top-0 right-0 w-64 h-64 bg-brand-gold/10 blur-[100px] rounded-full -mr-32 -mt-20 opacity-30" />
      </div>
    </div>
  );
}

// Subcomponente de Resolução (Nativo iOS Style)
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
      toast.error('Falha ao salvar resolução.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={`bg-white rounded-[24px] border border-slate-100 overflow-hidden transition-all duration-300 ${item.concluido ? 'ring-1 ring-emerald-100 shadow-sm' : 'hover:shadow-xl hover:shadow-slate-200/40'}`}>
       {/* Card Header */}
       <div className={`px-6 py-4 flex items-center justify-between ${item.concluido ? 'bg-emerald-50/20' : 'bg-slate-50/40'}`}>
          <div className="flex items-center gap-4">
             <div className={`px-2 py-1 rounded-md text-[9px] font-bold tracking-widest uppercase ${item.concluido ? 'bg-emerald-500 text-white' : 'bg-slate-800 text-white'}`}>
                {item.bloco}
             </div>
             <h4 className="text-[12px] font-bold text-slate-800 tracking-tight">{item.local}</h4>
          </div>
          {item.concluido ? (
            <div className="px-3 py-1 bg-white rounded-full border border-emerald-100 flex items-center gap-1.5 text-emerald-600 font-bold text-[10px] uppercase tracking-wider">
               <CheckCircle2 className="w-3 h-3" /> Concluído
            </div>
          ) : (
            <div className="px-3 py-1 bg-white rounded-full border border-slate-100 flex items-center gap-1.5 text-slate-500 font-bold text-[10px] uppercase tracking-wider">
               <Clock className="w-3 h-3 text-amber-500" /> Pendente
            </div>
          )}
       </div>

       <div className="p-6 space-y-8">
          {/* IDENTIFICAÇÃO DO PROBLEMA */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 border-b border-slate-50 pb-8">
             <div className="space-y-4">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Diagnóstico Técnico</p>
                <div className="p-4 bg-slate-50/50 rounded-2xl border border-slate-100/50 text-sm font-medium text-slate-700 leading-relaxed italic">
                   "{item.descricao_problema}"
                </div>
             </div>

             <div className="space-y-4">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Evidência de Campo (Original)</p>
                <div className="flex flex-col gap-4">
                   {item.fotos_antes?.map((ev: any, i: number) => {
                     const url = typeof ev === 'object' ? ev.url : ev;
                     const loc = typeof ev === 'object' ? ev.local : 'Registro Geral';
                     return (
                       <div key={i} className="flex gap-4 group">
                          <div className="w-20 h-20 rounded-2xl border border-slate-100 overflow-hidden flex-shrink-0 cursor-pointer shadow-sm" onClick={() => setPreviewPhoto(url)}>
                             <img src={url} alt="Antes" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                          </div>
                          <div className="flex flex-col justify-center gap-1">
                             <div className="flex items-center gap-2 text-[10px] font-bold text-slate-900 uppercase">
                                <MapPin className="w-3 h-3 text-[#007AFF]" /> {loc}
                             </div>
                             {ev.comentario && <p className="text-[11px] text-slate-500 italic leading-snug">{ev.comentario}</p>}
                          </div>
                       </div>
                     );
                   })}
                </div>
             </div>
          </div>

          {/* RESOLUÇÃO */}
          <div className="space-y-6">
             {item.concluido ? (
               <div className="animate-in slide-in-from-right-4 duration-500 space-y-8">
                  <div className="space-y-4">
                     <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">Relatório de Solução</p>
                     <div className="p-5 bg-emerald-50/30 rounded-2xl border border-emerald-100/50 text-sm font-bold text-slate-700 leading-relaxed italic border-l-4 border-l-emerald-500">
                        "{item.descricao_solucao}"
                     </div>
                  </div>

                  <div className="space-y-4">
                     <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">Evidências de Entrega</p>
                     <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {item.fotos_depois?.map((ev: any, i: number) => (
                           <div key={i} className="bg-white rounded-2xl border border-emerald-100 overflow-hidden flex flex-col group transition-all hover:shadow-lg">
                              <div className="px-3 py-2 bg-emerald-50/50 border-b border-emerald-100 flex items-center justify-between">
                                 <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-tight">{ev.local || 'Registro'}</span>
                                 <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                              </div>
                              <div className="aspect-video relative cursor-pointer" onClick={() => setPreviewPhoto(ev.url)}>
                                 <img src={ev.url} alt="Depois" className="w-full h-full object-cover" />
                                 <div className="absolute inset-0 bg-emerald-500/0 group-hover:bg-emerald-500/10 transition-colors flex items-center justify-center">
                                    <Eye className="w-5 h-5 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                                 </div>
                              </div>
                              {ev.comentario && (
                                <div className="p-3 bg-white text-[10px] font-medium text-slate-500 italic leading-snug border-t border-emerald-50">
                                   "{ev.comentario}"
                                </div>
                              )}
                           </div>
                        ))}
                     </div>
                  </div>
               </div>
             ) : (
               <div className="p-6 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                  {!isResolving ? (
                    <div className="flex flex-col items-center py-6 space-y-4 text-center">
                       <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-slate-300 shadow-sm border border-slate-100">
                          <Plus className="w-6 h-6" />
                       </div>
                       <div className="space-y-1">
                          <p className="text-sm font-bold text-slate-800">Aguardando Execução</p>
                          <p className="text-[11px] text-slate-400">A resolução exige descrição técnica e fotos.</p>
                       </div>
                       <button onClick={() => setIsResolving(true)} className="px-6 py-2.5 bg-[#007AFF] text-white rounded-lg font-bold text-[11px] uppercase tracking-wider hover:bg-blue-600 active:scale-95 transition-all shadow-md">Iniciar Resolução</button>
                    </div>
                  ) : (
                    <div className="space-y-6 animate-in fade-in zoom-in-95 duration-200">
                       <div className="flex items-center justify-between">
                          <p className="text-[10px] font-bold text-[#007AFF] uppercase tracking-widest">Registro de Reparo</p>
                          <button onClick={() => setIsResolving(false)} className="text-[10px] font-bold text-slate-400 uppercase">Voltar</button>
                       </div>
                       <textarea 
                         value={solucao}
                         onChange={(e) => setSolucao(e.target.value)}
                         placeholder="O que foi executado para solucionar o problema?"
                         className="w-full bg-white border border-slate-100 rounded-2xl p-4 text-sm font-bold text-slate-800 outline-none focus:ring-4 focus:ring-blue-100 h-28 resize-none"
                       />
                       
                       <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {fotosDepois.map((ev, i) => (
                             <div key={i} className="bg-white rounded-2xl border border-blue-200 overflow-hidden shadow-sm">
                                <div className="p-2 border-b border-blue-50 flex items-center gap-2">
                                   <MapPin className="w-3 h-3 text-blue-500" />
                                   <input value={ev.local} onChange={e => updatePhotoDetail(i, 'local', e.target.value)} placeholder="Local..." className="flex-1 bg-transparent border-none text-[10px] font-bold text-blue-900 outline-none" />
                                   <button onClick={() => removePhoto(i)} className="text-rose-500 p-1"><X className="w-3 h-3" /></button>
                                </div>
                                <div className="aspect-video relative"><img src={ev.url} className="w-full h-full object-cover" /></div>
                                <textarea value={ev.comentario} onChange={e => updatePhotoDetail(i, 'comentario', e.target.value)} placeholder="Comentário..." className="w-full bg-slate-50 border-none p-2 text-[10px] font-medium h-12" />
                             </div>
                          ))}
                          <label className="aspect-video bg-white border-2 border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center cursor-pointer hover:border-blue-400 hover:bg-blue-50/30 group transition-all">
                             <Camera className="w-6 h-6 text-slate-300 group-hover:text-blue-500 mb-2" />
                             <span className="text-[10px] font-bold text-slate-400 group-hover:text-blue-600 uppercase">Adicionar Evidência</span>
                             <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handleAddPhoto} />
                          </label>
                       </div>

                       <button 
                         onClick={handleResolve}
                         disabled={isSubmitting}
                         className="w-full bg-[#007AFF] text-white py-4 rounded-xl font-bold text-[12px] uppercase tracking-[0.1em] shadow-lg shadow-blue-500/20 active:scale-95 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
                       >
                         {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                         Finalizar Ambiente
                       </button>
                    </div>
                  )}
               </div>
             )}
          </div>
       </div>
    </div>
  );
}
