'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchRelatoriosDiarios } from '@/app/actions/rdo.actions';
import {
  ClipboardList,
  Plus,
  ChevronRight,
  Search,
  Wifi,
  RefreshCw,
  FileDown,
  Loader2,
  CloudRain,
  Sun,
  ShieldCheck,
  History,
  Activity,
  Users,
  Building2,
} from 'lucide-react';
import Link from 'next/link';
import { Skeleton } from '@/components/ui/Skeleton';
import { get, set } from 'idb-keyval';
import { toast } from 'sonner';
import { createRelatorioDiario } from '@/app/actions/rdo.actions';
import { generateRDOPDF } from '@/lib/utils/pdf-generator';
import { useSandbox } from '@/context/SandboxContext';

export default function RDOPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [offlineBuffer, setOfflineBuffer] = useState<any[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const { isSandbox } = useSandbox();

  const { data: rdos, isLoading, refetch } = useQuery({
    queryKey: ['rdos', isSandbox],
    queryFn: () => fetchRelatoriosDiarios(undefined, isSandbox)
  });

  React.useEffect(() => {
    async function loadBuffer() {
      const buffer = await get('rdo-buffer') || [];
      setOfflineBuffer(buffer);
    }
    loadBuffer();
  }, []);

  const handleSync = async () => {
    if (isSyncing || offlineBuffer.length === 0) return;
    try {
      setIsSyncing(true);
      toast.info(`Sincronizando ${offlineBuffer.length} registros...`);
      const remaining = [...offlineBuffer];
      for (const item of [...offlineBuffer]) {
        const res = await createRelatorioDiario(item.payload, item.photos, item.insumos);
        if (res.success) {
          remaining.shift();
          await set('rdo-buffer', remaining);
          setOfflineBuffer([...remaining]);
        } else { break; }
      }
      if (remaining.length === 0) {
        toast.success('Sincronização concluída!');
        refetch();
      }
    } catch { toast.error('Erro na sincronização'); } finally { setIsSyncing(false); }
  };

  const [exportingId, setExportingId] = useState<string | null>(null);
  const handleExportPDF = async (rdo: any) => {
    try {
      setExportingId(rdo.id);
      await generateRDOPDF(rdo);
      toast.success('PDF gerado com sucesso.');
    } catch { toast.error('Erro ao gerar PDF.'); } finally { setExportingId(null); }
  };

  const filteredData = (rdos?.data || []).filter((r: any) =>
    r.responsavel_nome?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.ordens_servico?.numero_os?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.atividades_realizadas?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalEfetivo = (rdos?.data || []).reduce(
    (acc: number, curr: any) => acc + (Number(curr.efetivo_proprio) + Number(curr.efetivo_terceiro)), 0
  );
  const mediaEfetivo = Math.round(totalEfetivo / ((rdos?.data?.length || 1)));

  if (isLoading) return (
    <div className="space-y-4 max-w-7xl mx-auto p-4">
      <Skeleton className="h-16 w-full rounded-2xl" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-2xl" />)}
      </div>
      <Skeleton className="h-96 w-full rounded-2xl" />
    </div>
  );

  return (
    <div className="space-y-4 max-w-7xl mx-auto pb-24 animate-in fade-in duration-500">

      {/* BANNER DE SINCRONIZAÇÃO OFFLINE */}
      {offlineBuffer.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-100 rounded-xl">
              <Wifi className="w-4 h-4 text-amber-600 animate-pulse" />
            </div>
            <div>
              <p className="text-[13px] font-bold text-amber-800">
                {offlineBuffer.length} {offlineBuffer.length === 1 ? 'diário pendente' : 'diários pendentes'} de sincronização
              </p>
              <p className="text-[11px] text-amber-600 font-medium mt-0.5">Registros salvos localmente — sem conexão</p>
            </div>
          </div>
          <button
            onClick={handleSync}
            disabled={isSyncing}
            className="btn-secondary text-[12px] px-3 py-2 border-amber-200 text-amber-700 hover:bg-amber-100"
          >
            {isSyncing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            Sincronizar
          </button>
        </div>
      )}

      {/* HEADER */}
      <div className="page-header">
        <div className="space-y-1">
          <h1 className="text-[17px] font-bold text-gray-900 tracking-tight flex items-center gap-2.5">
            <ClipboardList className="w-5 h-5 text-[#10B981]" />
            Diário de Obra
            {isSandbox && (
              <span className="text-[11px] font-bold bg-rose-100 text-rose-600 px-2 py-0.5 rounded-full">
                Simulação
              </span>
            )}
          </h1>
          <p className="text-[12px] font-medium text-[#8E8E93]">Histórico de produtividade, ocorrências e controle SST</p>
        </div>
        <Link href="/rdo/novo" className="btn-primary text-[12px] px-4 py-2">
          <Plus className="w-4 h-4" />
          Novo Diário
        </Link>
      </div>

      {/* STATS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Diários Totais',    value: rdos?.data?.length || 0,  iconBg: 'bg-gray-100',    iconColor: 'text-gray-500',    Icon: History },
          { label: 'Efetivo Médio',     value: `${mediaEfetivo} op`,     iconBg: 'bg-blue-100',    iconColor: 'text-blue-600',    Icon: Users },
          { label: 'Conformidade',      value: '100%',                   iconBg: 'bg-emerald-100', iconColor: 'text-emerald-600', Icon: ShieldCheck },
          { label: 'Status Hub',        value: 'Online',                 iconBg: 'bg-gray-100',    iconColor: 'text-gray-400',    Icon: Activity },
        ].map((s, i) => (
          <div key={i} className="stat-card">
            <div className={`stat-card-icon ${s.iconBg}`}>
              <s.Icon className={`w-4 h-4 ${s.iconColor}`} />
            </div>
            <div>
              <p className="text-[11px] font-bold text-[#8E8E93] uppercase tracking-wider leading-none mb-1">{s.label}</p>
              <p className="text-[18px] font-bold text-gray-900 tabular-nums leading-none">{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* BUSCA */}
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8E8E93]" />
        <input
          className="input pl-10 py-2.5"
          placeholder="Buscar por responsável, O.S. ou atividade..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {/* TABELA */}
      <div className="bg-white border border-gray-200/60 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto max-h-[580px] overflow-y-auto no-scrollbar">
          <table className="table-technical">
            <thead className="sticky top-0 z-20">
              <tr>
                <th className="px-5 text-left">Data / Responsável</th>
                <th className="px-5 text-left">O.S. Vinculada</th>
                <th className="px-5">Efetivo</th>
                <th className="px-5">Condição Climática</th>
                <th className="px-5 text-right">Relatório</th>
              </tr>
            </thead>
            <tbody>
              {filteredData.map((r: any) => (
                <tr key={r.id}>
                  <td className="px-5 py-3.5">
                    <p className="text-[13px] font-bold text-gray-900 leading-none">
                      {new Date(r.data).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' })}
                    </p>
                    <p className="text-[11px] text-[#8E8E93] mt-1 font-medium">{r.responsavel_nome?.split(' ')[0] || 'Responsável'}</p>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2">
                      <Building2 className="w-3.5 h-3.5 text-[#8E8E93]" />
                      <span className="text-[13px] font-semibold text-[#10B981]">{r.ordens_servico?.numero_os || 'Avulso'}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-center">
                    <span className="text-[13px] font-bold text-gray-900 tabular-nums">
                      {Number(r.efetivo_proprio) + Number(r.efetivo_terceiro)}
                    </span>
                    <span className="text-[11px] text-[#8E8E93] ml-1">op</span>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center justify-center gap-1.5">
                      {r.clima?.toLowerCase().includes('chuva')
                        ? <CloudRain className="w-4 h-4 text-blue-500" />
                        : <Sun className="w-4 h-4 text-amber-500" />
                      }
                      <span className="text-[12px] font-medium text-[#8E8E93]">{r.clima || 'Estável'}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => handleExportPDF(r)}
                        disabled={exportingId === r.id}
                        className="p-2 text-[#8E8E93] hover:text-[#10B981] hover:bg-emerald-50 rounded-xl transition-all"
                      >
                        {exportingId === r.id
                          ? <Loader2 className="w-4 h-4 animate-spin text-[#10B981]" />
                          : <FileDown className="w-4 h-4" />
                        }
                      </button>
                      <Link href={`/rdo/${r.id}`} className="p-2 text-[#8E8E93] hover:text-gray-900 hover:bg-gray-100 rounded-xl transition-all">
                        <ChevronRight className="w-4 h-4" />
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredData.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-16 text-center">
                    <ClipboardList className="w-10 h-10 mx-auto text-gray-200 mb-3" />
                    <p className="text-[13px] font-medium text-[#8E8E93]">Nenhum diário registrado</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
