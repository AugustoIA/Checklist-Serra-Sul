'use client';

import React from 'react';
import { RDOForm } from '@/components/forms/RDOForm';
import { ChevronLeft, ClipboardList } from 'lucide-react';
import Link from 'next/link';

export default function NovoRDOPage() {
  return (
    <div className="max-w-4xl mx-auto pb-10 animate-in fade-in duration-700">
      
      {/* Header Compacto (Ideal para Mobile) */}
      <div className="flex items-center justify-between mb-8 px-2">
        <Link href="/rdo" className="flex items-center gap-2 text-slate-400 font-bold hover:text-slate-600 transition-colors">
          <ChevronLeft className="w-5 h-5" />
          Voltar
        </Link>
        <div className="flex items-center gap-2">
          <div className="bg-emerald-100 p-2 rounded-xl">
             <ClipboardList className="w-4 h-4 text-emerald-600" />
          </div>
          <span className="text-xs font-black text-slate-800 uppercase tracking-widest">RDO Digital</span>
        </div>
      </div>

      <div className="px-2">
        <h1 className="text-3xl font-black text-slate-800 tracking-tight mb-2">Relatório Diário</h1>
        <p className="text-sm font-medium text-slate-400 mb-8">Registre o que aconteceu no canteiro hoje.</p>
        
        <RDOForm />
      </div>

    </div>
  );
}
