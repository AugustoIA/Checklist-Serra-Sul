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
        <h2 className="text-2xl font-black text-slate-800">Inspeção não encontrada</h2>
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
    <div className="space-y-8 max-w-5xl mx-auto py-10 pb-32 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Navigation & Actions */}
      <div className="flex items-center justify-between">
        <Link href="/escolas" className="flex items-center gap-2 text-slate-400 hover:text-slate-800 font-bold transition-all transition-colors">
          <ChevronLeft className="w-5 h-5" />
          Voltar para Lista
        </Link>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => generateSchoolInspectionPDF(inspection)}
            className="flex items-center gap-2 px-5 py-2.5 bg-brand-gold text-brand-dark rounded-2xl font-black text-xs uppercase tracking-tighter hover:bg-yellow-500 transition-all shadow-lg group border-none"
          >
            <FileText className="w-4 h-4 group-hover:scale-110 transition-transform" />
            Baixar Relatório (PDF)
          </button>
        </div>
      </div>

      {/* Main Stats Card */}
      <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden border-t-[8px] border-t-brand-green">
        <div className="p-8 space-y-8">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-8">
             <div className="space-y-3">
                <div className="flex items-center gap-3">
                   {inspection.status === 'concluido' ? (
                     <span className="px-3 py-1 bg-emerald-50 text-emerald-600 text-[10px] font-black rounded-full uppercase tracking-wider border border-emerald-100 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3 h-3" /> Concluído
                     </span>
                   ) : (
                     <span className="px-3 py-1 bg-amber-50 text-amber-600 text-[10px] font-black rounded-full uppercase tracking-wider border border-amber-100 flex items-center gap-1.5 animate-pulse">
                        <Clock className="w-3 h-3" /> {inspection.status === 'resolvido' ? 'Aguardando Aceite' : 'Pendente'}
                     </span>
                   )}
                </div>
                <h1 className="text-4xl font-black text-slate-800 tracking-tight italic flex items-center gap-3">
                   <School className="w-10 h-10 text-brand-gold" />
                   {inspection.escola_nome}
                </h1>
                <div className="flex flex-wrap items-center gap-6 text-slate-400 font-bold text-xs">
                   <div className="flex items-center gap-2">
                      <Hash className="w-4 h-4" /> {inspection.num_inspeccao}
                   </div>
                   <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4" /> {new Date(inspection.data_inspecao).toLocaleDateString()}
                   </div>
                </div>
             </div>

             <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100 min-w-[300px] flex flex-col gap-4">
                <div className="flex items-center justify-between">
                   <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Identificação SAP</span>
                   {!isEditingSap && (
                     <button onClick={() => setIsEditingSap(true)} className="text-[10px] font-black text-brand-gold uppercase hover:underline">Alterar</button>
                   )}
                </div>
                
                {isEditingSap ? (
                   <div className="flex flex-col gap-2">
                    <input 
                      type="text" 
                      value={sapId} 
                      onChange={(e) => setSapId(e.target.value)}
                      className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-brand-gold/20"
                      placeholder="Digite o ID SAP..."
                      autoFocus
                    />
                    <div className="flex items-center gap-2">
                       <button onClick={handleUpdateSap} className="flex-1 bg-brand-dark text-white py-2 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-black transition-all">Salvar</button>
                       <button onClick={() => setIsEditingSap(false)} className="px-3 py-2 bg-slate-200 text-slate-500 rounded-xl"><X className="w-4 h-4" /></button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                     <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-slate-300 border border-slate-100">
                        <FileText className="w-5 h-5" />
                     </div>
                     <span className={`text-xl font-black italic ${sapId ? 'text-slate-800' : 'text-slate-300'}`}>
                        {sapId || 'Não Vinculado'}
                     </span>
                  </div>
                )}
             </div>
          </div>

          <div className="pt-8 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-8">
             <div className="space-y-4">
                <div className="flex items-center justify-between text-[10px] font-black text-slate-400 uppercase tracking-widest">
                   <span>Progresso de Resolução</span>
                   <span>{resolvedCount} de {totalCount} Ambientes</span>
                </div>
                <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                   <div 
                    className="h-full bg-brand-green transition-all duration-1000" 
                    style={{ width: `${progress}%` }} 
                   />
                </div>
             </div>
             <div className="flex items-center gap-6 divide-x divide-slate-100">
                <div className="pl-0">
                   <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Responsável</p>
                   <p className="text-sm font-bold text-slate-800">Augusto (Auditoria)</p>
                </div>
                <div className="pl-6">
                   <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Vencimento Geral</p>
                   <p className="text-sm font-bold text-slate-800">Setembro 2026</p>
                </div>
             </div>
          </div>
        </div>
      </div>

      {/* Items Section */}
      <div className="space-y-6">
         <div className="flex items-center justify-between">
            <h3 className="text-2xl font-black text-slate-800 italic">Ambientes Inspecionados</h3>
            <div className="flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase tracking-widest bg-slate-100 px-4 py-2 rounded-full">
               Setorização por Bloco
            </div>
         </div>

         <div className="grid grid-cols-1 gap-8">
            {inspection.items?.map((item: any) => (
              <ResolutionCard key={item.id} item={item} refetch={refetch} />
            ))}
         </div>
      </div>

      {/* Footer Audit Message */}
      <div className="bg-brand-dark p-8 rounded-[2.5rem] flex items-center gap-8 shadow-2xl relative overflow-hidden">
         <div className="relative z-10 p-5 bg-white/10 rounded-3xl text-brand-gold border border-white/10">
            <AlertCircle className="w-10 h-10" />
         </div>
         <div className="relative z-10 space-y-1">
            <h4 className="text-white text-xl font-black italic">Rastreabilidade Total</h4>
            <p className="text-slate-400 text-sm font-medium italic">Cada alteração neste registro é carimbada com data e usuário. A resolução de um item exige evidência fotográfica obrigatória conforme norma interna.</p>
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
  const [fotosDepois, setFotosDepois] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAddPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result as string;
      setFotosDepois(prev => [...prev, base64]);
    };
    reader.readAsDataURL(file);
  };

  const removePhoto = (idx: number) => {
    setFotosDepois(prev => prev.filter((_, i) => i !== idx));
  };

  const handleResolve = async () => {
    if (!solucao || fotosDepois.length === 0) {
      toast.error('Preencha a descrição e envie ao menos uma foto da solução.');
      return;
    }

    setIsSubmitting(true);
    try {
      await resolveMutation.mutateAsync({
        itemId: item.id,
        data: {
          descricao_solucao: solucao,
          fotos_depois: fotosDepois
        }
      });
      toast.success('Ambiente marcado como resolvido!');
      setIsResolving(false);
      refetch();
    } catch (err) {
      toast.error('Erro ao salvar resolução.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={`bg-white rounded-[2.5rem] border overflow-hidden shadow-sm transition-all duration-500 ${item.concluido ? 'border-emerald-200' : 'border-slate-200 hover:shadow-xl'}`}>
       {/* Card Top Label */}
       <div className={`px-8 py-4 flex items-center justify-between ${item.concluido ? 'bg-emerald-50' : 'bg-slate-50'}`}>
          <div className="flex items-center gap-3">
             <span className={`text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full ${item.concluido ? 'bg-emerald-500 text-white' : 'bg-slate-900 text-white'}`}>
                {item.bloco}
             </span>
             <h4 className="text-sm font-black text-slate-700 italic">{item.local}</h4>
          </div>
          {item.concluido ? (
            <div className="flex items-center gap-2 text-emerald-600 font-bold text-xs">
               <CheckCircle2 className="w-4 h-4" /> Resolvido em {new Date(item.data_solucao).toLocaleDateString()}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-amber-600 font-bold text-[10px] uppercase">
               <Clock className="w-4 h-4" /> Limite: {new Date(item.data_limite).toLocaleDateString()}
            </div>
          )}
       </div>

       <div className="p-8 grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* PROBLEM SIDE */}
          <div className="space-y-6">
             <div className="space-y-2">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic">Problema Identificado (Apresentado)</p>
                <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100 text-sm font-bold text-slate-700 leading-relaxed italic">
                   "{item.descricao_problema}"
                </div>
             </div>
             
             <div className="space-y-3">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Fotos de Evidência (Antes)</p>
                <div className="flex flex-wrap gap-3">
                   {item.fotos_antes?.map((url: string, i: number) => (
                     <div key={i} className="group relative w-24 h-24 rounded-2xl overflow-hidden border border-slate-200 shadow-sm transition-all hover:scale-110 z-10">
                        <img src={url} alt="Antes" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-brand-gold/20 opacity-0 group-hover:opacity-100 transition-opacity" />
                     </div>
                   ))}
                </div>
             </div>
          </div>

          {/* RESOLUTION SIDE */}
          <div className="relative">
             <div className="absolute inset-y-0 -left-6 w-[1px] bg-slate-100 hidden lg:block" />
             
             {!item.concluido ? (
               <div className="space-y-6">
                  {!isResolving ? (
                    <div className="h-full flex flex-col items-center justify-center py-10 text-center space-y-4">
                       <div className="p-5 bg-slate-50 rounded-[2rem] text-slate-300">
                          <Plus className="w-10 h-10" />
                       </div>
                       <div>
                          <p className="text-sm font-bold text-slate-400 italic">Ainda não há resolução para este ambiente.</p>
                          <button 
                            onClick={() => setIsResolving(true)}
                            className="mt-4 px-6 py-3 bg-brand-green text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-xl shadow-brand-green/20"
                          >
                             Registrar Reparo
                          </button>
                       </div>
                    </div>
                  ) : (
                    <div className="space-y-6 animate-in fade-in zoom-in-95 duration-300">
                       <div className="flex items-center justify-between">
                          <p className="text-[10px] font-black text-brand-green uppercase tracking-widest italic">Formulário de Solução</p>
                          <button onClick={() => setIsResolving(false)} className="text-[10px] font-black text-slate-400 uppercase">Cancelar</button>
                       </div>
                       
                       <div className="space-y-2">
                          <textarea 
                            value={solucao}
                            onChange={(e) => setSolucao(e.target.value)}
                            placeholder="Descreva detalhadamente o que foi feito para resolver este problema..."
                            className="w-full bg-slate-50 border-none rounded-2xl py-4 px-4 text-sm font-bold text-slate-700 outline-none focus:ring-4 focus:ring-brand-green/10 resize-none h-32"
                          />
                       </div>

                       <div className="space-y-3">
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Fotos do Depois (Obrigatório)</p>
                          <div className="flex flex-wrap gap-3">
                             {fotosDepois.map((url, i) => (
                               <div key={i} className="relative w-24 h-24 rounded-2xl overflow-hidden border-2 border-brand-green shadow-md">
                                  <img src={url} alt="Depois" className="w-full h-full object-cover" />
                                  <button 
                                    onClick={() => removePhoto(i)}
                                    className="absolute top-1 right-1 bg-rose-500 text-white rounded-full p-1 shadow-md hover:bg-rose-600"
                                  >
                                     <X className="w-3 h-3" />
                                  </button>
                               </div>
                             ))}
                             <label className="w-24 h-24 bg-brand-green/5 border-2 border-dashed border-brand-green/20 rounded-2xl flex flex-col items-center justify-center cursor-pointer hover:bg-brand-green/10 group/cam transition-all">
                                <Camera className="w-6 h-6 text-brand-green/40 group-hover/cam:scale-110 transition-transform" />
                                <span className="text-[8px] font-black text-brand-green/60 uppercase tracking-widest mt-1">Câmera</span>
                                <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handleAddPhoto} />
                             </label>
                          </div>
                       </div>

                       <button 
                        onClick={handleResolve}
                        disabled={isSubmitting}
                        className="w-full bg-brand-green text-white py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-xl flex items-center justify-center gap-3 disabled:opacity-50"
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
                     <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest italic">Solução Técnica Executada</p>
                     <div className="p-5 bg-emerald-50/50 rounded-2xl border border-emerald-100/50 text-sm font-bold text-slate-700 leading-relaxed italic">
                        "{item.descricao_solucao}"
                     </div>
                  </div>

                  <div className="space-y-3">
                     <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest">Fotos de Conclusão (Depois)</p>
                     <div className="flex flex-wrap gap-3">
                        {item.fotos_depois?.map((url: string, i: number) => (
                           <div key={i} className="group relative w-24 h-24 rounded-2xl overflow-hidden border border-emerald-200 shadow-sm transition-all hover:scale-110 z-10">
                              <img src={url} alt="Depois" className="w-full h-full object-cover" />
                              <div className="absolute inset-0 bg-emerald-500/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                           </div>
                        ))}
                     </div>
                  </div>
               </div>
             )}
          </div>
       </div>
    </div>
  );
}
