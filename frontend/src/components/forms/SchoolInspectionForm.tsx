'use client';

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useFieldArray, useForm } from 'react-hook-form';
import {
  Plus, Trash2, Camera, ImageIcon, Save, ChevronLeft, School,
  Calendar, Hash, Info, Loader2, X, FileText, MapPin,
  CheckCircle2, XCircle, AlertTriangle, Upload, Eye, Printer, Users
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useCreateSchoolInspection } from '@/hooks/useSchools';
import { generateNextSchoolInspectionNumber } from '@/app/actions/school.actions';
import { toast } from 'sonner';
import { uploadImage } from '@/app/actions/storage.actions';
import { generateSchoolInspectionPDF } from '@/lib/utils/school-pdf';
import { useAuth } from '@/hooks/useAuth';
import { SignaturePad } from '@/components/ui/SignaturePad';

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
  const { user } = useAuth();
  const createMutation = useCreateSchoolInspection();
  const [nextNumber, setNextNumber] = useState('...');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadingIdx, setUploadingIdx] = useState<number | null>(null);
  const [evidencesSent, setEvidencesSent] = useState(false);
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);
  const cameraRefs = useRef<(HTMLInputElement | null)[]>([]);
  const galleryRefs = useRef<(HTMLInputElement | null)[]>([]);

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const { register, control, handleSubmit, setValue, watch, formState: { errors, isDirty } } = useForm({
    defaultValues: {
      num_inspeccao: '',
      escola_nome: '',
      sap_id: '',
      data_inspecao: new Date().toISOString().split('T')[0],
      tipo_inspecao: 'Rotina',
      rep_nome: '',
      signature_fiscal: '',
      signature_rep: '',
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

      // Upload de todas as fotos e limpeza de campos do banco
      for (let i = 0; i < processedItems.length; i++) {
        const item = processedItems[i];
        
        // Upload de evidências
        if (item.fotos_antes?.length > 0) {
          const uploadedEvidences: ISchoolEvidence[] = [];
          for (const ev of item.fotos_antes) {
            if (ev.url.startsWith('data:image')) {
              const res = await uploadImage(ev.url, 'checklists', `escolas/inspecoes/${header.num_inspeccao || 'temp'}`);
              if (res.success && res.url) {
                uploadedEvidences.push({ ...ev, url: res.url });
              } else {
                throw new Error(`Falha no upload (Ambiente ${i + 1}): ${res.error || 'Erro desconhecido'}`);
              }
            } else {
              uploadedEvidences.push(ev);
            }
          }
          processedItems[i].fotos_antes = uploadedEvidences;
        }

        // REMOVER campos que não existem na tabela school_inspection_items
        delete (processedItems[i] as any).status;
      }

      setEvidencesSent(true);
      
      // Upload das assinaturas
      let signatureFiscalUrl = data.signature_fiscal;
      let signatureRepUrl = data.signature_rep;

      if (data.signature_fiscal?.startsWith('data:image')) {
        const res = await uploadImage(data.signature_fiscal, 'checklists', `escolas/assinaturas/${header.num_inspeccao || 'temp'}_fiscal`);
        if (res.success) {
          signatureFiscalUrl = res.url;
        } else {
          throw new Error('Falha no upload da assinatura do fiscal: ' + res.error);
        }
      }
      if (data.signature_rep?.startsWith('data:image')) {
        const res = await uploadImage(data.signature_rep, 'checklists', `escolas/assinaturas/${header.num_inspeccao || 'temp'}_rep`);
        if (res.success) {
          signatureRepUrl = res.url;
        } else {
          throw new Error('Falha no upload da assinatura do representante: ' + res.error);
        }
      }

      const finalHeader = {
        num_inspeccao: header.num_inspeccao || nextNumber,
        escola_nome: header.escola_nome,
        sap_id: header.sap_id || null,
        data_inspecao: header.data_inspecao,
        tipo_inspecao: header.tipo_inspecao,
        rep_nome: header.rep_nome,
        fiscal_id: user?.id || '00000000-0000-0000-0000-000000000000',
        fiscal_nome: user?.name || 'Fiscal SST',
        signature_fiscal: signatureFiscalUrl,
        signature_rep: signatureRepUrl,
        status: 'pendente'
      };

      const result = await createMutation.mutateAsync({ header: finalHeader, items: processedItems });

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
      console.error('Erro no formulário:', err);
      toast.error('Erro ao processar: ' + (err.message || 'Falha desconhecida'));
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

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 max-w-4xl mx-auto pb-20">

        {/* ── CABEÇALHO ── */}
        <div className="bg-white border border-slate-200 rounded-sm p-4 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-4">
              <Link href="/escolas" className="p-1.5 hover:bg-slate-50 rounded-sm border border-slate-100 transition-colors">
                <ChevronLeft className="w-4 h-4 text-slate-400" />
              </Link>
              <div>
                <h1 className="text-sm font-black text-slate-800 uppercase tracking-widest leading-none">
                  Nova Inspeção <span className="text-brand-gold">Escolar</span>
                </h1>
                <p className="text-[9px] text-slate-400 font-black uppercase tracking-[0.2em] mt-1">
                  SERRA <span className="text-brand-gold">SUL</span> · DASHBOARD TÉCNICO
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 border border-slate-100 rounded-sm">
              <Hash className="w-3.5 h-3.5 text-brand-green" />
              <span className="text-[11px] font-black text-slate-800">{nextNumber}</span>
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
            <div>
              <label className="label"><Info className="w-3 h-3 inline mr-1" /> Tipo de Inspeção *</label>
              <select {...register('tipo_inspecao', { required: true })} className="input">
                <option value="Rotina">Rotina</option>
                <option value="Técnica">Técnica</option>
                <option value="Urgente">Urgente</option>
              </select>
            </div>
          </div>

          {/* Resumo */}
          <div className="grid grid-cols-3 gap-2">
            <div className="bg-slate-50/50 border border-slate-100 rounded-sm p-3 text-center">
              <p className="text-[9px] text-slate-400 font-black uppercase tracking-widest mb-1">Ambientes</p>
              <p className="text-lg font-black text-slate-800 leading-none">{fields.length}</p>
            </div>
            <div className="bg-rose-50/50 border border-rose-100 rounded-sm p-3 text-center">
              <p className="text-[9px] text-rose-400 font-black uppercase tracking-widest mb-1">Anomalias</p>
              <p className="text-lg font-black text-rose-600 leading-none">{naoConformes}</p>
            </div>
            <div className="bg-emerald-50/50 border border-emerald-100 rounded-sm p-3 text-center">
              <p className="text-[9px] text-emerald-400 font-black uppercase tracking-widest mb-1">Evidências</p>
              <p className="text-lg font-black text-emerald-700 leading-none">{totalPhotos}</p>
            </div>
          </div>
        </div>

        {/* ── AMBIENTES ── */}
        <div className="flex items-center justify-between mt-8">
          <h2 className="text-[11px] font-black text-slate-500 uppercase tracking-[0.2em]">Locais Inspecionados</h2>
          <button
            type="button"
            onClick={() => append({
              bloco: 'Fundamental 01', local: '', descricao_problema: '',
              status: 'nao_conforme', data_limite: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
              fotos_antes: []
            })}
            className="flex items-center gap-2 bg-brand-navy text-white px-3 py-1.5 rounded-sm font-black text-[9px] uppercase tracking-widest hover:bg-slate-900 transition-all shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" /> Adicionar Ambiente
          </button>
        </div>

        {fields.map((field, index) => {
          const itemStatus = itemsWatch[index]?.status || 'nao_conforme';
          const statusOpt = STATUS_OPTIONS.find(s => s.value === itemStatus) || STATUS_OPTIONS[1];
          const StatusIcon = statusOpt.icon;
          const photos = itemsWatch[index]?.fotos_antes || [];

          return (
            <div key={field.id} className="bg-white border border-slate-200 rounded-sm p-0 overflow-hidden shadow-sm space-y-0">
              {/* Header do item */}
              <div className="flex items-center justify-between px-4 py-3 bg-slate-50/50 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-6 h-6 bg-brand-navy text-white rounded-sm flex items-center justify-center text-[10px] font-bold shrink-0">
                    {index + 1}
                  </div>
                  <span className="text-[11px] font-black text-slate-800 uppercase tracking-widest">Ambiente {index + 1}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded-sm text-[9px] font-bold uppercase tracking-wider border ${statusOpt.color}`}>
                    <StatusIcon className="w-3 h-3 border-none" /> {statusOpt.label}
                  </span>
                  {fields.length > 1 && (
                    <button type="button" onClick={() => remove(index)} className="p-1.5 text-slate-300 hover:text-rose-500 transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
              <div className="p-4 space-y-4">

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
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Status de Conformidade *</label>
                <div className="flex gap-1 flex-wrap">
                  {STATUS_OPTIONS.map(opt => {
                    const Ico = opt.icon;
                    const isSelected = itemStatus === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setValue(`items.${index}.status`, opt.value as ItemStatus)}
                        className={`flex items-center gap-2 px-3 py-2 rounded-sm border text-[10px] font-black uppercase tracking-wider transition-all ${isSelected ? opt.color + ' shadow-sm border-current' : 'bg-white border-slate-200 text-slate-400 hover:bg-slate-50'}`}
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
                    <label className="text-[11px] font-black text-slate-800 uppercase tracking-widest flex items-center gap-2">
                       <Camera className="w-3.5 h-3.5 text-brand-green" /> 
                       Evidências Fotográficas
                    </label>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100/50 text-slate-600 rounded-sm cursor-pointer hover:bg-slate-200/50 transition-colors border border-slate-200 group">
                      <Camera className="w-3.5 h-3.5" />
                      <span className="text-[9px] font-black uppercase tracking-widest">Câmera</span>
                      <input
                        type="file" accept="image/*" capture="environment" className="hidden"
                        onChange={(e) => e.target.files?.[0] && handlePhotoAdd(index, e.target.files[0])}
                      />
                    </label>
                    <label className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100/50 text-slate-600 rounded-sm cursor-pointer hover:bg-slate-200/50 transition-colors border border-slate-200">
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span className="text-[9px] font-black uppercase tracking-widest">Galeria</span>
                      <input
                        type="file" accept="image/*" multiple className="hidden"
                        onChange={(e) => Array.from(e.target.files || []).forEach(f => handlePhotoAdd(index, f))}
                      />
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {photos.map((ev: ISchoolEvidence, pIdx: number) => (
                    <div key={pIdx} className="bg-slate-50/50 rounded-sm border border-slate-100 overflow-hidden flex flex-col group animate-in zoom-in-95 duration-200">
                      {/* Local (Acima) */}
                      <div className="px-3 py-2 bg-white border-b border-slate-100 flex items-center gap-2">
                        <MapPin className="w-3 h-3 text-brand-gold" />
                        <input 
                          type="text"
                          placeholder="LOCAL DA EVIDÊNCIA..."
                          className="bg-transparent border-none text-[9px] font-black text-slate-700 outline-none w-full placeholder:text-slate-300 uppercase tracking-widest"
                          {...register(`items.${index}.fotos_antes.${pIdx}.local` as const, { required: true })}
                        />
                        <button 
                          type="button" 
                          onClick={() => removePhoto(index, pIdx)}
                          className="p-1 text-rose-300 hover:text-rose-500 transition-colors"
                        >
                          <Trash2 className="w-3 h-3" />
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
                      <div className="p-2 bg-white">
                        <textarea 
                          placeholder="ANÁLISE TÉCNICA DA EVIDÊNCIA..."
                          className="w-full bg-slate-50 border border-slate-100 rounded-sm py-2 px-3 text-[10px] font-medium text-slate-800 outline-none focus:border-brand-green/30 resize-none h-20 placeholder:text-slate-300 uppercase tracking-tight"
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
            </div>
          );
        })}
        {/* ── ENCERRAMENTO E ASSINATURAS ── */}
        <div className="bg-white border border-slate-200 rounded-sm p-4 shadow-sm space-y-6">
          <div className="flex items-center gap-4 pb-3 border-b border-slate-100">
            <div className="w-8 h-8 bg-brand-navy text-white rounded-sm flex items-center justify-center border border-slate-800">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-[11px] font-black text-slate-800 uppercase tracking-[0.2em] leading-none">Validação Técnica e Formal</h2>
              <p className="text-[9px] text-slate-400 font-black uppercase tracking-widest mt-1">Carimbo de responsabilidade e encerramento.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Assinatura do Fiscal */}
            <div className="space-y-3">
              <div>
                <label className="text-[10px] font-black text-slate-800 uppercase tracking-widest flex items-center gap-2 mb-2">
                   <div className="w-1.5 h-1.5 bg-brand-green rounded-full" />
                   Inspetor Responsável (SST)
                </label>
                <div className="bg-slate-50 border border-slate-100 px-3 py-2 rounded-sm mb-3">
                  <p className="text-[10px] font-black text-brand-green uppercase tracking-widest">{user?.name || 'Fiscal SST'}</p>
                </div>
              </div>
              <SignaturePad 
                onSave={(base64) => setValue('signature_fiscal', base64)} 
                onClear={() => setValue('signature_fiscal', '')}
              />
            </div>

            {/* Assinatura do Representante */}
            <div className="space-y-3">
              <div>
                <label className="text-[10px] font-black text-slate-800 uppercase tracking-widest flex items-center gap-2 mb-2">
                   <div className="w-1.5 h-1.5 bg-brand-gold rounded-full" />
                   Representante da Unidade *
                </label>
                <input 
                  {...register('rep_nome', { required: true })}
                  placeholder="DIGITE O NOME DO REPRESENTANTE..."
                  className="w-full bg-white border border-slate-200 rounded-sm px-3 py-2 text-[10px] font-black text-slate-800 outline-none focus:border-brand-gold/50 placeholder:text-slate-300 uppercase tracking-widest"
                />
              </div>
              <SignaturePad 
                onSave={(base64) => setValue('signature_rep', base64)} 
                onClear={() => setValue('signature_rep', '')}
              />
            </div>
          </div>
        </div>

        {/* ── HEADER ACTIONS PORTAL ── */}
        {mounted && createPortal(
          <div className="flex items-center gap-2 bg-white/80 backdrop-blur-md p-1 border border-slate-200 rounded-sm shadow-xl">
            {/* Botão PDF: Discreto e Funcional */}
            <button
              type="button"
              onClick={async () => {
                toast.loading('Preparando pré-visualização...', { id: 'pdf-pre' });
                const formValues = watch();
                await generateSchoolInspectionPDF(formValues);
                toast.success('Relatório gerado!', { id: 'pdf-pre' });
              }}
              className="flex items-center justify-center w-8 h-8 bg-white hover:bg-slate-50 text-slate-500 rounded-sm border border-slate-100 transition-all active:scale-95"
              title="Pré-visualizar PDF"
            >
              <Printer className="w-4 h-4" />
            </button>

            {/* Ação Principal: Salvar */}
            <button
              type="button"
              disabled={isSubmitting || evidencesSent}
              onClick={() => {
                // Forçar submissão via React Hook Form já que o portal tira o botão do DOM da form
                handleSubmit(onSubmit)();
              }}
              className={`
                flex items-center gap-2 px-4 py-2 rounded-sm font-black text-[10px] uppercase tracking-widest transition-all
                ${(isSubmitting || evidencesSent)
                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  : 'bg-brand-navy text-white hover:bg-black shadow-sm active:scale-95'}
              `}
            >
              {isSubmitting ? (
                <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Processando</>
              ) : evidencesSent ? (
                <><CheckCircle2 className="w-3.5 h-3.5 text-brand-gold" /> Salvo</>
              ) : (
                <><Save className="w-3.5 h-3.5" /> Finalizar Registro</>
              )}
            </button>
          </div>,
          document.getElementById('header-actions') || document.body
        )}
      </form>
    </>
  );
};
