import React from 'react';
import { SchoolInspectionForm } from '@/components/forms/SchoolInspectionForm';

export const metadata = {
  title: 'Nova Inspeção Escolar | Serra Sul',
  description: 'Registro de ambientes, blocos e problemas em unidades escolares.',
};

export default function NovaInspeccaoPage() {
  return (
    <div className="max-w-[1600px] mx-auto py-4">
      <SchoolInspectionForm />
    </div>
  );
}
