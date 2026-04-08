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
            <h2 className="text-2xl font-bold text-slate-800">Acesso Restrito</h2>
            <p className="text-slate-500 font-medium max-w-sm mx-auto">
                Sua conta não possui permissão para acessar o Centro de Inteligência.
            </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileChange} 
        className="hidden" 
        accept=".pdf,image/*,.xlsx"
      />

      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-slate-200 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-slate-500 text-[10px] font-bold uppercase tracking-widest">
            <Sparkles className="w-3 h-3 text-brand-gold" />
            Processamento de Dados
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Centro de Inteligência</h1>
          <p className="text-sm text-slate-500 max-w-xl">
            Transforme tabelas impressas, PDFs e fotos em dados estruturados instantaneamente.
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 rounded-md text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors">
            <History className="w-4 h-4" />
            Histórico
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upload Column */}
        <div className="lg:col-span-2 space-y-4">
          <div 
            className={`
              relative cursor-pointer border border-dashed rounded-md transition-colors 
              ${isUploading ? 'border-brand-green bg-emerald-50/50' : 'border-slate-300 hover:border-brand-green bg-slate-50 hover:bg-slate-50/50'}
              p-8 text-center flex flex-col items-center justify-center min-h-[240px]
            `}
            onClick={() => !isUploading && triggerUpload()}
          >
            {isUploading ? (
              <div className="flex flex-col items-center justify-center space-y-3">
                <Loader2 className="w-8 h-8 text-brand-green animate-spin" />
                <p className="text-sm font-semibold text-slate-700">Analisando documentos...</p>
                <div className="w-32 h-1 bg-slate-200 rounded-full overflow-hidden mt-2">
                  <div className="h-full bg-brand-green animate-pulse w-full" />
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="w-12 h-12 bg-white border border-slate-200 rounded flex items-center justify-center mx-auto shadow-sm">
                  <Upload className="w-5 h-5 text-slate-600" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-slate-900">Selecionar ou arrastar arquivo</h3>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto">
                    Suporte para PDF, XLSX e Imagens (PNG/JPG).
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Quick Tips */}
          <div className="bg-slate-50 border border-slate-200 rounded-md p-4 flex items-start gap-4">
            <div className="w-8 h-8 bg-white border border-slate-200 rounded flex items-center justify-center flex-shrink-0">
              <Info className="w-4 h-4 text-slate-500" />
            </div>
            <div className="space-y-1 mt-1">
              <h4 className="font-semibold text-xs text-slate-900">Como funciona?</h4>
              <p className="text-xs text-slate-500 leading-relaxed max-w-lg">
                O motor de OCR identifica imóveis, valores e cronogramas automaticamente independentemente do layout do arquivo. Revise os dados antes da sincronização.
              </p>
            </div>
          </div>
        </div>

        {/* Sidebar Status/Previous */}
        <div className="space-y-4">
          <div className="bg-white rounded-md border border-slate-200 p-5 space-y-5">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <Database className="w-4 h-4 text-slate-400" />
              Estado da Base
            </h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-slate-50 rounded border border-slate-100">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Total de Casas</p>
                <p className="text-sm font-bold text-slate-900">{stats.total} <span className="text-[10px] font-normal text-slate-400">UND</span></p>
              </div>
              <div className="flex items-center justify-between p-3 bg-slate-50 rounded border border-slate-100">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Disponíveis</p>
                <p className="text-sm font-bold text-slate-900">{stats.disponiveis} <span className="text-[10px] font-normal text-slate-400">UND</span></p>
              </div>
              <div className="flex items-center justify-between p-3 bg-slate-50 rounded border border-slate-100">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Em Obras</p>
                <p className="text-sm font-bold text-slate-900">{stats.emObras} <span className="text-[10px] font-normal text-slate-400">UND</span></p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Review Section (Conditional) */}
      {showReview && extractedData && (
        <div className="bg-white rounded-md border border-slate-200 mt-6 animate-in slide-in-from-bottom-4 duration-300">
          <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-slate-50/50 rounded-t-md">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-brand-green" />
              <div>
                <h2 className="text-sm font-bold text-slate-900">Revisão de Extração</h2>
                <p className="text-xs text-slate-500">{extractedData.summary || "Verifique os registros abaixo antes de importar para o banco."}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button 
                onClick={() => setShowReview(false)}
                className="px-3 py-1.5 rounded-md text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
                disabled={isSyncing}
              >
                Cancelar
              </button>
              <button 
                onClick={handleSync}
                disabled={isSyncing}
                className="px-4 py-1.5 bg-slate-900 text-white rounded-md text-xs font-semibold hover:bg-slate-800 transition-colors flex items-center gap-2 disabled:opacity-50"
              >
                {isSyncing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Database className="w-3.5 h-3.5" />}
                {isSyncing ? 'Sincronizando...' : 'Sincronizar Dados'}
              </button>
            </div>
          </div>

          <div className="p-0 overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Tipo</th>
                  <th className="px-4 py-3">Local / Imóvel</th>
                  <th className="px-4 py-3">Valor Estimado</th>
                  <th className="px-4 py-3">Data Ref.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {extractedData.records?.map((record: any, idx: number) => {
                  const status = syncStatus?.find((s: any) => s.complemento === record.complemento);
                  const isMatched = status ? status.matched : true;

                  return (
                    <tr key={idx} className="hover:bg-slate-50/50 transition-colors group">
                      <td className="px-4 py-2.5">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold ${isMatched ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                          {status ? (status.matched ? 'SINCRONIZADO' : 'NÃO ENCONTRADO') : 'CONFIÁVEL'}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-slate-600 font-medium">
                        {record.tipo_serviço || 'ND'}
                      </td>
                      <td className="px-4 py-2.5">
                        <input 
                          type="text" 
                          defaultValue={record.complemento}
                          className="w-full bg-transparent border border-transparent hover:border-slate-300 focus:border-brand-green focus:ring-1 focus:ring-brand-green rounded px-2 py-1 text-xs font-semibold text-slate-900 outline-none"
                        />
                      </td>
                      <td className="px-4 py-2.5">
                        <input 
                          type="text" 
                          defaultValue={record.valor_estimado ? `R$ ${parseFloat(record.valor_estimado).toLocaleString('pt-BR')}` : ''}
                          className="w-full bg-transparent border border-transparent hover:border-slate-300 focus:border-brand-green focus:ring-1 focus:ring-brand-green rounded px-2 py-1 text-xs font-medium text-slate-900 outline-none"
                        />
                      </td>
                      <td className="px-4 py-2.5">
                        <input 
                          type="text" 
                          defaultValue={record.data_referencia}
                          className="w-full bg-transparent border border-transparent hover:border-slate-300 focus:border-brand-green focus:ring-1 focus:ring-brand-green rounded px-2 py-1 text-xs text-slate-500 outline-none"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            
            <div className="p-3 border-t border-slate-200 bg-slate-50/50">
              <button className="flex items-center justify-center gap-2 w-full py-2 border border-dashed border-slate-300 rounded text-xs font-semibold text-slate-500 hover:text-slate-700 hover:border-slate-400 hover:bg-slate-100 transition-colors">
                <Plus className="w-3.5 h-3.5" />
                Adicionar Linha Manual
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
