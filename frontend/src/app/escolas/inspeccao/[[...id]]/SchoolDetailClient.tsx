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

      {/* Main Stats Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden border-t-4 border-t-brand-green">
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
                   <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight leading-tight">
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
 
             {/* SAP INTEGRATION BLOCK - REFACTORED */}
             <div className="bg-slate-50/50 p-6 rounded-xl border border-slate-100 min-w-[300px] space-y-4">
                <div className="flex items-center justify-between">
                   <div className="flex items-center gap-2">
                     <div className="w-5 h-5 rounded-full bg-brand-dark/10 flex items-center justify-center">
                        <div className="w-1.5 h-1.5 rounded-full bg-brand-dark" />
                     </div>
                     <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Integração SAP</span>
                   </div>
                   {!isEditingSap && (
                     <button onClick={() => setIsEditingSap(true)} className="text-[9px] font-bold text-brand-gold uppercase tracking-wider hover:underline px-2 py-1 bg-white border border-slate-200 rounded-md shadow-sm">Editar</button>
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
                     <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-slate-400 border border-slate-200 shadow-sm relative">
                        <FileText className="w-6 h-6" />
                        <div className="absolute -top-1 -right-1 w-3 h-3 bg-brand-gold rounded-full border-2 border-slate-50" />
                     </div>
                     <div className="flex flex-col">
                        <span className={`text-[13px] font-bold uppercase tracking-tighter ${sapId ? 'text-slate-900' : 'text-slate-300'}`}>
                           {sapId || 'Aguardando Vínculo'}
                        </span>
                        <span className="text-[9px] font-medium text-slate-400">Ref: Auditoria de Manutenção</span>
                     </div>
                  </div>
                )}
             </div>
          </div>
 
          <div className="pt-8 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-10">
             <div className="space-y-4">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 uppercase tracking-widest">
                   <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-brand-green" />
                      Status de Entrega
                   </div>
                   <span className="text-slate-900">{resolvedCount} / {totalCount} <span className="text-slate-300 font-medium">Itens</span></span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                   <div 
                    className="h-full bg-brand-green transition-all duration-1000 relative" 
                    style={{ width: `${progress}%` }} 
                   >
                      <div className="absolute inset-0 bg-white/20 animate-pulse" />
                   </div>
                </div>
             </div>
             <div className="flex items-center gap-8 divide-x divide-slate-100 bg-slate-50/50 p-4 rounded-xl border border-slate-100/50">
                <div className="pl-0 space-y-1">
                   <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Auditor-Líder</p>
                   <p className="text-xs font-extrabold text-slate-800">{inspection.responsavel_nome || 'Augusto (Vale)'}</p>
                </div>
                <div className="pl-8 space-y-1">
                   <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Deadline Sistema</p>
                   <p className="text-xs font-extrabold text-slate-800">Setembro 2026</p>
                </div>
             </div>
          </div>
        </div>
      </div>

      {/* Items Section */}
      <div className="space-y-8">
         <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <h3 className="text-2xl font-black text-slate-900 tracking-tight">Ambientes Inspecionados</h3>
            <div className="flex items-center gap-2 text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] bg-white border border-slate-200 px-4 py-1.5 rounded-lg shadow-sm">
               Setorização por Bloco
            </div>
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

// Subcomponent para gerenciar a resolução de cada ambiente
function ResolutionCard({ item, refetch }: { item: any, refetch: () => void }) {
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
      setFotosDepois(prev => [...prev, {
        url: base64,
        local: '',
        comentario: ''
      }]);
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
      toast.error('Preencha a descrição e envie ao menos uma foto da solução.');
      return;
    }

    // Validação de campos das evidências
    const incompleteEvidences = fotosDepois.some(ev => !ev.local || !ev.comentario);
    if (incompleteEvidences) {
      toast.error('Preencha o local e comentário de todas as fotos de evidência.');
      return;
    }

    setIsSubmitting(true);
    try {
      // 1. Upload das fotos Base64 para o Supabase Storage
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

      // 2. Salvar a resolução com as evidências estruturadas
      await resolveMutation.mutateAsync({
        itemId: item.id,
        data: {
          descricao_solucao: solucao,
          fotos_depois: uploadedEvidences
        }
      });
      toast.success('Ambiente marcado como resolvido!');
      setIsResolving(false);
      refetch();
    } catch (err: any) {
      console.error('Erro ao salvar resolução:', err);
      toast.error(err.message || 'Erro ao salvar resolução.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={`bg-white rounded-2xl border overflow-hidden shadow-sm transition-all duration-300 ${item.concluido ? 'border-emerald-200' : 'border-slate-200 hover:shadow-md'}`}>
       {/* Card Top Label */}
       <div className={`px-6 py-3.5 flex items-center justify-between border-b ${item.concluido ? 'bg-emerald-50/50 border-emerald-100' : 'bg-slate-50 border-slate-100'}`}>
          <div className="flex items-center gap-3">
             <span className={`text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-md ${item.concluido ? 'bg-emerald-500 text-white shadow-sm' : 'bg-slate-800 text-white shadow-sm'}`}>
                {item.bloco}
             </span>
             <h4 className="text-[13px] font-extrabold text-slate-800 tracking-tight">{item.local}</h4>
          </div>
          {item.concluido ? (
            <div className="flex items-center gap-1.5 text-emerald-600 font-bold text-[10px] uppercase tracking-wider">
               <CheckCircle2 className="w-3.5 h-3.5" /> Concluído
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-slate-500 font-bold text-[10px] uppercase tracking-widest bg-white/60 px-2 py-0.5 rounded border border-slate-200">
               <Clock className="w-3 h-3 text-amber-500" /> Vence em {new Date(item.data_limite).toLocaleDateString()}
            </div>
          )}
       </div>

       <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-10">
          {/* PROBLEM SIDE */}
          <div className="space-y-6">
             <div className="space-y-2.5">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                   <AlertCircle className="w-3 h-3 text-rose-500" />
                   Problema Apresentado
                </p>
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 text-[13px] font-medium text-slate-700 leading-relaxed">
                   {item.descricao_problema}
                </div>
             </div>
             
             <div className="space-y-3">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">Evidência Original</p>
                <div className="flex flex-wrap gap-3">
                   {item.fotos_antes?.map((ev: any, i: number) => {
                     const isStructured = typeof ev === 'object' && ev !== null;
                     const url = isStructured ? ev.url : ev;
                     const local = isStructured ? ev.local : 'Registro Visual';
                     const comentario = isStructured ? ev.comentario : '';
 
                     return (
                       <div key={i} className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col group transition-all hover:border-slate-300 w-full sm:w-[calc(50%-6px)]">
                          <div className="px-3 py-1.5 bg-slate-50 border-b border-slate-100 flex items-center gap-2">
                             <MapPin className="w-2.5 h-2.5 text-brand-teal" />
                             <span className="text-[9px] font-black text-slate-600 truncate uppercase tracking-tighter">{local}</span>
                          </div>
                          <div className="aspect-video relative cursor-pointer overflow-hidden" onClick={() => setPreviewPhoto(url)}>
                             <img src={url} alt="Antes" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                          </div>
                          {comentario && (
                            <div className="p-2.5 bg-slate-50/50 text-[10px] font-medium text-slate-500 italic leading-tight border-t border-slate-100">
                               {comentario}
                            </div>
                          )}
                       </div>
                     );
                   })}
                </div>
             </div>
          </div>

          {/* RESOLUTION SIDE */}
          <div className="relative">
             <div className="absolute inset-y-0 -left-5 w-[1px] bg-slate-100 hidden lg:block" />
             
             {!item.concluido ? (
                <div className="space-y-6">
                   {!isResolving ? (
                     <div className="h-full flex flex-col items-center justify-center py-12 text-center space-y-5 bg-slate-50/30 rounded-xl border border-dashed border-slate-200">
                        <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center text-slate-200 border border-slate-100 shadow-sm">
                           <Clock className="w-8 h-8" />
                        </div>
                        <div className="space-y-1">
                           <p className="text-sm font-extrabold text-slate-800">Pendente de Resolução</p>
                           <p className="text-[11px] font-medium text-slate-400 max-w-[200px] mx-auto">Este item aguarda registro de reparo e evidência fotográfica.</p>
                        </div>
                        <button 
                          onClick={() => setIsResolving(true)}
                          className="px-8 py-3 bg-brand-green text-white rounded-xl font-black text-[10px] uppercase tracking-wider hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-500/10 active:scale-95"
                        >
                           Registrar Reparo
                        </button>
                     </div>
                   ) : (
                    <div className="space-y-6 animate-in fade-in zoom-in-95 duration-300">
                       <div className="flex items-center justify-between">
                          <p className="text-[10px] font-bold text-brand-green uppercase tracking-widest italic">Formulário de Solução</p>
                          <button onClick={() => setIsResolving(false)} className="text-[10px] font-bold text-slate-400 uppercase">Cancelar</button>
                       </div>
                       
                       <div className="space-y-2">
                          <textarea 
                            value={solucao}
                            onChange={(e) => setSolucao(e.target.value)}
                            placeholder="Descreva detalhadamente o que foi feito para resolver este problema..."
                            className="w-full bg-slate-50 border-none rounded-2xl py-4 px-4 text-sm font-bold text-slate-700 outline-none focus:ring-4 focus:ring-brand-green/10 resize-none h-32"
                          />
                       </div>

                       <div className="space-y-4">
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Fotos do Depois (Evidência de Reparo)</p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                             {fotosDepois.map((ev, i) => (
                               <div key={i} className="bg-white rounded-2xl border-2 border-brand-green shadow-sm overflow-hidden flex flex-col group animate-in zoom-in-95 duration-200">
                                  {/* Local */}
                                  <div className="px-3 py-2 bg-emerald-50 border-b border-emerald-100 flex items-center gap-2">
                                     <MapPin className="w-3 h-3 text-emerald-600" />
                                     <input 
                                       type="text" 
                                       value={ev.local}
                                       onChange={(e) => updatePhotoDetail(i, 'local', e.target.value)}
                                       placeholder="Identifique o local (ex: Piso)"
                                       className="bg-transparent border-none text-[10px] font-bold text-emerald-900 outline-none w-full placeholder:text-emerald-300"
                                     />
                                     <button onClick={() => removePhoto(i)} className="p-1 text-rose-400 hover:text-rose-600">
                                        <Trash2 className="w-3.5 h-3.5" />
                                     </button>
                                  </div>
                                  {/* Imagem */}
                                  <div className="aspect-video relative">
                                     <img src={ev.url} alt="Evidência Reparo" className="w-full h-full object-cover" />
                                  </div>
                                  {/* Comentário */}
                                  <div className="p-2 border-t border-slate-100">
                                     <textarea 
                                       value={ev.comentario}
                                       onChange={(e) => updatePhotoDetail(i, 'comentario', e.target.value)}
                                       placeholder="Comente detalhes do reparo..."
                                       className="w-full bg-slate-50 border-none rounded-xl py-2 px-3 text-[10px] font-medium text-slate-600 outline-none h-16 resize-none placeholder:text-slate-300"
                                     />
                                  </div>
                               </div>
                             ))}

                             <label className="aspect-video bg-emerald-50 border-2 border-dashed border-emerald-200 rounded-2xl flex flex-col items-center justify-center cursor-pointer hover:bg-emerald-100 group/cam transition-all">
                                <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm mb-2 group-hover/cam:scale-110 transition-transform">
                                   <Camera className="w-5 h-5 text-emerald-600" />
                                </div>
                                <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-widest">Adicionar Foto</span>
                                <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handleAddPhoto} />
                             </label>
                          </div>
                       </div>

                       <button 
                        onClick={handleResolve}
                        disabled={isSubmitting}
                        className="w-full bg-brand-green text-white py-4 rounded-2xl font-bold text-xs uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-xl flex items-center justify-center gap-3 disabled:opacity-50"
                       >
                          {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                          Salvar Resolução
                       </button>
                    </div>
                  )}
               </div>
             ) : (
               <div className="space-y-6 animate-in slide-in-from-right-4 duration-500">
                  <div className="space-y-2">
                     <p className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest italic">Solução Técnica Executada</p>
                     <div className="p-5 bg-emerald-50/50 rounded-2xl border border-emerald-100/50 text-sm font-bold text-slate-700 leading-relaxed italic">
                        "{item.descricao_solucao}"
                     </div>
                  </div>

                  <div className="space-y-4">
                     <p className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest italic">Evidências de Conclusão (Depois)</p>
                     <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {item.fotos_depois?.map((ev: any, i: number) => {
                           const isStructured = typeof ev === 'object' && ev !== null;
                           const url = isStructured ? ev.url : ev;
                           const local = isStructured ? ev.local : 'Registro de Reparo';
                           const comentario = isStructured ? ev.comentario : '';

                           return (
                             <div key={i} className="bg-emerald-50/30 rounded-2xl border border-emerald-100 overflow-hidden flex flex-col group transition-all hover:shadow-md">
                                <div className="px-3 py-1.5 bg-white/50 border-b border-emerald-100 flex items-center gap-2">
                                   <CheckCircle2 className="w-2.5 h-2.5 text-emerald-500" />
                                   <span className="text-[10px] font-bold text-emerald-800 truncate">{local}</span>
                                </div>
                                <div className="aspect-video relative cursor-pointer" onClick={() => setPreviewPhoto(url)}>
                                   <img src={url} alt="Depois" className="w-full h-full object-cover" />
                                   <div className="absolute inset-0 bg-emerald-500/0 group-hover:bg-emerald-500/5 transition-colors flex items-center justify-center">
                                      <Eye className="w-5 h-5 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                                   </div>
                                </div>
                                {comentario && (
                                  <div className="p-2.5 bg-white text-[10px] font-medium text-slate-500 italic leading-snug border-t border-emerald-50">
                                     "{comentario}"
                                  </div>
                                )}
                             </div>
                           );
                        })}
                     </div>
                  </div>
               </div>
             )}
          </div>
       </div>
    </div>
  );
}
