'use client';

import React, { useState, useRef, useEffect } from 'react';
import { 
  Upload, 
  FileText, 
  Sparkles, 
  CheckCircle2, 
  ArrowRight,
  Database,
  History,
  Info,
  Loader2,
  Plus
} from 'lucide-react';
import { extractStructuredData, syncExtractedData } from '@/app/actions/ai.actions';
import { fetchImoveisStats } from '@/app/actions/imovel.actions';
import { useAuth } from '@/hooks/useAuth';

export default function DataHubPage() {
  const [isUploading, setIsUploading] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const [extractedData, setExtractedData] = useState<any>(null);
  const [stats, setStats] = useState({ total: 0, emObras: 0, disponiveis: 0 });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState<any>(null);

  const { user, isLoading: authLoading } = useAuth();

  useEffect(() => {
    fetchImoveisStats().then(res => {
      if (res.success && res.data) {
        setStats(res.data);
      }
    });
  }, []);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setShowReview(false);
    setSyncStatus(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      
      const result = await extractStructuredData(formData);
      
      if (result.success) {
        setExtractedData(result.data);
        setShowReview(true);
      } else {
        alert('Erro na extração: ' + result.error);
      }
    } catch (error) {
      console.error(error);
      alert('Erro ao processar arquivo.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSync = async () => {
    if (!extractedData?.records) return;
    
    setIsSyncing(true);
    try {
      const result = await syncExtractedData(extractedData.records);
      if (result.success) {
        setSyncStatus(result.results);
        alert('Sincronização concluída! Dados registrados no histórico dos imóveis.');
      }
    } catch (error) {
      console.error(error);
      alert('Erro ao sincronizar dados.');
    } finally {
      setIsSyncing(false);
    }
  };

  const triggerUpload = () => {
    fileInputRef.current?.click();
  };

  if (authLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <Loader2 className="w-10 h-10 text-brand-green animate-spin" />
        <p className="text-slate-500 font-bold animate-pulse">Carregando...</p>
      </div>
    );
  }

  if (!user || !['ADMIN', 'ENGENHEIRO'].includes(user.role)) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] p-8 text-center space-y-6">
        <div className="w-24 h-24 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center">
            <Info className="w-12 h-12" />
        </div>
        <div className="space-y-2">
            <h2 className="text-2xl font-black text-slate-800">Acesso Restrito</h2>
            <p className="text-slate-500 font-medium max-w-sm mx-auto">
                Sua conta não possui permissão para acessar o Centro de Inteligência.
            </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-700">
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileChange} 
        className="hidden" 
        accept=".pdf,image/*,.xlsx"
      />

      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-gold/10 text-brand-gold text-[10px] font-black uppercase tracking-[0.2em]">
            <Sparkles className="w-3 h-3" />
            AI Intelligence Hub
          </div>
          <h1 className="text-4xl font-black text-slate-800 tracking-tight">Centro de <span className="text-brand-green">Inteligência</span></h1>
          <p className="text-slate-500 font-medium max-w-xl">
            Transforme tabelas impressas, PDFs de planejamento e fotos de documentos em dados estruturados instantaneamente usando nossa IA proprietária.
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors shadow-sm">
            <History className="w-4 h-4" />
            Histórico de Importação
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Upload Column */}
        <div className="lg:col-span-2 space-y-6">
          <div 
            className={`
              relative group cursor-pointer border-4 border-dashed rounded-[2.5rem] transition-all duration-500 
              ${isUploading ? 'border-brand-green bg-brand-green/5' : 'border-slate-200 hover:border-brand-gold bg-white hover:bg-brand-gold/[0.02]'}
              p-12 text-center overflow-hidden
            `}
            onClick={() => !isUploading && triggerUpload()}
          >
            {isUploading && (
              <div className="absolute inset-0 bg-white/60 backdrop-blur-sm z-10 flex flex-col items-center justify-center space-y-4">
                <Loader2 className="w-12 h-12 text-brand-green animate-spin" />
                <p className="text-lg font-black text-slate-800 animate-pulse">Analisando documentos com IA...</p>
                <div className="w-48 h-1 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-brand-green animate-progress" />
                </div>
              </div>
            )}

            <div className="relative z-0 space-y-6">
              <div className="w-24 h-24 bg-slate-50 rounded-3xl flex items-center justify-center mx-auto transition-transform duration-500 group-hover:scale-110 group-hover:rotate-3 shadow-sm border border-slate-100">
                <Upload className="w-10 h-10 text-brand-gold" />
              </div>
              <div className="space-y-2">
                <h3 className="text-2xl font-black text-slate-800">Arraste seus arquivos aqui</h3>
                <p className="text-slate-400 font-medium px-12">
                  Suporta PDFs de planejamento, imagens de tabelas, planilhas Excel e fotos de impressões de obras.
                </p>
              </div>
              <div className="flex items-center justify-center gap-4 text-[10px] font-black uppercase tracking-widest text-slate-400">
                <span className="px-3 py-1 bg-slate-100 rounded-lg">PDF</span>
                <span className="px-3 py-1 bg-slate-100 rounded-lg">PNG/JPG</span>
                <span className="px-3 py-1 bg-slate-100 rounded-lg">XLSX</span>
              </div>
            </div>
          </div>

          {/* Quick Tips */}
          <div className="bg-slate-900 rounded-3xl p-6 text-white flex items-center gap-6 shadow-2xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-brand-green/10 rounded-full blur-3xl -translate-y-12 translate-x-12 group-hover:bg-brand-gold/10 transition-colors duration-700" />
            <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center flex-shrink-0">
              <Sparkles className="w-6 h-6 text-brand-gold" />
            </div>
            <div className="space-y-1">
              <h4 className="font-black text-sm">Como funciona?</h4>
              <p className="text-xs text-slate-400 font-medium leading-relaxed">
                Nossa IA utiliza OCR de alta precisão e processamento de linguagem natural para identificar nomes de casas, valores de reforma e cronogramas em qualquer formato de documento.
              </p>
            </div>
          </div>
        </div>

        {/* Sidebar Status/Previous */}
        <div className="space-y-6">
          <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm p-6 space-y-6">
            <h3 className="text-lg font-black text-slate-800 flex items-center gap-2">
              <Database className="w-5 h-5 text-brand-green" />
              Estado da Base
            </h3>
            <div className="space-y-4">
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Total de Casas no Sistema</p>
                <p className="text-2xl font-black text-slate-800">{stats.total} <span className="text-xs font-bold text-slate-400 text-[10px]">UND</span></p>
              </div>
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Imóveis Disponíveis</p>
                <p className="text-2xl font-black text-brand-green">{stats.disponiveis} <span className="text-xs font-bold text-slate-400 text-[10px]">UND</span></p>
              </div>
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Em Obras / Reforma</p>
                <p className="text-2xl font-black text-brand-gold">{stats.emObras} <span className="text-xs font-bold text-slate-400 text-[10px]">UND</span></p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Review Section (Conditional) */}
      {showReview && extractedData && (
        <div className="bg-white rounded-[2.5rem] border-2 border-brand-green shadow-2xl p-8 space-y-8 animate-in slide-in-from-bottom-8 duration-500 overflow-hidden relative">
          <div className="absolute top-0 right-0 w-64 h-64 bg-brand-green/5 rounded-full blur-[100px] -mr-32 -mt-32" />
          
          <div className="flex items-center justify-between relative z-10">
            <div className="space-y-1">
              <h2 className="text-2xl font-black text-slate-800 flex items-center gap-3">
                <CheckCircle2 className="w-8 h-8 text-brand-green" />
                Revisão de Dados Extraídos
              </h2>
              <p className="text-sm font-medium text-slate-500">{extractedData.summary || "Verifique os dados identificados pela IA antes de sincronizar."}</p>
            </div>
            <div className="flex gap-2">
              <button 
                onClick={() => setShowReview(false)}
                className="px-6 py-2 rounded-xl text-xs font-black uppercase text-slate-400 hover:text-slate-600 transition-colors"
                disabled={isSyncing}
              >
                Descartar
              </button>
              <button 
                onClick={handleSync}
                disabled={isSyncing}
                className="px-8 py-3 bg-slate-900 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-slate-800 transition-all shadow-lg hover:shadow-slate-900/20 active:scale-95 flex items-center gap-3 disabled:opacity-50"
              >
                {isSyncing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Database className="w-4 h-4" />}
                {isSyncing ? 'Sincronizando...' : 'Confirmar Sincronização'}
                {!isSyncing && <ArrowRight className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 relative z-10">
            {extractedData.records?.map((record: any, idx: number) => {
              const status = syncStatus?.find((s: any) => s.complemento === record.complemento);
              const isMatched = status ? status.matched : true;

              return (
                <div key={idx} className={`p-5 rounded-3xl border transition-all group shadow-sm ${status ? (status.matched ? 'bg-emerald-50 border-emerald-200' : 'bg-rose-50 border-rose-200') : 'bg-slate-50 border-slate-200 hover:border-brand-green/50 hover:bg-white'}`}>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest bg-white px-2 py-1 rounded-md border border-slate-100">{record.tipo_serviço || 'Registro'}</span>
                    <div className="flex items-center gap-1">
                      <div className={`w-1.5 h-1.5 rounded-full ${isMatched ? 'bg-brand-green' : 'bg-rose-500'}`} />
                      <span className={`text-[9px] font-black ${isMatched ? 'bg-brand-green/10 text-brand-green px-1.5 py-0.5 rounded' : 'bg-rose-100 text-rose-600 px-1.5 py-0.5 rounded'}`}>
                        {status ? (status.matched ? 'SINCRONIZADO' : 'NÃO ENCONTRADO') : 'CONFIÁVEL'}
                      </span>
                    </div>
                  </div>
                
                  <div className="space-y-3">
                    <div>
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest pl-1">Local / Imóvel</p>
                      <input 
                        type="text" 
                        defaultValue={record.complemento}
                        className="w-full bg-transparent border-none p-1 text-sm font-black text-slate-800 focus:ring-0 outline-none"
                      />
                    </div>
                    <div className="flex gap-4">
                      <div className="flex-1">
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest pl-1">Valor</p>
                        <input 
                          type="text" 
                          defaultValue={record.valor_estimado ? `R$ ${parseFloat(record.valor_estimado).toLocaleString('pt-BR')}` : ''}
                          className="w-full bg-transparent border-none p-1 text-sm font-black text-brand-gold focus:ring-0 outline-none"
                        />
                      </div>
                      <div className="flex-1">
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest pl-1">Data</p>
                        <input 
                          type="text" 
                          defaultValue={record.data_referencia}
                          className="w-full bg-transparent border-none p-1 text-sm font-bold text-slate-500 focus:ring-0 outline-none"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
            
            <button className="p-5 border-2 border-dashed border-slate-200 rounded-3xl flex flex-col items-center justify-center gap-2 hover:border-brand-gold hover:bg-brand-gold/[0.02] transition-all group">
              <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center group-hover:bg-brand-gold/20 transition-colors">
                <Plus className="w-4 h-4 text-slate-400 group-hover:text-brand-gold" />
              </div>
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Adicionar Registro</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
