'use client';

import React from 'react';
import { ShieldAlert, RefreshCcw, Home } from 'lucide-react';
import Link from 'next/link';

interface ErrorFallbackProps {
  error: Error & { digest?: string };
  reset: () => void;
  isGlobal?: boolean;
}

export function ErrorFallback({ error, reset, isGlobal = false }: ErrorFallbackProps) {
  React.useEffect(() => {
    // Aqui no futuro será injetado: Sentry.captureException(error);
    console.error('Telemetria Capturada (Modo Seguro Ativado):', error);
  }, [error]);

  return (
    <div className={`flex flex-col items-center justify-center p-8 text-center animate-in zoom-in-95 duration-300 ${isGlobal ? 'min-h-screen bg-slate-50' : 'h-[60vh] bg-white rounded-3xl border border-rose-100 shadow-sm'}`}>
      <div className="p-4 bg-rose-50 text-rose-500 rounded-full mb-6">
        <ShieldAlert className="w-12 h-12" />
      </div>
      
      <h2 className="text-[16px] font-black text-slate-800 tracking-tighter uppercase mb-2">
        Erro de Comunicação Detectado
      </h2>
      <p className="text-[11px] text-slate-500 font-bold max-w-md mx-auto mb-8 uppercase tracking-wider">
        Uma inconsistência originou falha ao carregar os dados deste módulo. O evento foi protocolado para verificação técnica.
      </p>

      <div className="flex flex-col sm:flex-row items-center gap-4">
        <button
          onClick={() => reset()}
          className="flex items-center justify-center gap-2 bg-brand-accent text-white px-8 py-3.5 rounded-sm font-black text-[11px] uppercase tracking-widest hover:bg-emerald-700 transition-all duration-300 hover:shadow-lg active:scale-95"
        >
          <RefreshCcw className="w-4 h-4" />
          Tentar Novamente
        </button>
        
        {isGlobal && (
          <Link
            href="/"
            className="flex items-center justify-center gap-2 bg-white text-slate-700 border border-slate-200 px-8 py-3.5 rounded-sm font-black text-[11px] uppercase tracking-widest hover:bg-slate-50 transition-all duration-300 active:scale-95"
          >
            <Home className="w-4 h-4" />
            Retornar ao Menu
          </Link>
        )}
      </div>

      {process.env.NODE_ENV === 'development' && (
        <div className="mt-12 p-4 bg-slate-900 text-rose-300 rounded-xl text-left max-w-2xl overflow-x-auto w-full">
          <p className="font-mono text-xs font-bold uppercase tracking-wider mb-2 opacity-60">Log do Desenvolvedor:</p>
          <pre className="font-mono text-sm whitespace-pre-wrap">{error.message}</pre>
        </div>
      )}
    </div>
  );
}
