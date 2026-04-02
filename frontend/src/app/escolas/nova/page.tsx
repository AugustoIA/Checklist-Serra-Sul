import React from 'react';
import { SchoolInspectionForm } from '@/components/forms/SchoolInspectionForm';

export const metadata = {
  title: 'Nova Inspeção Escolar | Serra Sul',
  description: 'Registro de ambientes, blocos e problemas em unidades escolares.',
};

export default function NovaInspeccaoPage() {
  return (
    <div className="max-w-7xl mx-auto py-8">
      <div className="mb-8">
         <div className="flex items-center gap-2 mb-2">
            <span className="h-[1px] w-8 bg-brand-gold" />
            <p className="text-[10px] font-black text-brand-gold uppercase tracking-[0.3em]">Ambiente Seguro</p>
         </div>
         <h1 className="text-4xl font-black text-slate-900 tracking-tight italic">
            Formulário de <span className="text-brand-green">Inspeção Escolar</span>
         </h1>
      </div>

      <SchoolInspectionForm />
    </div>
  );
}
