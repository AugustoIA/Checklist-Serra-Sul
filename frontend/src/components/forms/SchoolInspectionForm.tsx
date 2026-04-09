'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import {
  Plus, Trash2, Camera, ImageIcon, Save, ChevronLeft, School,
  Calendar, Hash, Info, Loader2, X, FileText, MapPin,
  CheckCircle2, XCircle, AlertTriangle, Upload, Eye, Printer
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useCreateSchoolInspection } from '@/hooks/useSchools';
import { generateNextSchoolInspectionNumber } from '@/app/actions/school.actions';
import { toast } from 'sonner';
import { uploadImage } from '@/app/actions/storage.actions';
import { generateSchoolInspectionPDF } from '@/lib/utils/pdf.utils';

const BLOCOS = ['Infantil', 'Fundamental 01', 'Fundamental 02', 'Ensino Médio', 'Área Administrativa', 'Área Externa', 'Banheiros', 'Cozinha/Refeitório', 'Quadra Esportiva', 'Biblioteca'];

const STATUS_OPTIONS = [
  { value: 'conforme',      label: 'Conforme',       color: 'bg-emerald-50 border-emerald-300 text-emerald-700', icon: CheckCircle2, dot: 'bg-emerald-500' },
  { value: 'nao_conforme',  label: 'Não Conforme',   color: 'bg-red-50 border-red-300 text-red-700',             icon: XCircle,      dot: 'bg-red-500'     },
  { value: 'parcial',       label: 'Parcial',        color: 'bg-amber-50 border-amber-300 text-amber-700',       icon: AlertTriangle, dot: 'bg-amber-500'  },
];

type ItemStatus = 'conforme' | 'nao_conforme' | 'parcial';

import { ISchoolEvidence } from '@/types/database.types';

interface InspectionItem {
  bloco: string;
  local: string;
  descricao_problema: string;
  status: ItemStatus;
  data_limite: string;
  fotos_antes: ISchoolEvidence[];
}

export const SchoolInspectionForm = () => {
  const router = useRouter();
  const createMutation = useCreateSchoolInspection();
  const [nextNumber, setNextNumber] = useState('...');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadingIdx, setUploadingIdx] = useState<number | null>(null);
  const [evidencesSent, setEvidencesSent] = useState(false);
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);
  const cameraRefs = useRef<(HTMLInputElement | null)[]>([]);
  const galleryRefs = useRef<(HTMLInputElement | null)[]>([]);

  const { register, control, handleSubmit, setValue, watch, formState: { errors } } = useForm({
    defaultValues: {
      num_inspeccao: '',
      escola_nome: '',
      sap_id: '',
      data_inspecao: new Date().toISOString().split('T')[0],
      items: [
        {
          bloco: 'Fundamental 01',
          local: '',
          descricao_problema: '',
          status: 'nao_conforme' as ItemStatus,
          data_limite: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          fotos_antes: [] as ISchoolEvidence[],
        }
      ]
    }
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'items' });
  const itemsWatch = watch('items');

  useEffect(() => {
    generateNextSchoolInspectionNumber().then(num => {
      setNextNumber(num);
      setValue('num_inspeccao', num);
    });
  }, [setValue]);

  // Adicionar foto (base64 local) ao item
  const handlePhotoAdd = (index: number, file: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result as string;
      const currentItems = watch('items');
      const photos = [...(currentItems[index].fotos_antes || [])];
      
      // Criar nova evidência estruturada
      photos.push({
        url: base64,
        local: '', // Usuário preencherá
        comentario: '' // Usuário preencherá
      });
      
      setValue(`items.${index}.fotos_antes`, photos);
    };
    reader.readAsDataURL(file);
  };

  const removePhoto = (itemIndex: number, photoIndex: number) => {
    const current = watch('items');
    const photos = [...(current[itemIndex].fotos_antes || [])];
    photos.splice(photoIndex, 1);
    setValue(`items.${itemIndex}.fotos_antes`, photos);
  };

  const totalPhotos = itemsWatch.reduce((sum, item) => sum + (item.fotos_antes?.length || 0), 0);
  const naoConformes = itemsWatch.filter(i => i.status === 'nao_conforme').length;

  const onSubmit = async (data: any) => {
    const hasPhotosNeeded = data.items.some((item: InspectionItem) => 
      item.status === 'nao_conforme' && (item.fotos_antes?.length || 0) === 0
    );

    if (hasPhotosNeeded) {
      toast.warning('Itens "Não Conforme" precisam pelo menos 1 foto de evidência.');
      return;
    }

    // Validação de preenchimento das evidências (Local e Comentário)
    for (const [itemIdx, item] of data.items.entries()) {
      if (item.fotos_antes?.length > 0) {
        const missingEvidence = item.fotos_antes.some((ev: ISchoolEvidence) => !ev.local || !ev.comentario);
        if (missingEvidence) {
          toast.warning(`Ambiente ${itemIdx + 1}: Preencha o local e o comentário de todas as fotos.`);
          return;
        }
      }
    }

    setIsSubmitting(true);
    try {
      toast.info(`Enviando ${totalPhotos} evidência(s) fotográfica(s)...`);
      
      const { items, ...header } = data;
      const processedItems = [...items];

      // Upload de todas as fotos
      for (let i = 0; i < processedItems.length; i++) {
        const item = processedItems[i];
        if (item.fotos_antes?.length > 0) {
          const uploadedEvidences: ISchoolEvidence[] = [];
          for (const ev of item.fotos_antes) {
            if (ev.url.startsWith('data:image')) {
              const res = await uploadImage(ev.url, 'checklists', `escolas/inspecoes/${header.num_inspeccao || 'temp'}`);
              if (res.success && res.url) {
                uploadedEvidences.push({ ...ev, url: res.url });
              } else {
                toast.error(`Erro no upload da foto no Ambiente ${i + 1}`);
                uploadedEvidences.push(ev);
              }
            } else {
              uploadedEvidences.push(ev);
            }
          }
          processedItems[i].fotos_antes = uploadedEvidences;
        }
      }

      setEvidencesSent(true);
      const result = await createMutation.mutateAsync({ header, items: processedItems });

      if (result.success) {
        // Salvar dados completos para o botão PDF poder acessar
        (window as any).__lastSchoolInspectionData = {
          ...header,
          itens: processedItems,
          num_inspeccao: header.num_inspeccao || nextNumber,
          escola_nome: header.escola_nome,
          escola_id_sap: header.sap_id,
          data_inspecao: header.data_inspecao,
        };
        toast.success('Inspeção escolar salva! Baixe o PDF ou feche.');
        // Não redireciona automaticamente — usuário pode baixar o PDF antes
      } else {
        toast.error('Erro ao salvar: ' + result.error);
        setEvidencesSent(false);
      }
    } catch (err: any) {
      console.error(err);
      toast.error('Erro ao processar o formulário.');
      setEvidencesSent(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {/* Modal de preview de foto */}
      {previewPhoto && (
        <div
          className="fixed inset-0 z-[200] bg-black/90 flex items-center justify-center p-4"
          onClick={() => setPreviewPhoto(null)}
        >
          <button className="absolute top-4 right-4 text-white bg-white/20 rounded-full p-2" onClick={() => setPreviewPhoto(null)}>
            <X className="w-5 h-5" />
          </button>
          <img src={previewPhoto} alt="Preview" className="max-w-full max-h-full rounded-xl object-contain" />
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 max-w-4xl mx-auto pb-60 md:pb-40">

        {/* ── CABEÇALHO ── */}
        <div className="card space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link href="/escolas" className="p-2 hover:bg-gray-100 rounded-xl transition-colors">
                <ChevronLeft className="w-5 h-5 text-gray-500" />
              </Link>
              <div>
                <h1 className="text-[17px] font-bold text-gray-900 leading-tight">Nova Inspeção Escolar</h1>
                <p className="text-[12px] text-[#8E8E93] font-medium">Serra Sul Engenharia SST</p>
              </div>
            </div>
            <div className="flex items-center gap-2 bg-[#F2F2F7] px-3 py-2 rounded-xl">
              <Hash className="w-3.5 h-3.5 text-[#10B981]" />
              <span className="text-[12px] font-bold text-gray-900">{nextNumber}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-gray-100">
            <div>
              <label className="label">
                <School className="w-3 h-3 inline mr-1" /> Unidade Escolar *
              </label>
              <input
                {...register('escola_nome', { required: true })}
                className="input"
                placeholder="Nome da escola..."
              />
            </div>
            <div>
              <label className="label"><FileText className="w-3 h-3 inline mr-1" /> ID SAP</label>
              <input {...register('sap_id')} className="input" placeholder="Ex: 8000123456" />
            </div>
            <div>
              <label className="label"><Calendar className="w-3 h-3 inline mr-1" /> Data da Inspeção *</label>
              <input type="date" {...register('data_inspecao', { required: true })} className="input" />
            </div>
          </div>

          {/* Resumo */}
          <div className="grid grid-cols-3 gap-3 pt-2 border-t border-gray-100">
            <div className="bg-[#F2F2F7] rounded-xl p-3 text-center">
              <p className="text-[11px] text-[#8E8E93] font-medium">Ambientes</p>
              <p className="text-[20px] font-bold text-gray-900">{fields.length}</p>
            </div>
            <div className="bg-red-50 rounded-xl p-3 text-center">
              <p className="text-[11px] text-red-500 font-medium">Não Conformes</p>
              <p className="text-[20px] font-bold text-red-600">{naoConformes}</p>
            </div>
            <div className="bg-emerald-50 rounded-xl p-3 text-center">
              <p className="text-[11px] text-emerald-600 font-medium">Fotos</p>
              <p className="text-[20px] font-bold text-emerald-700">{totalPhotos}</p>
            </div>
          </div>
        </div>

        {/* ── AMBIENTES ── */}
        <div className="flex items-center justify-between">
          <h2 className="text-[14px] font-bold text-gray-900">Locais Inspecionados</h2>
          <button
            type="button"
            onClick={() => append({
              bloco: 'Fundamental 01', local: '', descricao_problema: '',
              status: 'nao_conforme', data_limite: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
              fotos_antes: []
            })}
            className="btn-primary text-[12px] px-3 py-2"
          >
            <Plus className="w-4 h-4" /> Adicionar Local
          </button>
        </div>

        {fields.map((field, index) => {
          const itemStatus = itemsWatch[index]?.status || 'nao_conforme';
          const statusOpt = STATUS_OPTIONS.find(s => s.value === itemStatus) || STATUS_OPTIONS[1];
          const StatusIcon = statusOpt.icon;
          const photos = itemsWatch[index]?.fotos_antes || [];

          return (
            <div key={field.id} className="card space-y-4">
              {/* Header do item */}
              <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 bg-[#10B981] text-white rounded-xl flex items-center justify-center text-[12px] font-bold shrink-0">
                    {index + 1}
                  </div>
                  <span className="text-[14px] font-bold text-gray-900">Ambiente {index + 1}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`badge text-[11px] ${statusOpt.color}`}>
                    <StatusIcon className="w-3 h-3" /> {statusOpt.label}
                  </span>
                  {fields.length > 1 && (
                    <button type="button" onClick={() => remove(index)} className="btn-danger p-1.5">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Campos do ambiente */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="label"><School className="w-3 h-3 inline mr-1" /> Bloco / Setor</label>
                  <select {...register(`items.${index}.bloco`)} className="input">
                    {BLOCOS.map(b => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>
                <div className="lg:col-span-2">
                  <label className="label"><MapPin className="w-3 h-3 inline mr-1" /> Local Específico *</label>
                  <input
                    {...register(`items.${index}.local`, { required: true })}
                    className="input"
                    placeholder="Ex: Sala 04 / Banheiro Feminino"
                  />
                </div>
                <div>
                  <label className="label"><Calendar className="w-3 h-3 inline mr-1" /> Prazo</label>
                  <input type="date" {...register(`items.${index}.data_limite`)} className="input" />
                </div>
              </div>

              {/* Status de conformidade */}
              <div>
                <label className="label">Status de Conformidade *</label>
                <div className="flex gap-2 flex-wrap">
                  {STATUS_OPTIONS.map(opt => {
                    const Ico = opt.icon;
                    const isSelected = itemStatus === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setValue(`items.${index}.status`, opt.value as ItemStatus)}
                        className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-[12px] font-semibold transition-all ${isSelected ? opt.color + ' shadow-sm' : 'bg-white border-gray-200 text-gray-500 hover:bg-gray-50'}`}
                      >
                        <Ico className="w-3.5 h-3.5" />
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Descrição */}
              <div>
                <label className="label"><Info className="w-3 h-3 inline mr-1" /> Descrição / Observação *</label>
                <textarea
                  {...register(`items.${index}.descricao_problema`, { required: true })}
                  rows={3}
                  className="input resize-none"
                  placeholder="Descreva detalhadamente o problema ou observação encontrada..."
                />
              </div>

              {/* Evidências Fotográficas — Novo Layout Estruturado */}
              <div className="space-y-4 pt-4 border-t border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-[13px] font-bold text-gray-900 flex items-center gap-2">
                       <Camera className="w-4 h-4 text-brand-green" /> 
                       Evidências do Ambiente
                    </label>
                    <p className="text-[10px] text-gray-400 font-medium">Capture fotos e identifique o local exato com comentários.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-600 rounded-lg cursor-pointer hover:bg-emerald-100 transition-colors border border-emerald-100">
                      <Camera className="w-3.5 h-3.5" />
                      <span className="text-[10px] font-bold uppercase">Câmera</span>
                      <input
                        type="file" accept="image/*" capture="environment" className="hidden"
                        onChange={(e) => e.target.files?.[0] && handlePhotoAdd(index, e.target.files[0])}
                      />
                    </label>
                    <label className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg cursor-pointer hover:bg-blue-100 transition-colors border border-blue-100">
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span className="text-[10px] font-bold uppercase">Galeria</span>
                      <input
                        type="file" accept="image/*" multiple className="hidden"
                        onChange={(e) => Array.from(e.target.files || []).forEach(f => handlePhotoAdd(index, f))}
                      />
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {photos.map((ev: ISchoolEvidence, pIdx: number) => (
                    <div key={pIdx} className="bg-gray-50 rounded-2xl border border-gray-100 overflow-hidden flex flex-col group animate-in zoom-in-95 duration-200">
                      {/* Local (Acima) */}
                      <div className="px-3 py-2 bg-white/50 border-b border-gray-100 flex items-center gap-2">
                        <MapPin className="w-3 h-3 text-brand-gold" />
                        <input 
                          type="text"
                          placeholder="Ex: Teto da sala / Parede lateral..."
                          className="bg-transparent border-none text-[11px] font-bold text-gray-700 outline-none w-full placeholder:text-gray-300"
                          {...register(`items.${index}.fotos_antes.${pIdx}.local` as const, { required: true })}
                        />
                        <button 
                          type="button" 
                          onClick={() => removePhoto(index, pIdx)}
                          className="opacity-0 group-hover:opacity-100 transition-opacity p-1 text-red-400 hover:text-red-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Foto */}
                      <div className="relative aspect-video bg-gray-200 cursor-pointer" onClick={() => setPreviewPhoto(ev.url)}>
                        <img src={ev.url} alt="Evidência" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center">
                          <Eye className="w-6 h-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                      </div>

                      {/* Comentário (Abaixo) */}
                      <div className="p-3 bg-white">
                        <textarea 
                          placeholder="Descreva o que está sendo mostrado nesta evidência..."
                          className="w-full bg-slate-50 border-none rounded-xl py-2 px-3 text-[11px] font-medium text-gray-600 outline-none focus:ring-2 focus:ring-brand-green/10 resize-none h-16 placeholder:text-gray-300"
                          {...register(`items.${index}.fotos_antes.${pIdx}.comentario` as const, { required: true })}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {photos.length === 0 && (
                  <div className="py-8 border-2 border-dashed border-gray-100 rounded-2xl flex flex-col items-center justify-center text-center">
                    <div className="w-10 h-10 bg-gray-50 rounded-full flex items-center justify-center mb-2">
                      <Camera className="w-5 h-5 text-gray-300" />
                    </div>
                    <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">Nenhuma foto adicionada</p>
                    <p className="text-[10px] text-gray-300 mt-1">Capture evidências para este ambiente.</p>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* ── FOOTER DE SUBMISSÃO ── */}
        <div className="fixed bottom-[84px] md:bottom-0 left-0 right-0 z-50 px-4 pb-safe">
          <div className="max-w-4xl mx-auto bg-white border border-gray-200 shadow-2xl shadow-black/10 rounded-t-2xl p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className={`p-3 rounded-xl ${evidencesSent ? 'bg-[#007E7A]/10' : 'bg-[#007E7A]/10'}`}>
                <Save className={`w-4 h-4 ${evidencesSent ? 'text-[#007E7A]' : 'text-[#007E7A]'}`} />
              </div>
              <div>
                <p className="text-[13px] font-bold text-gray-900 leading-none">
                  {isSubmitting ? 'Enviando evidências...' : evidencesSent ? 'Inspeção Enviada ✓' : 'Finalizar Inspeção'}
                </p>
                <p className="text-[11px] text-[#8E8E93] mt-0.5">
                  {fields.length} local(is) · {totalPhotos} foto(s) · {naoConformes} não conforme(s)
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Botão PDF — aparece após envio bem-sucedido */}
              {evidencesSent && (
                <button
                  type="button"
                  onClick={() => {
                    const formValues = (window as any).__lastSchoolInspectionData;
                    generateSchoolInspectionPDF(formValues || {});
                    toast.success('PDF gerado!');
                  }}
                  className="flex items-center gap-2 px-4 py-2.5 bg-[#ECB11F] hover:bg-[#d49d0e] text-white text-[13px] font-bold rounded-xl transition-all active:scale-95 shadow-sm"
                >
                  <Printer className="w-4 h-4" />
                  Baixar PDF
                </button>
              )}

              <button
                type="submit"
                disabled={isSubmitting || evidencesSent}
                className={`btn-primary text-[13px] px-5 min-w-[140px] ${(isSubmitting || evidencesSent) ? 'opacity-60 cursor-not-allowed' : ''}`}
              >
                {isSubmitting ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Enviando...</>
                ) : evidencesSent ? (
                  <><Eye className="w-4 h-4" /> Enviado</>
                ) : (
                  <><Upload className="w-4 h-4" /> Enviar Evidências</>
                )}
              </button>
            </div>
          </div>
        </div>
      </form>
    </>
  );
};
