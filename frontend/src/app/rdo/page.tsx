'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchRelatoriosDiarios } from '@/app/actions/rdo.actions';
import { 
  ClipboardList, 
  Plus, 
  Sun, 
  CloudRain, 
  ChevronRight, 
  Search, 
  Building2,
  Wifi,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  FileDown,
  Loader2,
  Calendar
} from 'lucide-react';
import Link from 'next/link';
import { Skeleton } from '@/components/ui/Skeleton';
import { get, set, del } from 'idb-keyval';
import { toast } from 'sonner';
import { createRelatorioDiario } from '@/app/actions/rdo.actions';
import { generateRDOPDF } from '@/lib/utils/pdf-generator';
import { useSandbox } from '@/context/SandboxContext';
import { Beaker } from 'lucide-react';

export default function RDOPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [offlineBuffer, setOfflineBuffer] = useState<any[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  
  const { isSandbox } = useSandbox();
  
  const { data: rdos, isLoading, refetch } = useQuery({
    queryKey: ['rdos', isSandbox],
    queryFn: () => fetchRelatoriosDiarios(undefined, isSandbox)
  });

  // Carregar buffer offline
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
      toast.info(`Sincronizando ${offlineBuffer.length} registros pendentes...`);
      
      const remaining = [...offlineBuffer];
      const itemsToSync = [...offlineBuffer];
      
      for (const item of itemsToSync) {
        const res = await createRelatorioDiario(item.payload, item.photos, item.insumos);
        if (res.success) {
          remaining.shift();
          await set('rdo-buffer', remaining);
          setOfflineBuffer([...remaining]);
        } else {
          toast.error(`Falha ao sincronizar registro de ${new Date(item.timestamp).toLocaleDateString()}`);
          break; // Para no primeiro erro para evitar perda de ordem/dados
        }
      }

      if (remaining.length === 0) {
        toast.success('Todos os dados foram sincronizados! ✨');
        refetch();
      }
    } catch (err) {
      toast.error('Erro crítico na sincronização.');
    } finally {
      setIsSyncing(false);
    }
  };

  const [exportingId, setExportingId] = useState<string | null>(null);

  const handleExportPDF = async (rdo: any) => {
    try {
      setExportingId(rdo.id);
      toast.info('Gerando PDF Profissional...');
      await generateRDOPDF(rdo);
      toast.success('PDF gerado com sucesso! 📄');
    } catch (err) {
      toast.error('Erro ao gerar PDF: ' + (err instanceof Error ? err.message : 'Desconhecido'));
    } finally {
      setExportingId(null);
    }
  };

  const filteredData = (rdos?.data || []).filter((r: any) => 
    r.responsavel_nome?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.atividades_realizadas?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.ordens_servico?.numero_os?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (isLoading) {
    return (
      <div className="space-y-8 max-w-7xl mx-auto pb-10 mt-6 animate-in fade-in duration-500">
        <Skeleton className="h-20 w-full rounded-3xl" />
        <Skeleton className="h-[500px] w-full rounded-3xl" />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-10 animate-in fade-in duration-500">
      
      {/* Sync Banner (Fase 10) */}
      {offlineBuffer.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 p-6 rounded-[2rem] flex flex-col md:flex-row items-center justify-between gap-4 animate-in slide-in-from-top duration-500 shadow-lg shadow-amber-900/5">
           <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-amber-500 text-white rounded-2xl flex items-center justify-center animate-pulse">
                 <Wifi className="w-6 h-6" />
              </div>
              <div>
                 <h4 className="text-lg font-black text-amber-900 italic tracking-tight">Modo Offline Detectado</h4>
                 <p className="text-sm font-medium text-amber-700">Existem <strong>{offlineBuffer.length} diários</strong> salvos localmente aguardando envio para o servidor.</p>
              </div>
           </div>
           <button 
            onClick={handleSync}
            disabled={isSyncing}
            className="w-full md:w-auto px-10 py-4 bg-amber-600 text-white rounded-2xl font-black flex items-center justify-center gap-3 hover:bg-amber-700 transition-all active:scale-95 shadow-md"
           >
              {isSyncing ? <RefreshCw className="w-5 h-5 animate-spin" /> : <RefreshCw className="w-5 h-5" />}
              {isSyncing ? 'Sincronizando...' : 'Sincronizar Agora'}
           </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <h1 className={`text-3xl font-black tracking-tight flex items-center gap-3 ${isSandbox ? 'text-rose-600' : 'text-slate-800'}`}>
            {isSandbox ? <Beaker className="w-8 h-8" /> : <ClipboardList className="w-8 h-8 text-emerald-600" />}
            {isSandbox ? 'Ambiente de Testes (Treinamento)' : 'Histórico de Diários (RDO)'}
          </h1>
          <p className="text-slate-500 font-medium tracking-tight">
            {isSandbox 
              ? 'Área segura para simulações e treinamento operacional.' 
              : 'Registro cronológico de produtividade e eventos em campo.'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/rdo/novo"
            className="flex items-center justify-center gap-2 bg-emerald-700 text-white px-8 py-4 rounded-3xl font-black hover:bg-emerald-800 transition-all hover:shadow-[0_15px_40px_rgba(5,150,105,0.3)] active:scale-95"
          >
            <Plus className="w-5 h-5" /> Iniciar RDO de Hoje
          </Link>
        </div>
      </div>

      {/* Busca */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 w-5 h-5 pointer-events-none" />
          <input 
            type="text" 
            placeholder="Buscar por O.S, Engenheiro ou Resumo..." 
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full bg-slate-50 border-none px-12 py-3 rounded-2xl font-bold text-slate-800 focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>
      </div>

      {/* Lista de RDOs (Cartões Mobile-Friendly) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredData.length === 0 ? (
          <div className="col-span-full py-20 text-center text-slate-300 font-black uppercase tracking-widest bg-slate-50 rounded-[3rem] border-2 border-dashed border-slate-100 italic">
             Nenhum Diário Encontrado.
          </div>
        ) : (
          filteredData.map((r: any) => (
            <div key={r.id} className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm hover:shadow-xl hover:translate-y-[-4px] transition-all group flex flex-col justify-between">
              
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 text-slate-400 font-black text-[10px] uppercase tracking-widest">
                    <Calendar className="w-3 h-3" />
                    {new Date(r.data).toLocaleDateString('pt-BR', { weekday: 'long' })}
                  </div>
                  <div className="px-3 py-1 bg-slate-100 text-slate-600 rounded-lg text-[9px] font-black uppercase tracking-widest">
                    {r.clima}
                  </div>
                </div>

                <div>
                   <h3 className="text-xl font-black text-slate-800 tracking-tight leading-none mb-1">
                     {new Date(r.data).toLocaleDateString('pt-BR')}
                   </h3>
                   {r.ordens_servico?.numero_os && (
                     <div className="flex items-center gap-2 text-emerald-600 font-black text-[10px] uppercase tracking-widest italic animate-in slide-in-from-left duration-500">
                        <Building2 className="w-3 h-3" />
                        O.S: {r.ordens_servico.numero_os}
                     </div>
                   )}
                </div>

                <div className="bg-slate-50 p-4 rounded-2xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase font-black tracking-widest text-slate-400">Efetivo</span>
                    <span className="text-xs font-black text-slate-800">{Number(r.efetivo_proprio) + Number(r.efetivo_terceiro)} Operadores</span>
                  </div>
                  <p className="text-xs text-slate-500 font-medium line-clamp-2 italic leading-relaxed">
                    "{r.atividades_realizadas || 'Sem resumo cadastrado'}"
                  </p>
                </div>

                <div className="flex items-center gap-4 text-xs font-black text-slate-400">
                   <div className="flex -space-x-2">
                      {r.rdo_fotos?.slice(0, 3).map((f: any, i: number) => (
                        <div key={i} className="w-8 h-8 rounded-full border-2 border-white overflow-hidden bg-slate-200">
                           <img src={f.url_foto} className="w-full h-full object-cover" />
                        </div>
                      ))}
                      {(r.rdo_fotos?.length || 0) > 3 && (
                        <div className="w-8 h-8 rounded-full border-2 border-white bg-slate-800 text-[10px] text-white flex items-center justify-center font-black">
                          +{r.rdo_fotos.length - 3}
                        </div>
                      )}
                   </div>
                   <span className="uppercase tracking-widest">{r.rdo_fotos?.length || 0} Fotos</span>
                </div>
              </div>

              <div className="pt-6 mt-6 border-t border-slate-50 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-indigo-50 text-indigo-500 rounded-lg flex items-center justify-center text-[10px] font-black uppercase">
                    {r.responsavel_nome?.split(' ')[0][0]}{r.responsavel_nome?.split(' ')[1]?.[0]}
                  </div>
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{r.responsavel_nome}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button 
                   onClick={() => handleExportPDF(r)}
                   disabled={exportingId === r.id}
                   className="p-3 bg-slate-50 text-slate-400 rounded-xl hover:bg-brand-gold/10 hover:text-brand-gold transition-all active:scale-95"
                  >
                    {exportingId === r.id ? <Loader2 className="w-5 h-5 animate-spin" /> : <FileDown className="w-5 h-5" />}
                  </button>
                  <button className="p-3 bg-slate-50 text-slate-400 rounded-xl hover:bg-emerald-50 hover:text-emerald-600 transition-colors">
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
              
            </div>
          ))
        )}
      </div>

    </div>
  );
}
