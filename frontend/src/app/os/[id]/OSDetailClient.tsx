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
    <div className="space-y-8 max-w-5xl mx-auto pb-20 animate-in fade-in slide-in-from-bottom-4 duration-700">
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
            className="flex items-center gap-2 px-5 py-2.5 bg-white border border-slate-200 rounded-xl font-bold text-slate-700 hover:bg-slate-50 transition-colors shadow-sm"
          >
            <Printer className="w-4 h-4" />
            Gerar PDF
          </button>
          <div className="relative group">
            <select
              value={os.status}
              onChange={(e) => handleUpdateStatus(e.target.value)}
              disabled={isUpdating}
              className={`appearance-none outline-none flex items-center gap-2 pl-10 pr-10 py-2.5 rounded-xl font-bold text-white transition-colors shadow-lg cursor-pointer ${isUpdating ? 'bg-slate-400 cursor-not-allowed' : 'bg-brand-green hover:bg-emerald-700 shadow-brand-green/20'}`}
            >
              <option value="pendente" className="bg-white text-slate-800">Pendente</option>
              <option value="andamento" className="bg-white text-slate-800">Em Andamento</option>
              <option value="finalizada" className="bg-white text-slate-800">Finalizada</option>
            </select>
            <FileEdit className="w-4 h-4 text-white absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none border-l-4 border-r-4 border-t-4 border-l-transparent border-r-transparent border-t-white opacity-80"></div>
          </div>
        </div>
      </div>

      {/* Main Info Card */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden border-t-[8px] border-t-brand-green">
        <div className="p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${getStatusStyle(os.status)}`}>
                <CheckCircle2 className="w-3 h-3" />
                Status: {os.status}
              </div>
              <h1 className="text-4xl font-black text-slate-800 tracking-tight">{os.numero_os}</h1>
              <p className="text-slate-500 font-medium flex items-center gap-2 italic">
                Criada em {new Date(os.created_at).toLocaleString('pt-BR')}
              </p>
            </div>
            
            <div className="flex-1 max-w-md">
              <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100 flex flex-col gap-5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Resumo Financeiro e Custo</span>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <p className="text-[9px] font-black text-slate-400 uppercase">Empresa</p>
                    <p className="text-xs font-bold text-slate-700 truncate" title={os.empresa}>{os.empresa}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[9px] font-black text-slate-400 uppercase">Valor</p>
                    <p className="text-xl font-black text-emerald-600 leading-none">{formatCurrency(os.valor)}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[9px] font-black text-slate-400 uppercase">Prazo</p>
                    <p className="text-xs font-bold text-slate-700">{os.prazo_estimado ? new Date(os.prazo_estimado).toLocaleDateString('pt-BR') : 'Sem Prazo'}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[9px] font-black text-slate-400 uppercase">Solicitante</p>
                    <p className="text-xs font-bold text-slate-700">{os.nome_solicitante || 'Vanessa Porto'}</p>
                  </div>
                  <div className="space-y-1 bg-amber-50 p-2 rounded-xl border border-amber-100/50">
                    <p className="text-[9px] font-black text-amber-600 uppercase">Custo Material (Realizado)</p>
                    <p className="text-sm font-black text-amber-700">{formatCurrency(materialCost || 0)}</p>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200/60 mt-2">
                  <Link 
                    href={`/os/${os.id}/editar`}
                    className="w-full flex items-center justify-center gap-2 bg-brand-gold text-brand-dark py-3 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-yellow-500 transition-colors shadow-sm"
                  >
                    <FileEdit className="w-4 h-4" />
                    Editar Itens e Rateio
                  </Link>
                  <p className="text-[9px] text-slate-400 text-center mt-2 font-medium">Requer preenchimento de justificativa/aditivo no painel de auditoria.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-8 border-t border-slate-100">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-slate-50 rounded-2xl text-brand-green shrink-0">
                <MapPin className="w-6 h-6" />
              </div>
              <div className="w-full">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">
                  {os.tipo_escopo === 'RESIDENCIAL' ? 'Rateio: Localização e Custos' : 'Detalhamento do Escopo de Obra'}
                </p>
                {os.rateio_imoveis && Array.isArray(os.rateio_imoveis) && os.rateio_imoveis.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {os.rateio_imoveis.map((rateioItem: any, idx: number) => (
                      <div key={idx} className="bg-slate-50 rounded-2xl p-4 border border-slate-100 flex flex-col gap-2 transition-colors hover:border-brand-green/30">
                        <div className="flex items-center justify-between border-b border-slate-200/60 pb-2">
                          <span className="text-sm font-bold text-slate-700 flex items-center gap-2">
                            <MapPin className="w-3.5 h-3.5 text-slate-400" />
                            {rateioItem.complemento}
                          </span>
                        </div>
                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[10px] font-black text-slate-400 uppercase">Custo Fracionado</span>
                          <span className="text-sm font-black text-slate-800">
                            {formatCurrency(rateioItem.valor)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2 text-slate-400 text-sm font-medium italic">
                    Nenhum rateio detalhado.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* List of items */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-black text-slate-800 flex items-center gap-3">
              Cronograma de Execução
              <span className="px-3 py-1 bg-slate-100 rounded-full text-sm font-bold text-slate-500">
                {itens.length} itens
              </span>
            </h3>
            {totalHousesCount > 0 && (
              <div className="px-4 py-1.5 bg-brand-green text-white rounded-2xl text-[10px] font-black uppercase tracking-wider shadow-lg shadow-brand-green/20">
                {housesReadyCount} de {totalHousesCount} casas prontas
              </div>
            )}
          </div>

          <div className="space-y-8">
            {Object.entries(groupedItens).length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-10 text-center flex flex-col items-center">
                 <div className="text-slate-400 italic font-medium">Nenhum item de serviço detalhado.</div>
              </div>
            ) : (
              Object.entries(groupedItens).map(([propName, propItens]: [string, any]) => {
                const isPropDone = propItens.every((p: any) => p.concluido);
                return (
                  <div key={propName} className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden animate-in fade-in zoom-in duration-500">
                    <div className={`px-6 py-4 flex items-center justify-between border-b border-slate-100 ${isPropDone ? 'bg-emerald-50' : 'bg-slate-50/30'}`}>
                      <div className="flex items-center gap-3">
                        <MapPin className={`w-4 h-4 ${isPropDone ? 'text-emerald-500' : 'text-slate-400'}`} />
                        <h4 className={`text-sm font-black tracking-tight uppercase ${isPropDone ? 'text-emerald-700' : 'text-slate-700'}`}>
                          {propName}
                        </h4>
                      </div>
                      <div className="flex items-center gap-3">
                        {isPropDone ? (
                          <span className="flex items-center gap-1.5 px-3 py-1 bg-emerald-500 text-white text-[10px] font-black rounded-full uppercase tracking-widest shadow-sm">
                            <CheckCircle2 className="w-3 h-3" />
                            Pronta
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest italic">
                            {propItens.filter((p: any) => p.concluido).length} de {propItens.length} concluídos
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="divide-y divide-slate-100">
                      {propItens.map((item: any) => (
                        <div 
                          key={item.originalIdx} 
                          onClick={() => handleToggleItem(item.originalIdx)}
                          className={`p-5 flex items-start justify-between group cursor-pointer transition-all hover:bg-slate-50 ${item.concluido ? 'bg-slate-50/30' : ''}`}
                        >
                          <div className="flex gap-4">
                            <div className={`mt-1 w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${item.concluido ? 'bg-emerald-500 border-emerald-500 shadow-md shadow-emerald-200 transform scale-110' : 'border-slate-300 group-hover:border-emerald-500 group-hover:bg-emerald-50'}`}>
                              {item.concluido && <CheckCircle2 className="w-4 h-4 text-white" />}
                            </div>
                            <div className="space-y-1">
                              <p className={`text-sm font-bold transition-all ${item.concluido ? 'text-slate-400 line-through' : 'text-slate-800'}`}>
                                {item.descricao}
                              </p>
                            </div>
                          </div>
                          <div className="text-right flex flex-col justify-center h-full">
                            <p className={`text-xs font-black ${item.concluido ? 'text-slate-300' : 'text-slate-600'}`}>{item.quantidade} {item.unidade?.toUpperCase() || 'UN'}</p>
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
        <div className="space-y-8">
          <div className="bg-slate-900 rounded-3xl p-8 text-white space-y-6 shadow-xl">
            <h3 className="text-lg font-black flex items-center gap-3">
              <ShieldCheck className="w-5 h-5 text-brand-gold" />
              Segurança
            </h3>
            
            {epis.length > 0 && (
              <div className="space-y-3">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                  <HardHat className="w-3 h-3" />
                  EPIs Solicitados
                </p>
                <div className="flex flex-wrap gap-2">
                  {epis.map((epi: string) => (
                    <span key={epi} className="px-2 py-1 bg-white/10 rounded-lg text-[10px] font-bold text-white uppercase italic">
                      {epi}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {altura.length > 0 && (
              <div className="space-y-3">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                  <Mountain className="w-3 h-3" />
                  Trabalho em Altura
                </p>
                <div className="flex flex-wrap gap-2">
                  {altura.map((alt: string) => (
                    <span key={alt} className="px-2 py-1 bg-brand-gold/20 text-brand-gold border border-brand-gold/30 rounded-lg text-[10px] font-black uppercase italic">
                      {alt}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {os.obs_seguranca && (
              <div className="space-y-2 pt-4 border-t border-white/10">
                <p className="text-[10px] font-black text-brand-gold uppercase tracking-widest">Observações de Segurança</p>
                <p className="text-xs text-slate-300 leading-relaxed italic">"{os.obs_seguranca}"</p>
              </div>
            )}
          </div>

          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
            <h4 className="text-xs font-black text-slate-800 uppercase tracking-widest flex items-center gap-2">
              <Info className="w-4 h-4 text-brand-green" />
              Assinaturas Digitais
            </h4>
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${os.assinatura_solicitante ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>
                  {os.assinatura_solicitante ? <CheckCircle2 className="w-4 h-4" /> : <div className="w-2 h-2 rounded-full bg-current" />}
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-800 uppercase leading-none">Solicitante</p>
                  <p className="text-[10px] text-slate-500 font-bold">{os.nome_solicitante || 'Vanessa Porto'}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${os.assinatura_executante ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>
                  {os.assinatura_executante ? <CheckCircle2 className="w-4 h-4" /> : <div className="w-2 h-2 rounded-full bg-current" />}
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-800 uppercase leading-none">Executante</p>
                  <p className="text-[10px] text-slate-500 font-bold">{os.nome_executante || 'Responsável Técnico'}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* History Timeline */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 space-y-6">
        <h3 className="text-xl font-black text-slate-800 flex items-center gap-3">
          <Clock className="w-6 h-6 text-brand-green" />
          Histórico de Alterações (Audit Trail)
        </h3>
        
        {history && history.length > 0 ? (
          <div className="space-y-6 relative before:absolute before:inset-y-0 before:left-4 before:w-0.5 before:bg-slate-100 pb-4">
            {history.map((log: any, i: number) => (
              <div key={i} className="relative pl-12">
                <div className="absolute left-3 top-2 w-2.5 h-2.5 rounded-full bg-brand-green ring-4 ring-white" />
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-black text-slate-400 uppercase tracking-widest">
                      {new Date(log.data_alteracao).toLocaleString('pt-BR')} por {log.usuario_nome}
                    </p>
                  </div>
                  <p className="text-sm font-bold text-slate-800">
                    <span className="text-brand-green">{log.campo_alterado.toUpperCase()}</span> alterado de <span className="text-slate-400">{log.valor_antigo}</span> para <span className="text-slate-800">{log.valor_novo}</span>
                  </p>
                  {log.motivo && (
                    <p className="text-xs text-slate-500 bg-slate-50 p-2 rounded-lg border border-slate-100 italic">
                      " {log.motivo} "
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-8 text-center text-slate-400 italic">
            Nenhuma alteração registrada ainda nesta O.S.
          </div>
        )}
      </div>
    </div>
  );
}
