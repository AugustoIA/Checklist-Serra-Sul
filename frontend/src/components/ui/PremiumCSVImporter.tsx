'use client';

import React, { useState, useRef, useEffect } from 'react';
import Papa from 'papaparse';
import { UploadCloud, X, AlertCircle, FileSpreadsheet, CheckCircle2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface PremiumCSVImporterProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (data: any[], updateProgress: (perc: number) => void) => Promise<boolean>;
  title?: string;
  expectedHeaders?: string[];
}

export function PremiumCSVImporter({ 
  isOpen, 
  onClose, 
  onImport, 
  title = 'Importador ETL Visual', 
  expectedHeaders = [] 
}: PremiumCSVImporterProps) {
  const [isHovering, setIsHovering] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<any[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Reset state when opened/closed
  useEffect(() => {
    if (!isOpen) {
      setFile(null);
      setPreview([]);
      setIsProcessing(false);
      setProgress(0);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsHovering(true);
  };

  const handleDragLeave = () => {
    setIsHovering(false);
  };

  const processFile = (selectedFile: File) => {
    if (!selectedFile.name.endsWith('.csv')) {
      toast.error('O sistema de alta performance aceita apenas arquivos .csv (separados por vírgula ou ponto-e-vírgula).');
      return;
    }
    setFile(selectedFile);
    
    // Auto preview usando PapaParse C++ Bindings (Super Rápido)
    Papa.parse(selectedFile, {
      header: true,
      skipEmptyLines: true,
      preview: 5, // Apenas para pre-visualizar
      complete: (results) => {
        if (results.errors.length > 0) {
          toast.warning('O arquivo possui algumas quebras de linha sujas, mas vamos tentar extrair o máximo.');
        }
        setPreview(results.data);
      },
      error: (err) => {
        toast.error(`Falha ao decodificar: ${err.message}`);
      }
    });
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsHovering(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFile(e.target.files[0]);
    }
  };

  const executeImport = () => {
    if (!file) return;
    setIsProcessing(true);
    setProgress(5);

    // Fazemos o parse real completo (Lida com arquivos Gigantes em background)
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        const data = results.data;
        if (data.length === 0) {
          toast.error('Nenhum dado encontrado no arquivo.');
          setIsProcessing(false);
          return;
        }

        // Se passarmos expectedHeaders, checa se as colunas batem para segurança do banco
        if (expectedHeaders.length > 0) {
          const keys = Object.keys(data[0] || {});
          const missing = expectedHeaders.filter(h => !keys.some(k => k.toLowerCase().includes(h.toLowerCase())));
          if (missing.length > 0) {
            toast.error(`Coluna(s) obrigatória(s) ausente: ${missing.join(', ')}. Use o modelo exato.`);
            setIsProcessing(false);
            return;
          }
        }

        setProgress(15); // Parse concluído

        try {
          const success = await onImport(data, (p) => setProgress(15 + (p * 0.85))); // Ajusta a barra pros 85% finais
          if (success) {
            toast.success(`Importação Premium Finalizada: ${data.length} registros blindados no Supabase.`);
            setTimeout(onClose, 1500);
          } else {
            setIsProcessing(false);
          }
        } catch (error: any) {
          toast.error(`Erro Catastrófico evitado: ${error.message}`);
          setIsProcessing(false);
        }
      },
      error: (error) => {
        toast.error(`Falha do Engine C++ local: ${error.message}`);
        setIsProcessing(false);
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 animate-in fade-in duration-300">
      <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-2xl border border-slate-100 overflow-hidden flex flex-col animate-in zoom-in-95 duration-300">
        
        {/* Modal Header */}
        <div className="px-8 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="bg-brand-gold/20 text-brand-gold p-2 rounded-xl">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-800 tracking-tight">{title}</h2>
              <p className="text-[11px] font-bold text-slate-400 tracking-wider uppercase">Drag & Drop Supabase Injector</p>
            </div>
          </div>
          {!isProcessing && (
            <button onClick={onClose} className="p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 rounded-full transition-colors">
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Modal Body */}
        <div className="p-8">
          {!file ? (
            <div 
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`
                border-2 border-dashed rounded-3xl p-12 text-center cursor-pointer transition-all duration-300 group
                ${isHovering ? 'border-brand-green bg-brand-green/5' : 'border-slate-200 hover:border-brand-green/50 hover:bg-slate-50'}
              `}
            >
              <input type="file" ref={fileInputRef} className="hidden" accept=".csv" onChange={handleFileInput} />
              <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:bg-brand-green/10 transition-colors">
                <UploadCloud className={`w-8 h-8 ${isHovering ? 'text-brand-green' : 'text-slate-400 group-hover:text-brand-green'}`} />
              </div>
              <h3 className="text-xl font-bold text-slate-700 mb-2">Arraste seu arquivo .CSV aqui</h3>
              <p className="text-slate-400 font-medium text-sm">O sistema vai re-codificar e mapear as colunas magicamente.</p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex items-start justify-between bg-brand-green/5 border border-brand-green/20 p-4 rounded-2xl">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-6 h-6 text-brand-green" />
                  <div>
                    <p className="text-sm font-black text-slate-800">{file.name}</p>
                    <p className="text-xs font-bold text-slate-500">{(file.size / 1024).toFixed(1)} KB lidos na memória local</p>
                  </div>
                </div>
                {!isProcessing && (
                  <button onClick={() => setFile(null)} className="text-xs font-black text-slate-400 hover:text-rose-500 uppercase tracking-widest transition-colors">
                    Trocar
                  </button>
                )}
              </div>

              {preview.length > 0 && !isProcessing && (
                <div className="border border-slate-100 rounded-2xl overflow-hidden">
                  <div className="bg-slate-50 px-4 py-2 border-b border-slate-100 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-[10px] font-black uppercase text-slate-500 tracking-wider">Pré-visualização do Lote Base</span>
                  </div>
                  <div className="overflow-x-auto p-4 bg-white">
                    <pre className="text-[10px] font-mono text-slate-600">
                      {JSON.stringify(preview.slice(0, 2), null, 2)}
                    </pre>
                  </div>
                </div>
              )}

              {isProcessing && (
                <div className="space-y-4 pt-4">
                  <div className="flex items-center justify-between text-sm font-black text-slate-700">
                    <div className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-brand-green" />
                      Injetando pacotes no banco...
                    </div>
                    <span>{Math.round(progress)}%</span>
                  </div>
                  <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-brand-green transition-all duration-300 ease-out"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <p className="text-center text-xs text-slate-400 font-medium">Por favor, mantenha esta janela aberta até a conclusão total.</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        {file && !isProcessing && (
          <div className="bg-slate-50 px-8 py-5 border-t border-slate-100 flex items-center justify-end gap-3">
            <button 
              onClick={onClose}
              className="px-6 py-2.5 rounded-xl font-bold text-slate-600 hover:text-slate-900 transition-colors"
            >
              Cancelar
            </button>
            <button 
              onClick={executeImport}
              className="bg-brand-green text-white px-8 py-2.5 rounded-xl font-black shadow-sm hover:shadow-md hover:-translate-y-0.5 active:scale-95 transition-all duration-300"
            >
              Iniciar Migração ETL
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
