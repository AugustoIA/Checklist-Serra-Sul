'use client';

import React from 'react';
import { useChecklist } from '@/hooks/useChecklists';
import { useParams } from 'next/navigation';
import { 
  ChevronLeft, 
  Calendar, 
  MapPin, 
  User, 
  Printer, 
  FileEdit,
  CheckCircle2,
  Info,
  Building
} from 'lucide-react';
import Link from 'next/link';
import { CHECKLIST_DATA } from '@/lib/checklist-data';

export default function ChecklistDetailClient() {
  const { id } = useParams();
  const { data: cl, isLoading, error } = useChecklist(id as string);

  if (isLoading) return <div className="p-10 text-center text-slate-500 font-bold animate-pulse">Carregando detalhes...</div>;
  if (error || !cl) return <div className="p-10 text-center text-rose-500 font-bold">Checklist não encontrado.</div>;

  const itens = cl.itens_json || {};
  const totalItens = Object.keys(itens).length;

  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-20 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Header Actions */}
      <div className="flex items-center justify-between">
        <Link 
          href="/checklists"
          className="flex items-center gap-2 text-slate-500 hover:text-slate-800 font-bold transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
          Voltar para Lista
        </Link>
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-5 py-2.5 bg-white border border-slate-200 rounded-xl font-bold text-slate-700 hover:bg-slate-50 transition-colors shadow-sm">
            <Printer className="w-4 h-4" />
            Imprimir PDF
          </button>
          <button className="flex items-center gap-2 px-5 py-2.5 bg-brand-green text-white rounded-xl font-bold hover:bg-emerald-700 transition-colors shadow-lg shadow-brand-green/20">
            <FileEdit className="w-4 h-4" />
            Editar Checklist
          </button>
        </div>
      </div>

      {/* Main Info Card */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden border-t-[8px] border-t-brand-green">
        <div className="p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-50 text-brand-green rounded-full text-[10px] font-black uppercase tracking-widest">
                <CheckCircle2 className="w-3 h-3" />
                Sincronizado via Supabase
              </div>
              <h1 className="text-4xl font-black text-slate-800 tracking-tight">{cl.num_checklist}</h1>
              <p className="text-slate-500 font-medium flex items-center gap-2 italic">
                Criad em {new Date(cl.created_at).toLocaleString('pt-BR')}
              </p>
            </div>
            
            <div className="grid grid-cols-2 gap-x-8 gap-y-4">
              <div className="space-y-1">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Data Inspecção</p>
                <p className="text-sm font-bold text-slate-700 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-slate-400" />
                  {new Date(cl.data_inspecao).toLocaleDateString('pt-BR')}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Fiscal/Eng.</p>
                <p className="text-sm font-bold text-slate-700 flex items-center gap-2">
                  <User className="w-4 h-4 text-slate-400" />
                  {cl.fiscal || 'N/A'}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Modelo</p>
                <p className="text-sm font-bold text-slate-700 flex items-center gap-2 uppercase">
                  <Building className="w-4 h-4 text-slate-400" />
                  {cl.modelo || 'OUTROS'}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Escopo</p>
                <p className="text-sm font-bold text-slate-700 flex items-center gap-2">
                  <Info className="w-4 h-4 text-slate-400" />
                  {cl.tipo_escopo || 'N/A'}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-8 border-t border-slate-100">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-slate-50 rounded-2xl text-slate-400">
                <MapPin className="w-6 h-6" />
              </div>
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Localização</p>
                <p className="text-xl font-bold text-slate-800">{cl.complemento}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Itens List Summary */}
      <div className="space-y-6">
        <h3 className="text-xl font-black text-slate-800 flex items-center gap-3">
          Itens de Manutenção Identificados
          <span className="px-3 py-1 bg-slate-100 rounded-full text-sm font-bold text-slate-500">
            {totalItens}
          </span>
        </h3>

        <div className="space-y-4">
          {Object.entries(CHECKLIST_DATA).map(([key, section]) => {
            // Find items from this section that are checked in the checklist
            const checkedInSection: any[] = [];
            
            const findAndAdd = (items: any[]) => {
              items.forEach(item => {
                if (itens[item.id]) {
                  checkedInSection.push({ ...item, ...itens[item.id] });
                }
              });
            };

            if (section.items) findAndAdd(section.items);
            if (section.subsections) {
              Object.values(section.subsections).forEach(sub => findAndAdd(sub.items));
            }

            if (checkedInSection.length === 0) return null;

            return (
              <div key={key} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="bg-slate-50/50 px-6 py-4 flex items-center gap-3 border-b border-slate-100">
                  <span className="text-xl">{section.icon}</span>
                  <h4 className="font-black text-slate-700 text-sm uppercase tracking-wider">{section.title}</h4>
                </div>
                <div className="divide-y divide-slate-50">
                  {checkedInSection.map((item, idx) => (
                    <div key={idx} className="px-6 py-4 flex items-center justify-between group hover:bg-slate-50/50 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="w-2 h-2 rounded-full bg-brand-green" />
                        <span className="text-sm font-bold text-slate-700">{item.text}</span>
                      </div>
                      {item.qty && (
                        <span className="px-3 py-1 bg-slate-100 rounded-lg text-xs font-black text-slate-500">
                          Qtd: {item.qty}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        
        {cl.observacoes && (
          <div className="bg-slate-50 p-6 rounded-3xl border border-slate-200 space-y-2">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <Info className="w-3 h-3" />
              Observações Adicionais
            </p>
            <p className="text-slate-700 font-medium whitespace-pre-wrap leading-relaxed">{cl.observacoes}</p>
          </div>
        )}
      </div>
    </div>
  );
}
