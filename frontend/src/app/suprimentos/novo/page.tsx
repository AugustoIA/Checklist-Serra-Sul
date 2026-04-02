'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronLeft, FileText } from 'lucide-react';
import { RequisicaoForm } from '@/components/forms/RequisicaoForm';

export default function NovaRequisicaoPage() {
  return (
    <div className="space-y-8 max-w-4xl mx-auto pb-10 animate-in fade-in duration-500">
      <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-5 text-emerald-600">
          <FileText className="w-32 h-32" />
        </div>
        
        <div className="flex items-center gap-4 relative z-10 mb-4">
          <Link href="/suprimentos" className="p-2 hover:bg-slate-100 rounded-xl transition-colors">
            <ChevronLeft className="w-6 h-6 text-slate-400" />
          </Link>
          <div className="flex flex-col">
            <h2 className="text-2xl font-black text-slate-800">Nova Requisição de Canteiro</h2>
            <p className="text-sm font-medium text-slate-400">Alimente o funil do BackOffice do Almoxarifado/Compras com pedidos da Obra.</p>
          </div>
        </div>
      </div>

      <RequisicaoForm />
    </div>
  );
}
