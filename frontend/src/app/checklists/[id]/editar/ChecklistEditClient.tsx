'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { ChecklistForm } from '@/components/forms/ChecklistForm';
import { useChecklist } from '@/hooks/useChecklists';
import { Loader2, AlertCircle } from 'lucide-react';

export default function ChecklistEditClient() {
  const { id } = useParams();
  const { data: checklist, isLoading, error } = useChecklist(id as string);

  if (isLoading) {
    return (
      <div className="h-[60vh] flex flex-col items-center justify-center space-y-4">
        <Loader2 className="w-12 h-12 text-brand-green animate-spin" />
        <p className="text-slate-500 font-bold italic">Carregando dados da inspeção...</p>
      </div>
    );
  }

  if (error || !checklist) {
    return (
      <div className="h-[60vh] flex flex-col items-center justify-center space-y-4 text-center">
        <div className="p-4 bg-rose-50 rounded-2xl">
          <AlertCircle className="w-12 h-12 text-rose-500" />
        </div>
        <h2 className="text-2xl font-black text-slate-800 tracking-tight">Checklist não encontrado</h2>
        <p className="text-slate-500 max-w-md">Não foi possível localizar os dados desta inspeção no servidor.</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto pb-20">
      <ChecklistForm initialData={checklist} />
    </div>
  );
}
