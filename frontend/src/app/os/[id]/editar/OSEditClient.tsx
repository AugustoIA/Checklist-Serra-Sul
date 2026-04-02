'use client';

import React from 'react';
import { OSForm } from '@/components/forms/OSForm';
import { useParams, useRouter } from 'next/navigation';
import { useOrder } from '@/hooks/useOS';

export default function OSEditClient() {
  const { id } = useParams();
  const router = useRouter();

  const { data: os, isLoading, error } = useOrder(id as string);

  if (isLoading) return <div className="p-10 flex min-h-screen items-center justify-center text-slate-500 font-bold animate-pulse">Carregando Motor Financeiro para Edição...</div>;
  if (error || !os) return <div className="p-10 flex min-h-screen items-center justify-center text-rose-500 font-bold">Ordem de Serviço não encontrada.</div>;

  return (
    <div className="min-h-screen bg-slate-50">
      <OSForm initialData={os} isEditMode={true} />
    </div>
  );
}
