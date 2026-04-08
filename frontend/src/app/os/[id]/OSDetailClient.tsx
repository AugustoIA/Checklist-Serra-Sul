'use client';

import React from 'react';
import { useOrder, useUpdateOrder } from '@/hooks/useOS';
import { generateOSPDF } from '@/lib/utils/pdf.utils';
import { useParams, useRouter } from 'next/navigation';
import { fetchOrderHistory, logOrderChange } from '@/app/actions/os.actions';
import { calculateOSMaterialCost } from '@/app/actions/inventory.actions';
import { useQuery } from '@tanstack/react-query';
import { 
  ChevronLeft, 
  MapPin, 
  User, 
  Printer, 
  FileEdit,
  CheckCircle2,
  Info,
  Building2,
  Clock,
  DollarSign,
  ShieldCheck,
  HardHat,
  Mountain,
  Save,
  X
} from 'lucide-react';
import Link from 'next/link';
import { formatCurrency } from '@/lib/utils/currency';

export default function OSDetailClient() {
  const { id } = useParams();
  const router = useRouter();
  const { data: os, isLoading, error, refetch } = useOrder(id as string);
  const { mutateAsync: updateOrder, isPending: isUpdating } = useUpdateOrder();

  const { data: history, refetch: refetchHistory } = useQuery({
    queryKey: ['osHistory', id],
    queryFn: () => fetchOrderHistory(id as string),
    enabled: !!id
  });

  const [isEditing, setIsEditing] = React.useState(false);
  const [editForm, setEditForm] = React.useState({
    valor: '',
    empresa: '',
    prazo_estimado: '',
    motivo: ''
  });

  const { data: materialCost, refetch: refetchMaterialCost } = useQuery({
    queryKey: ['osMaterialCost', id],
    queryFn: () => calculateOSMaterialCost(Number(id)),
    enabled: !!id
  });

  React.useEffect(() => {
    if (os) {
      setEditForm({
        valor: os.valor || '',
        empresa: os.empresa || '',
        prazo_estimado: os.prazo_estimado ? os.prazo_estimado.split('T')[0] : '',
        motivo: ''
      });
    }
  }, [os, isEditing]);

  if (isLoading) return <div className="p-10 text-center text-slate-500 font-bold animate-pulse">Carregando detalhes da O.S...</div>;
  if (error || !os) return <div className="p-10 text-center text-rose-500 font-bold">Ordem de Serviço não encontrada.</div>;

  let itens = [];
  if (Array.isArray(os.itens_servico)) {
    itens = os.itens_servico;
  } else if (typeof os.itens_servico === 'string') {
    try {
      itens = JSON.parse(os.itens_servico);
      if (!Array.isArray(itens)) itens = [];
    } catch {
      itens = [];
    }
  }

  const epis = os.epis_necessarios?.split(',').filter(Boolean) || [];
  const altura = os.trabalho_altura?.split(',').filter(Boolean) || [];

  const handleToggleItem = async (idx: number) => {
    const newItens = [...itens];
    newItens[idx] = { ...newItens[idx], concluido: !newItens[idx].concluido };
    await updateOrder({ id: os.id, data: { itens_servico: newItens } });
    refetch();
  };

  const handleUpdateStatus = async (newStatus: string) => {
    if (newStatus === os.status) return;
    
    let reason = '';
    if (os.status === 'andamento') {
      reason = window.prompt('A O.S. está em andamento. Por favor, informe o motivo da alteração de status:') || '';
      if (!reason) return;
    }

    await updateOrder({ id: os.id, data: { status: newStatus } });
    
    await logOrderChange({
      os_id: os.id,
      usuario_nome: 'Gestor',
      campo_alterado: 'status',
      valor_antigo: os.status,
      valor_novo: newStatus,
      motivo: reason || 'Alteração manual de status'
    });
    
    refetch();
    refetchHistory();
  };

  const handleSaveEdit = async () => {
    if (!editForm.motivo) {
      alert('Por favor, informe o motivo da alteração.');
      return;
    }

    const changes = [];
    if (editForm.valor !== os.valor) changes.push({ field: 'valor', old: os.valor, new: editForm.valor });
    if (editForm.empresa !== os.empresa) changes.push({ field: 'empresa', old: os.empresa, new: editForm.empresa });
    if (editForm.prazo_estimado !== (os.prazo_estimado ? os.prazo_estimado.split('T')[0] : '')) {
      changes.push({ field: 'prazo', old: os.prazo_estimado, new: editForm.prazo_estimado });
    }

    if (changes.length === 0) {
      setIsEditing(false);
      return;
    }

    await updateOrder({ 
      id: os.id, 
      data: { 
        valor: editForm.valor, 
        empresa: editForm.empresa,
        prazo_estimado: editForm.prazo_estimado 
      } 
    });

    for (const ch of changes) {
      await logOrderChange({
        os_id: os.id,
        usuario_nome: 'Gestor',
        campo_alterado: ch.field,
        valor_antigo: ch.old || 'N/A',
        valor_novo: ch.new,
        motivo: editForm.motivo
      });
    }

    setIsEditing(false);
    refetch();
    refetchHistory();
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'pendente': return 'bg-amber-50 text-amber-600 border-amber-100';
      case 'andamento': return 'bg-blue-50 text-blue-600 border-blue-100 antialias animate-pulse';
      case 'finalizada': return 'bg-emerald-50 text-emerald-600 border-emerald-100';
      default: return 'bg-slate-50 text-slate-500 border-slate-100';
    }
  };

  // Group items by property
  const groupedItens = itens.reduce((acc: any, item: any, originalIdx: number) => {
    const propName = item.propertyName || 'Diversos';
    if (!acc[propName]) acc[propName] = [];
    acc[propName].push({ ...item, originalIdx });
    return acc;
  }, {});

  const propertyStats = Object.entries(groupedItens).map(([name, props]: [string, any]) => {
    const total = props.length;
    const ready = props.filter((p: any) => p.concluido).length;
    return { name, total, ready, isDone: total === ready };
  });

  const housesReadyCount = propertyStats.filter(p => p.isDone && p.name !== 'Diversos').length;
  const totalHousesCount = propertyStats.filter(p => p.name !== 'Diversos').length;

  return (
    <div className="space-y-4 max-w-[1600px] mx-auto pb-20 animate-in fade-in duration-500">
      {/* Header Actions */}
      <div className="flex items-center justify-between">
        <Link 
          href="/os"
          className="flex items-center gap-2 text-slate-500 hover:text-slate-800 font-bold transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
          Voltar para Lista
        </Link>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => generateOSPDF(os)}
            className="flex items-center gap-2 px-6 py-3 bg-white border border-slate-200 rounded-sm font-black text-[10px] uppercase tracking-widest text-slate-700 hover:bg-slate-50 transition-colors shadow-sm"
          >
            <Printer className="w-3.5 h-3.5" />
            Gerar PDF
          </button>
          <div className="relative group">
            <select
              value={os.status}
              onChange={(e) => handleUpdateStatus(e.target.value)}
              disabled={isUpdating}
              className={`appearance-none outline-none flex items-center gap-2 pl-10 pr-10 py-3 rounded-sm font-black text-[10px] uppercase tracking-widest text-white transition-colors cursor-pointer ${isUpdating ? 'bg-slate-400 cursor-not-allowed' : 'bg-emerald-600 hover:bg-emerald-700'}`}
            >
              <option value="pendente" className="bg-brand-dark text-white">Pendente</option>
              <option value="andamento" className="bg-brand-dark text-white">Em Andamento</option>
              <option value="finalizada" className="bg-brand-dark text-white">Finalizada</option>
            </select>
            <FileEdit className="w-3.5 h-3.5 text-white absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none border-l-4 border-r-4 border-t-4 border-l-transparent border-r-transparent border-t-white opacity-80"></div>
          </div>
        </div>
      </div>

      {/* Main Info Card */}
      <div className="card-enterprise !p-0 !rounded-sm overflow-hidden">
        <div className="p-6 md:p-8">
          <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-8">
            <div className="space-y-3">
              <div className={`inline-flex items-center gap-2 px-2 py-0.5 rounded-sm text-[10px] font-black uppercase tracking-[0.2em] border ${getStatusStyle(os.status)}`}>
                <CheckCircle2 className="w-3.5 h-3.5" />
                STATUS: {os.status}
              </div>
              <h1 className="text-3xl font-black text-slate-900 tracking-tight uppercase leading-none">{os.numero_os}</h1>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                Criada em {new Date(os.created_at).toLocaleString('pt-BR')}
              </p>
            </div>
            
            <div className="flex-1 w-full xl:max-w-xl">
              <div className="bg-slate-50 p-5 rounded-sm border border-slate-200 flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Resumo Financeiro e Operacional</span>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
                  <div className="space-y-1 bg-white p-3 rounded-sm border border-slate-100">
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Empresa Executora</p>
                    <p className="text-[11px] font-black text-slate-800 truncate uppercase" title={os.empresa}>{os.empresa || '---'}</p>
                  </div>
                  <div className="space-y-1 bg-white p-3 rounded-sm border border-slate-100 min-w-[120px]">
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Valor Global</p>
                    <p className="text-[14px] font-black text-emerald-600 leading-none">{formatCurrency(os.valor || 0)}</p>
                  </div>
                  <div className="space-y-1 bg-white p-3 rounded-sm border border-slate-100">
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Prazo / Entrega</p>
                    <p className="text-[11px] font-black text-slate-800 uppercase">{os.prazo_estimado ? new Date(os.prazo_estimado).toLocaleDateString('pt-BR') : 'A DEFINIR'}</p>
                  </div>
                  <div className="space-y-1 bg-white p-3 rounded-sm border border-slate-100">
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Solicitante</p>
                    <p className="text-[11px] font-black text-slate-800 uppercase">{os.nome_solicitante || 'VANESSA PORTO'}</p>
                  </div>
                  <div className="space-y-1 bg-white p-3 rounded-sm border border-slate-100 lg:col-span-2">
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Checklists Vinculados</p>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {os.checklist_vinculado ? os.checklist_vinculado.split(',').map((ck: string, idx: number) => (
                         <span key={idx} className="px-1.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-100 text-[9px] font-black uppercase tracking-wider rounded-sm">{ck.trim()}</span>
                      )) : <span className="text-[10px] font-black text-slate-400 uppercase">Nenhum</span>}
                    </div>
                  </div>
                  <div className="space-y-1 bg-brand-dark p-3 rounded-sm border border-brand-dark lg:col-span-3 flex items-center justify-between group">
                    <div>
                       <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Custo Material (Gasto Realizado)</p>
                       <p className="text-[14px] font-black text-white">{formatCurrency(materialCost || 0)}</p>
                    </div>
                    <Link href={`/os/${os.id}/editar`} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-sm text-[9px] font-black uppercase tracking-widest transition-all">
                       Editar OS
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-100">
            <div className="flex items-start gap-4">
              <div className="p-2 bg-slate-50 border border-slate-200 rounded-sm text-emerald-600 shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div className="w-full">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">
                  {os.tipo_escopo === 'RESIDENCIAL' ? 'Rateio: Localização e Custos' : 'Detalhamento do Escopo de Obra'}
                </p>
                {os.rateio_imoveis && Array.isArray(os.rateio_imoveis) && os.rateio_imoveis.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-4 gap-3">
                    {os.rateio_imoveis.map((rateioItem: any, idx: number) => (
                      <div key={idx} className="bg-slate-50 rounded-sm p-3 border border-slate-200 flex flex-col gap-2 relative">
                        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                          <span className="text-[11px] font-black text-slate-800 uppercase flex items-center gap-2">
                            {rateioItem.complemento}
                          </span>
                        </div>
                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Apropriação</span>
                          <span className="text-[12px] font-black text-slate-800 tabular-nums">
                            {formatCurrency(rateioItem.valor)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 bg-slate-50 text-slate-400 text-[10px] font-black uppercase tracking-widest border border-slate-200 rounded-sm">
                    Nenhum rateio detalhado.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* List of items */}
        <div className="xl:col-span-2 space-y-4">
          <div className="flex items-center justify-between bg-white border border-slate-200 rounded-sm p-4">
            <h3 className="text-[13px] font-black text-slate-800 uppercase tracking-tighter leading-none flex items-center gap-2">
              Cronograma Físico
              <span className="px-2 py-0.5 bg-slate-100 rounded-sm text-[9px] tracking-widest font-black text-slate-500">
                {itens.length} ITENS
              </span>
            </h3>
            {totalHousesCount > 0 && (
              <div className="px-3 py-1 bg-emerald-50 text-emerald-600 rounded-sm text-[9px] font-black uppercase tracking-widest border border-emerald-100">
                {housesReadyCount} de {totalHousesCount} casas prontas
              </div>
            )}
          </div>

          <div className="space-y-4">
            {Object.entries(groupedItens).length === 0 ? (
              <div className="bg-white rounded-sm border border-slate-200 p-10 text-center flex flex-col items-center">
                 <div className="text-slate-400 text-[10px] font-black uppercase tracking-widest">Não há escopo cadastrado</div>
              </div>
            ) : (
              Object.entries(groupedItens).map(([propName, propItens]: [string, any]) => {
                const isPropDone = propItens.every((p: any) => p.concluido);
                return (
                  <div key={propName} className="bg-white rounded-sm border border-slate-200 overflow-hidden">
                    <div className={`px-5 py-3 flex items-center justify-between border-b border-slate-100 ${isPropDone ? 'bg-emerald-50' : 'bg-slate-50'}`}>
                      <div className="flex items-center gap-3">
                        <MapPin className={`w-3.5 h-3.5 ${isPropDone ? 'text-emerald-500' : 'text-slate-400'}`} />
                        <h4 className={`text-[11px] font-black tracking-widest uppercase ${isPropDone ? 'text-emerald-700' : 'text-slate-700'}`}>
                          {propName}
                        </h4>
                      </div>
                      <div className="flex items-center gap-3">
                        {isPropDone ? (
                          <span className="flex items-center gap-1.5 px-2 py-0.5 bg-emerald-500 text-white text-[9px] font-black rounded-sm uppercase tracking-widest">
                            <CheckCircle2 className="w-3 h-3" />
                            CONCLUÍDO
                          </span>
                        ) : (
                          <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                            {propItens.filter((p: any) => p.concluido).length} / {propItens.length} FEITOS
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="divide-y divide-slate-100">
                      {propItens.map((item: any) => (
                        <div 
                          key={item.originalIdx} 
                          onClick={() => handleToggleItem(item.originalIdx)}
                          className={`p-4 flex items-center justify-between group cursor-pointer transition-colors hover:bg-slate-50 ${item.concluido ? 'bg-slate-50' : ''}`}
                        >
                          <div className="flex items-center gap-4">
                            <div className={`w-4 h-4 rounded-sm border-2 flex items-center justify-center transition-all ${item.concluido ? 'bg-emerald-500 border-emerald-500' : 'border-slate-300 group-hover:border-emerald-500'}`}>
                              {item.concluido && <CheckCircle2 className="w-3 h-3 text-white" />}
                            </div>
                            <div>
                              <p className={`text-[11px] font-black uppercase transition-all ${item.concluido ? 'text-slate-400 line-through' : 'text-slate-700'}`}>
                                {item.descricao}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className={`text-[10px] font-black tabular-nums ${item.concluido ? 'text-slate-400' : 'text-slate-600'}`}>{item.quantidade} <span className="text-slate-400">{item.unidade?.toUpperCase() || 'UN'}</span></p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Security Summary */}
        <div className="space-y-4">
          <div className="bg-brand-navy rounded-sm p-6 text-white space-y-5 border border-brand-dark">
            <h3 className="text-[13px] font-black uppercase tracking-widest flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              Segurança
            </h3>
            
            {epis.length > 0 && (
              <div className="space-y-2">
                <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
                  <HardHat className="w-3 h-3" />
                  EPIs Solicitados
                </p>
                <div className="flex flex-wrap gap-1">
                  {epis.map((epi: string) => (
                    <span key={epi} className="px-2 py-1 bg-brand-dark border border-slate-700 rounded-sm text-[9px] font-black text-slate-300 uppercase tracking-widest">
                      {epi}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {altura.length > 0 && (
              <div className="space-y-2">
                <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
                  <Mountain className="w-3 h-3" />
                  Trabalho em Altura
                </p>
                <div className="flex flex-wrap gap-1">
                  {altura.map((alt: string) => (
                    <span key={alt} className="px-2 py-1 bg-amber-500/10 border border-amber-500/30 rounded-sm text-[9px] font-black text-amber-500 uppercase tracking-widest">
                      {alt}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {os.obs_seguranca && (
              <div className="space-y-1.5 pt-4 border-t border-brand-dark">
                <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Observações SSMA</p>
                <p className="text-[10px] text-slate-300 uppercase font-bold">{os.obs_seguranca}</p>
              </div>
            )}
          </div>

          <div className="card-enterprise !p-6 !rounded-sm">
            <h4 className="text-[10px] font-black text-slate-800 uppercase tracking-widest flex items-center gap-2 mb-4">
              <Info className="w-3.5 h-3.5 text-emerald-600" />
              Auditoria de Assinaturas
            </h4>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className={`w-6 h-6 rounded flex items-center justify-center ${os.assinatura_solicitante ? 'bg-emerald-50 border border-emerald-200 text-emerald-600' : 'bg-slate-50 border border-slate-200 text-slate-400'}`}>
                  {os.assinatura_solicitante ? <CheckCircle2 className="w-3.5 h-3.5" /> : <div className="w-1.5 h-1.5 rounded-full bg-current" />}
                </div>
                <div>
                  <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Solicitante</p>
                  <p className="text-[10px] text-slate-800 font-black uppercase">{os.nome_solicitante || 'VANESSA PORTO'}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className={`w-6 h-6 rounded flex items-center justify-center ${os.assinatura_executante ? 'bg-emerald-50 border border-emerald-200 text-emerald-600' : 'bg-slate-50 border border-slate-200 text-slate-400'}`}>
                  {os.assinatura_executante ? <CheckCircle2 className="w-3.5 h-3.5" /> : <div className="w-1.5 h-1.5 rounded-full bg-current" />}
                </div>
                <div>
                  <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Executante</p>
                  <p className="text-[10px] text-slate-800 font-black uppercase">{os.nome_executante || 'DADOS DO TÉCNICO'}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* History Timeline */}
      <div className="card-enterprise !p-6 !rounded-sm space-y-5">
        <h3 className="text-[13px] font-black text-slate-800 uppercase tracking-tighter flex items-center gap-2 border-b border-slate-100 pb-3">
          <Clock className="w-4 h-4 text-emerald-600" />
          Histórico de Alterações (Audit Trail)
        </h3>
        
        {history && history.length > 0 ? (
          <div className="space-y-4 relative before:absolute before:inset-y-0 before:left-[7px] before:w-px before:bg-slate-200">
            {history.map((log: any, i: number) => (
              <div key={i} className="relative pl-8">
                <div className="absolute left-[3px] top-1.5 w-[9px] h-[9px] rounded-full bg-emerald-500 ring-2 ring-white" />
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">
                      {new Date(log.data_alteracao).toLocaleString('pt-BR')} por {log.usuario_nome}
                    </p>
                  </div>
                  <p className="text-[10px] font-black text-slate-800 uppercase">
                    <span className="text-emerald-700">{log.campo_alterado}</span> ALTERADO DE <span className="text-slate-400">"{log.valor_antigo}"</span> PARA <span className="text-slate-800">"{log.valor_novo}"</span>
                  </p>
                  {log.motivo && (
                    <p className="text-[9px] text-slate-500 bg-slate-50 p-2 rounded-sm border border-slate-100 font-bold uppercase">
                      {'>'} {log.motivo}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-6 text-center text-slate-400 text-[10px] font-black uppercase tracking-widest bg-slate-50 border border-slate-100 rounded-sm">
            Nenhuma alteração registrada.
          </div>
        )}
      </div>
    </div>
  );
}
