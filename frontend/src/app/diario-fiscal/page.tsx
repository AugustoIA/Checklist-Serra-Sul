'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { 
  getDiarioDoDia, 
  upsertDiario, 
  registrarInicio, 
  registrarFim, 
  toggleAtividade 
} from '@/app/actions/diario-fiscal.actions';
import { uploadImage } from '@/app/actions/storage.actions';
import { ReportCardPNG } from '@/components/fiscal/ReportCardPNG';
import { toPng } from 'html-to-image';
import { 
  CheckCircle2, 
  Circle, 
  Clock, 
  Camera, 
  FileText, 
  Send, 
  Download,
  Plus,
  Trash2,
  Loader2,
  CheckCircle
} from 'lucide-react';
import { toast } from 'sonner';

export default function DiarioFiscalPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [diario, setDiario] = useState<any>(null);
  const [desc, setDesc] = useState('');
  const [exporting, setExporting] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (user) {
      loadDiario();
    }
  }, [user]);

  async function loadDiario() {
    setLoading(true);
    const res = await getDiarioDoDia(user!.id);
    if (res.success && res.data) {
      setDiario(res.data);
      setDesc(res.data.relatorio_texto || '');
    } else {
      // Se não existe, cria um objeto vazio ou inicial
      setDiario({
        fiscal_id: user!.id,
        status_atividades: {},
        fotos: [],
        relatorio_texto: ''
      });
    }
    setLoading(false);
  }

  const handleToggle = async (key: string) => {
    const isDone = diario.status_atividades?.[key];
    const res = await toggleAtividade(key, !isDone, diario.status_atividades);
    if (res.success) {
      setDiario(res.data);
      toast.success('Progresso atualizado');
    }
  };

  const handleDescUpdate = async () => {
    setSaving(true);
    const res = await upsertDiario({ relatorio_texto: desc });
    setSaving(false);
    if (res.success) {
      setDiario(res.data);
      toast.success('Relatório salvo');
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    
    if ((diario.fotos?.length || 0) >= 4) {
      toast.error('Limite máximo de 4 fotos atingido');
      return;
    }

    setSaving(true);
    toast.info('Enviando foto...');

    const file = files[0];
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = async () => {
      const base64 = reader.result as string;
      const res = await uploadImage(base64, 'checklists', 'diario-fiscal');
      
      if (res.success) {
        const newFotos = [...(diario.fotos || []), res.url];
        const updateRes = await upsertDiario({ fotos: newFotos });
        if (updateRes.success) {
          setDiario(updateRes.data);
          toast.success('Foto adicionada');
        }
      } else {
        toast.error('Erro no upload');
      }
      setSaving(false);
    };
  };

  const removePhoto = async (idx: number) => {
    const newFotos = [...diario.fotos];
    newFotos.splice(idx, 1);
    const res = await upsertDiario({ fotos: newFotos });
    if (res.success) {
      setDiario(res.data);
      toast.success('Foto removida');
    }
  };

  const generateAndShare = async () => {
    if (!reportRef.current) return;
    setExporting(true);
    toast.info('Gerando relatório em alta definição...');

    try {
      // Pequeno delay para garantir que imagens foram renderizadas
      await new Promise(r => setTimeout(r, 500));
      
      const dataUrl = await toPng(reportRef.current, { cacheBust: true, quality: 0.95 });
      
      // Download automático do PNG
      const link = document.createElement('a');
      link.download = `Diario_Fiscal_${new Date().toISOString().split('T')[0]}.png`;
      link.href = dataUrl;
      link.click();

      toast.success('PNG gerado! Agora você pode compartilhar no WhatsApp.');
      
      // Deep link para WhatsApp (apenas texto de aviso, o anexo deve ser feito manualmente no mobile)
      const text = encodeURIComponent(`Olá, segue o Diário de Bordo do Fiscal (${user?.full_name}) referente ao dia de hoje.`);
      window.open(`https://wa.me/?text=${text}`, '_blank');

    } catch (err) {
      console.error(err);
      toast.error('Erro ao gerar imagem');
    } finally {
      setExporting(false);
    }
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center p-20 gap-4">
      <Loader2 className="w-8 h-8 animate-spin text-[#007AFF]" />
      <span className="text-[11px] font-bold text-[#8E8E93] uppercase tracking-widest">Sincronizando Diário...</span>
    </div>
  );

  const activities = [
    { key: 'fmds', label: 'FMDS (Field Management Daily Session)' },
    { key: 'planejamento', label: 'Planejamento do dia' },
    { key: 'inspecao', label: 'Inspeção de campo' },
    { key: 'verif_materiais', label: 'Verificação de materiais' },
    { key: 'verif_mao_obra', label: 'Verificação de mão-de-obra' },
    { key: 'verif_equipamentos', label: 'Verificação dos equipamentos' },
    { key: 'analise_projeto', label: 'Análise do projeto' },
    { key: 'aprovacao_rdo', label: 'Aprovação de RDO' },
    { key: 'apoio_operacao', label: 'Apoio da operação' },
    { key: 'info_cliente', label: 'Informar cliente do andamento' },
    { key: 'prog_amanha', label: 'Programação para o dia seguinte' },
    { key: 'visita_orcamento', label: 'Visita para orçamento' },
  ];

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-20">
      {/* Header Estilo iOS */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight leading-none">Diário de Bordo</h1>
          <p className="text-[11px] font-bold text-[#8E8E93] uppercase tracking-widest mt-2 px-1">Fiscal de Obra • Serra Sul</p>
        </div>
        <div className="bg-white px-3 py-1.5 rounded-full border border-gray-100 shadow-sm">
           <span className="text-[11px] font-black text-[#007AFF] uppercase tabular-nums">
             {new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
           </span>
        </div>
      </div>

      {/* Seção de Horários */}
      <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-gray-100 grid grid-cols-2 gap-4">
        <div className="space-y-3">
          <p className="text-[10px] font-black text-slate-400 uppercase ml-1">Início</p>
          {diario?.hora_inicio ? (
            <div className="h-14 bg-emerald-50 rounded-2xl flex items-center justify-center border border-emerald-100">
               <span className="text-lg font-black text-emerald-600 tabular-nums">{diario.hora_inicio}</span>
            </div>
          ) : (
            <button 
              onClick={registrarInicio}
              className="h-14 w-full bg-[#007AFF] text-white rounded-2xl font-bold active:scale-95 transition-all shadow-lg shadow-[#007AFF]/20"
            >
              Iniciar Dia
            </button>
          )}
        </div>
        <div className="space-y-3">
          <p className="text-[10px] font-black text-slate-400 uppercase ml-1">Fim</p>
          {diario?.hora_fim ? (
            <div className="h-14 bg-slate-50 rounded-2xl flex items-center justify-center border border-gray-100">
               <span className="text-lg font-black text-slate-600 tabular-nums">{diario.hora_fim}</span>
            </div>
          ) : (
            <button 
              onClick={registrarFim}
              disabled={!diario?.hora_inicio}
              className="h-14 w-full bg-slate-800 disabled:opacity-30 text-white rounded-2xl font-bold active:scale-95 transition-all"
            >
              Encerrar
            </button>
          )}
        </div>
      </div>

      {/* Roteiro Diário */}
      <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-gray-100">
        <h3 className="text-[13px] font-black text-slate-800 uppercase tracking-tight mb-6 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#007AFF]" /> Roteiro Diário
        </h3>
        <div className="space-y-2">
          {activities.map((item) => {
            const isDone = diario.status_atividades?.[item.key];
            return (
              <button
                key={item.key}
                onClick={() => handleToggle(item.key)}
                className={`w-full flex items-center justify-between p-4 rounded-2xl border transition-all text-left group ${
                  isDone 
                    ? 'bg-emerald-50/50 border-emerald-100 shadow-sm' 
                    : 'bg-white border-gray-100 hover:border-gray-200'
                }`}
              >
                <span className={`text-[13px] font-semibold tracking-tight ${isDone ? 'text-emerald-700' : 'text-slate-600'}`}>
                  {item.label}
                </span>
                {isDone ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 fill-emerald-500/10 stroke-[2.5px]" />
                ) : (
                  <Circle className="w-5 h-5 text-gray-200 group-hover:text-gray-300 stroke-[2px]" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Relato e Fotos */}
      <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-gray-100 space-y-6">
        <div className="space-y-4">
          <h3 className="text-[13px] font-black text-slate-800 uppercase tracking-tight flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#007AFF]" /> Relatório do Fiscal
          </h3>
          <textarea 
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            onBlur={handleDescUpdate}
            placeholder="Descreva aqui o andamento da obra, apoios necessários ou observações do dia..."
            className="w-full min-h-[140px] p-4 bg-[#F2F2F7] border-none rounded-2xl text-[13px] text-slate-700 placeholder:text-slate-400 focus:ring-2 focus:ring-[#007AFF]/20 transition-all resize-none"
          />
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[13px] font-black text-slate-800 uppercase tracking-tight flex items-center gap-2">
              <Camera className="w-4 h-4 text-[#007AFF]" /> Fotos (Máx 4)
            </h3>
            <span className="text-[10px] font-bold text-slate-400 uppercase">{diario.fotos?.length || 0}/4</span>
          </div>

          <div className="grid grid-cols-4 gap-3">
            {diario.fotos?.map((url: string, idx: number) => (
              <div key={idx} className="aspect-square rounded-2xl overflow-hidden bg-gray-100 relative group border border-gray-100">
                <img src={url} alt="Evidência" className="w-full h-full object-cover" />
                <button 
                  onClick={() => removePhoto(idx)}
                  className="absolute top-1 right-1 p-1 bg-white/90 backdrop-blur-md rounded-lg shadow-sm opacity-0 group-hover:opacity-100 transition-all text-red-500"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            {(diario.fotos?.length || 0) < 4 && (
              <label className="aspect-square rounded-2xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center gap-1 cursor-pointer hover:border-[#007AFF] hover:bg-slate-50 transition-all group active:scale-95">
                <Plus className="w-5 h-5 text-gray-300 group-hover:text-[#007AFF]" />
                <span className="text-[9px] font-black text-gray-400 group-hover:text-[#007AFF] uppercase">Add</span>
                <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
              </label>
            )}
          </div>
        </div>
      </div>

      {/* Ações Finais */}
      <div className="space-y-3 pt-4">
        <button 
          onClick={generateAndShare}
          disabled={exporting || !diario?.id}
          className="w-full h-16 bg-slate-900 text-white rounded-[1.25rem] font-black text-sm uppercase tracking-widest flex items-center justify-center gap-3 active:scale-[0.98] transition-all shadow-xl shadow-slate-900/10 disabled:opacity-50"
        >
          {exporting ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <>
              <Download className="w-5 h-5" />
              Salvar Relatório PNG
            </>
          )}
        </button>
        <p className="text-[10px] text-center text-slate-400 font-bold uppercase tracking-tight">
          O relatório gerado pode ser compartilhado manualmente no WhatsApp.
        </p>
      </div>

      {/* Relatório Invisível para Captura */}
      <div className="fixed top-[-9999px] left-[-9999px]">
        <ReportCardPNG ref={reportRef} data={diario} fiscalName={user?.full_name || 'Fiscal Serra Sul'} />
      </div>
    </div>
  );
}
