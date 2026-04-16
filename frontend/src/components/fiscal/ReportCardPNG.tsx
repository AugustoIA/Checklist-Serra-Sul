'use client';

import React from 'react';
import { CheckCircle2, Circle, Clock, Camera, FileText } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface ReportCardPNGProps {
  data: any;
  fiscalName: string;
}

export const ReportCardPNG = React.forwardRef<HTMLDivElement, ReportCardPNGProps>(({ data, fiscalName }, ref) => {
  const activities = [
    { key: 'fmds', label: 'FMDS' },
    { key: 'inspecao', label: 'Inspeção' },
    { key: 'planejamento', label: 'Planejamento do Dia' },
    { key: 'verif_materiais', label: 'Verificação de Materiais' },
    { key: 'verif_mao_obra', label: 'Verificação de Mão-de-obra' },
    { key: 'verif_equipamentos', label: 'Verificação de Equipamentos' },
    { key: 'prog_amanha', label: 'Programação dia seguinte' },
    { key: 'info_cliente', label: 'Informa Cliente' },
    { key: 'analise_projeto', label: 'Análise do Projeto' },
    { key: 'apoio_operacao', label: 'Apoio da Operação' },
    { key: 'aprovacao_rdo', label: 'Aprovação de RDO' },
    { key: 'visita_orcamento', label: 'Visita para Orçamento' },
  ];

  return (
    <div 
      ref={ref}
      className="w-[450px] bg-white p-8 border border-gray-100 shadow-2xl flex flex-col gap-6 font-sans text-slate-800"
      style={{ minHeight: '800px' }}
    >
      {/* Header */}
      <div className="flex justify-between items-start border-b border-gray-100 pb-6">
        <div>
          <h1 className="text-2xl font-black tracking-tighter text-slate-900 leading-none">
            SERRA <span className="text-[#ECB11F]">SUL</span>
          </h1>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mt-2">
            Diário de Bordo do Fiscal
          </p>
        </div>
        <div className="text-right">
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-widest leading-none">Data</p>
          <p className="text-[15px] font-black text-[#007AFF] mt-1 tabular-nums">
            {format(new Date(), 'dd/MM/yyyy')}
          </p>
        </div>
      </div>

      {/* Fiscal Info */}
      <div className="bg-[#F8F9FA] rounded-2xl p-5 border border-gray-100">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Fiscal Responsável</p>
            <p className="text-[14px] font-bold text-slate-800 truncate">{fiscalName}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase mb-1 flex items-center gap-1.5">
              <Clock className="w-3 h-3" /> Horário
            </p>
            <p className="text-[14px] font-bold text-slate-800 tabular-nums">
              {data.hora_inicio || '--:--'} • {data.hora_fim || 'Ativo'}
            </p>
          </div>
        </div>
      </div>

      {/* Routine Blocks */}
      <div>
        <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.15em] mb-4 flex items-center gap-2">
           <CheckCircle2 className="w-3.5 h-3.5" /> Atividade e Rotina
        </h3>
        <div className="grid grid-cols-1 gap-2.5">
          {activities.map((item) => {
            const isDone = data.status_atividades?.[item.key];
            return (
              <div 
                key={item.key} 
                className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
                  isDone ? 'bg-emerald-50/50 border-emerald-100' : 'bg-gray-50/30 border-gray-100 opacity-60'
                }`}
              >
                <span className={`text-xs font-semibold ${isDone ? 'text-emerald-700' : 'text-slate-500'}`}>
                  {item.label}
                </span>
                {isDone ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 stroke-[2.5px]" />
                ) : (
                  <Circle className="w-4 h-4 text-gray-300 stroke-[2px]" />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Relato */}
      {data.relatorio_texto && (
        <div className="mt-2">
          <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.15em] mb-3 flex items-center gap-2">
            <FileText className="w-3.5 h-3.5" /> Relatório Descritivo
          </h3>
          <div className="p-4 bg-amber-50/20 border border-amber-100 rounded-2xl">
            <p className="text-[12px] leading-relaxed font-medium text-slate-700">
              {data.relatorio_texto}
            </p>
          </div>
        </div>
      )}

      {/* Fotos */}
      {data.fotos && data.fotos.length > 0 && (
        <div className="mt-2">
          <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.15em] mb-3 flex items-center gap-2">
            <Camera className="w-3.5 h-3.5" /> Evidências Fotográficas
          </h3>
          <div className="grid grid-cols-2 gap-3">
            {data.fotos.slice(0, 4).map((url: string, idx: number) => (
              <div key={idx} className="aspect-video rounded-xl overflow-hidden border border-gray-100 shadow-sm bg-gray-50">
                <img src={url} alt={`Evidência ${idx + 1}`} className="w-full h-full object-cover" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Footer Branding */}
      <div className="mt-auto pt-8 border-t border-gray-100 text-center">
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.25em]">
          Gerado via <span className="text-[#007AFF]">iOS Engineering Platform</span>
        </p>
      </div>
    </div>
  );
});

ReportCardPNG.displayName = 'ReportCardPNG';
