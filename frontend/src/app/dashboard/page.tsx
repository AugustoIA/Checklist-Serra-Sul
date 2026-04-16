'use client';
import { useState, useMemo } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { useAuth } from '@/hooks/useAuth';
import { 
  CheckCircle2, 
  AlertTriangle, 
  Clock, 
  BarChart3, 
  Calendar, 
  FileText, 
  Hash,
  ArrowUpRight,
  Home,
  Plus,
  User,
  TrendingUp,
  Activity,
  DollarSign,
  PieChart as PieIcon,
  Filter as FilterIcon,
  Loader2,
  ShieldAlert,
  Users,
  ClipboardList,
  CloudRain,
  Sun,
  Wind
} from 'lucide-react';
import { useImoveisForFilter } from '@/hooks/useImoveis';
import { formatCurrency } from '@/lib/utils/currency';
import Link from 'next/link';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area,
  PieChart, Pie, Cell, Legend, BarChart, Bar, LabelList
} from 'recharts';

export default function DashboardPage() {
  const [year, setYear] = useState<number>(new Date().getFullYear());
  const [month, setMonth] = useState<number | undefined>(undefined);
  const [imovelId, setImovelId] = useState<string | undefined>(undefined);

  const { data, isLoading, error } = useDashboard({ year, month, imovelId });
  const { data: filterImoveis } = useImoveisForFilter();
  const { user, isLoading: authLoading } = useAuth();

  const monthsList = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  const groupedImoveis = useMemo(() => {
    if (!filterImoveis?.data) return {};
    return filterImoveis.data.reduce((acc: any, curr: any) => {
      const key = curr.modelo || 'Outros';
      if (!acc[key]) acc[key] = [];
      acc[key].push(curr);
      return acc;
    }, {});
  }, [filterImoveis]);

  // Auth Handling
  if (authLoading) {
    return (
      <div className="w-full h-[60vh] flex flex-col items-center justify-center space-y-4">
        <Loader2 className="w-12 h-12 text-brand-green animate-spin" />
        <p className="text-slate-500 font-bold animate-pulse">Verificando permissões...</p>
      </div>
    );
  }

  if (!user || !['ADMIN', 'ENGENHEIRO'].includes(user.role)) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] p-8 text-center space-y-6">
        <div className="w-24 h-24 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center">
          <ShieldAlert className="w-12 h-12" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-black text-slate-800">Acesso Restrito</h2>
          <p className="text-slate-500 font-medium max-w-sm mx-auto italic">
            Sua conta não possui permissão para visualizar esta área estratégica de BI.
          </p>
        </div>
      </div>
    );
  }

  // Dashboard Loading State
  if (isLoading) {
    return (
        <div className="w-full h-full min-h-[400px] flex flex-col items-center justify-center space-y-4">
          <div className="w-12 h-12 border-4 border-brand-green border-t-transparent rounded-full animate-spin"></div>
          <div className="text-center">
            <p className="text-slate-600 font-bold text-lg animate-pulse">Inteligência de Dados Serra Sul</p>
            <p className="text-slate-400 text-sm">Computando métricas avançadas e Curva S...</p>
          </div>
        </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 p-8 rounded-2xl flex flex-col items-center gap-4 max-w-lg mx-auto mt-20 shadow-sm">
        <div className="p-4 bg-red-100 rounded-full text-red-600">
          <AlertTriangle className="w-10 h-10" />
        </div>
        <div className="text-center">
          <h3 className="font-bold text-xl mb-1">Erro na Conexão Enterprise</h3>
          <p className="text-sm opacity-80 mb-4">{error.message}</p>
          <button 
            onClick={() => window.location.reload()}
            className="px-6 py-2 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 transition-colors shadow-sm"
          >
            Tentar Reconectar
          </button>
        </div>
      </div>
    );
  }

  const osStats = [
    { label: 'Total O.S.', value: data?.totalOS || 0, icon: CheckCircle2, color: 'text-brand-green', bg: 'bg-green-50', border: 'border-green-100' },
    { label: 'Realizado (R$)', value: formatCurrency(data?.supplyStats?.totalGasto || 0), icon: DollarSign, color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-100' },
    { label: 'Efetivo Médio', value: `${data?.fieldStats?.mediaEfetivo || 0} p/dia`, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-100' },
    { label: 'Diários (RDO)', value: data?.fieldStats?.totalRDOs || 0, icon: ClipboardList, color: 'text-indigo-600', bg: 'bg-indigo-50', border: 'border-indigo-100' },
  ];

  const checklistCards = [
    { label: 'Hoje', value: data?.checklists.hoje || 0, icon: Calendar, color: 'text-brand-green' },
    { label: 'Total no Período', value: data?.checklists.total || 0, icon: BarChart3, color: 'text-blue-600' },
    { label: 'O.S. Vinculadas', value: data?.conversionFlow.vinculados || 0, icon: CheckCircle2, color: 'text-emerald-500' },
    { label: 'Tempo Médio Reforma', value: `${data?.performanceData.avgDays || 0} dias`, icon: Clock, color: 'text-amber-600' },
  ];

  const COLORS = ['#007E7A', '#F9B233', '#1e3a8a', '#64748b'];

  const propertyStats = Object.entries(data?.imoveis || {}).map(([type, stats]) => ({
    type,
    stats: stats as any
  }));

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto pb-10 animate-in fade-in slide-in-from-bottom-2 duration-700">
      {/* iOS HIGH PERFORMANCE HEADER */}
      <div className="sticky top-0 z-40 -mx-4 px-4 py-4 mb-4 bg-slate-50/80 backdrop-blur-md border-b border-slate-200/50">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <div className="w-2 h-2 rounded-full bg-[#007E7A] animate-pulse" />
              <span className="text-[10px] font-bold text-[#007E7A] uppercase tracking-[0.2em]">SST Operacional • Serra Sul</span>
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Painel de Controle</h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center bg-white rounded-full p-1 border border-slate-200 shadow-sm">
              <select 
                value={year} 
                onChange={(e) => setYear(Number(e.target.value))}
                className="bg-transparent text-slate-600 text-[11px] font-bold px-3 py-1 outline-none cursor-pointer hover:text-[#007E7A] transition-colors"
              >
                {[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
              </select>
              <div className="w-px h-3 bg-slate-200" />
              <select 
                value={month === undefined ? 'all' : month} 
                onChange={(e) => setMonth(e.target.value === 'all' ? undefined : Number(e.target.value))}
                className="bg-transparent text-slate-600 text-[11px] font-bold px-3 py-1 outline-none cursor-pointer hover:text-[#007E7A] transition-colors"
              >
                <option value="all">Mês</option>
                {monthsList.map((m, i) => <option key={i} value={i}>{m}</option>)}
              </select>
            </div>

            <div className="flex items-center bg-white rounded-full p-1 border border-slate-200 shadow-sm min-w-[180px]">
              <FilterIcon className="w-3.5 h-3.5 text-slate-400 ml-3" />
              <select 
                value={imovelId || 'all'} 
                onChange={(e) => setImovelId(e.target.value === 'all' ? undefined : e.target.value)}
                className="bg-transparent text-slate-600 text-[11px] font-bold px-3 py-1 outline-none cursor-pointer hover:text-[#007E7A] transition-colors flex-1"
              >
                <option value="all">Filtro Ativos</option>
                {Object.entries(groupedImoveis).map(([modelo, items]: [string, any]) => (
                  <optgroup key={modelo} label={modelo.toUpperCase()}>
                    {items.map((i: any) => (
                      <option key={i.id} value={i.id}>{i.complemento}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>
      
      {/* PRIMARY OPERATIONAL METRICS (iOS STYLE) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {osStats.map((stat, i) => (
          <div key={i} className="bg-white p-5 rounded-2xl border border-slate-100 shadow-[0_2px_8px_rgba(0,0,0,0.02)] hover:shadow-md transition-all duration-300">
            <div className="flex items-center gap-3 mb-3">
              <div className={`p-2 rounded-xl ${stat.bg} ${stat.color}`}>
                <stat.icon className="w-5 h-5 stroke-[1.5px]" />
              </div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{stat.label}</span>
            </div>
            <div className="flex items-baseline gap-1">
              <h3 className="text-xl font-bold text-slate-900 tracking-tight">{stat.value}</h3>
              {i === 1 && <span className="text-[10px] font-medium text-slate-400">total</span>}
            </div>
          </div>
        ))}
      </section>

      {/* CORE PERFORMANCE ANALYTICS */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* INVESTMENT FLOW */}
        <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <h3 className="text-base font-bold text-slate-900 tracking-tight">Fluxo de Investimento</h3>
              <p className="text-[11px] text-slate-400 font-medium">Comparativo Mensal (Realizado vs Planejado)</p>
            </div>
            <div className="flex gap-4">
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 bg-slate-100 rounded-sm" />
                <span className="text-[10px] font-bold text-slate-500 uppercase">Estimado</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 bg-[#007E7A] rounded-sm" />
                <span className="text-[10px] font-bold text-slate-900 uppercase">Realizado</span>
              </div>
            </div>
          </div>
          
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.financialComparison} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f8fafc" />
                <XAxis dataKey="name" fontSize={10} fontWeight="600" axisLine={false} tickLine={false} tick={{fill: '#94a3b8'}} />
                <YAxis fontSize={10} fontWeight="600" axisLine={false} tickLine={false} tick={{fill: '#94a3b8'}} />
                <Tooltip 
                  cursor={{fill: '#f8fafc'}}
                  contentStyle={{borderRadius: '12px', border: '1px solid #f1f5f9', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.05)', padding: '10px'}}
                  formatter={(value: any) => [formatCurrency(value), '']}
                />
                <Bar dataKey="planejado" fill="#f1f5f9" radius={[4, 4, 0, 0]} barSize={16} />
                <Bar dataKey="realizado" fill="#007E7A" radius={[4, 4, 0, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* CONVERSION & EFFICIENCY */}
        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-6">
          <div className="space-y-0.5">
            <h3 className="text-base font-bold text-slate-900 tracking-tight">Eficiência de Campo</h3>
            <p className="text-[11px] text-slate-400 font-medium">Fluxo de Inspeção p/ Ordem de Serviço</p>
          </div>

          <div className="space-y-5">
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100/50">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Taxa de Conversão</span>
                <span className="text-xs font-bold text-[#007E7A]">
                  {data ? Math.round((data.conversionFlow.vinculados / data.conversionFlow.total) * 100) : 0}%
                </span>
              </div>
              <div className="space-y-3.5">
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] font-semibold text-slate-500">
                    <span>Vistorias Realizadas</span>
                    <span>{data?.conversionFlow.total}</span>
                  </div>
                  <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div className="h-full bg-slate-400 w-full" />
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] font-semibold text-[#007E7A]">
                    <span>O.S. Vinculadas</span>
                    <span>{data?.conversionFlow.vinculados}</span>
                  </div>
                  <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div className="h-full bg-[#007E7A]" style={{ width: `${(data?.conversionFlow.vinculados || 0) / (data?.conversionFlow.total || 1) * 100}%` }} />
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-4 bg-blue-50/50 rounded-2xl border border-blue-100/50">
                <p className="text-[9px] font-bold text-blue-600 uppercase tracking-widest mb-1">Efetivo</p>
                <p className="text-xl font-bold text-blue-900">{data?.fieldStats?.mediaEfetivo}</p>
              </div>
              <div className="p-4 bg-teal-50/50 rounded-2xl border border-teal-100/50">
                <p className="text-[9px] font-bold text-teal-600 uppercase tracking-widest mb-1">Andamento</p>
                <p className="text-xl font-bold text-teal-900">{data?.avgProgressFisico}%</p>
              </div>
            </div>

            <div className="p-4 bg-[#ECB11F] rounded-2xl shadow-sm">
               <div className="flex items-center gap-3">
                  <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                     <TrendingUp className="w-4 h-4 text-white" />
                  </div>
                  <div>
                     <p className="text-[9px] font-bold text-white uppercase tracking-widest">Potencial Invest.</p>
                     <p className="text-lg font-bold text-white leading-none">{formatCurrency((data?.conversionFlow.pendentes || 0) * 15000)}</p>
                  </div>
               </div>
            </div>
          </div>
        </div>
      </section>

      {/* S-CURVE AND SECTOR PROGRESS */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 tracking-tight">Evolução Física/Financeira</h3>
            <div className="flex gap-4 text-[9px] font-bold uppercase tracking-widest">
              <span className="flex items-center gap-1.5 text-slate-300">
                <div className="w-2.5 h-0.5 bg-slate-200" /> Previsto
              </span>
              <span className="flex items-center gap-1.5 text-[#007E7A]">
                <div className="w-2.5 h-1 bg-[#007E7A] rounded-full" /> Acumulado
              </span>
            </div>
          </div>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.sCurveData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#007E7A" stopOpacity={0.08}/>
                    <stop offset="95%" stopColor="#007E7A" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f8fafc" />
                <XAxis dataKey="name" fontSize={10} fontWeight="600" axisLine={false} tickLine={false} tick={{fill: '#94a3b8'}} />
                <YAxis fontSize={10} fontWeight="600" axisLine={false} tickLine={false} tick={{fill: '#94a3b8'}} />
                <Tooltip 
                  contentStyle={{borderRadius: '12px', border: '1px solid #f1f5f9', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.05)', padding: '10px'}}
                  formatter={(value: number) => [formatCurrency(value), '']}
                />
                <Area type="monotone" dataKey="previsto" name="Previsto" stroke="#e2e8f0" strokeWidth={1} fill="transparent" strokeDasharray="4 4" />
                <Area type="monotone" dataKey="valorAcumulado" name="Realizado" stroke="#007E7A" strokeWidth={3} fill="url(#colorValue)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
  
        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-6">
          <h3 className="text-base font-bold text-slate-900 tracking-tight">Avanço por Setor</h3>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.sectorStats} layout="vertical" margin={{ left: -10, right: 30 }}>
                <XAxis type="number" domain={[0, 100]} hide />
                <YAxis type="category" dataKey="name" fontSize={10} fontWeight="700" width={90} axisLine={false} tickLine={false} tick={{fill: '#475569'}} />
                <Tooltip 
                  cursor={{fill: '#f8fafc'}}
                  contentStyle={{borderRadius: '12px', border: '1px solid #f1f5f9', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.05)'}}
                  formatter={(value: any) => [`${value}%`, 'Progresso']}
                />
                <Bar dataKey="avgProgress" radius={[0, 4, 4, 0]} barSize={18}>
                  {data?.sectorStats?.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                  <LabelList 
                    dataKey="avgProgress" 
                    position="right" 
                    formatter={(val: number) => `${val}%`} 
                    style={{ fontSize: '10px', fontWeight: '800', fill: '#64748b' }} 
                    offset={8}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* PRODUCTIVITY AND IMPACTS */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-6">
          <h3 className="text-base font-bold text-slate-900 tracking-tight">Condições Climáticas</h3>
          <div className="h-[200px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={Object.entries(data?.fieldStats?.climaStats || {}).map(([name, value]) => ({ name, value }))}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={75}
                  paddingAngle={8}
                  dataKey="value"
                >
                  {Object.entries(data?.fieldStats?.climaStats || {}).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={['#ECB11F', '#94a3b8', '#3b82f6', '#4f46e5'][index % 4]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{borderRadius: '12px', border: '1px solid #f1f5f9'}} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '10px', fontWeight: 'bold', paddingTop: '10px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex flex-col justify-center">
           <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
              <div className="space-y-3">
                 <div className="inline-flex items-center gap-2 px-2.5 py-1 bg-blue-50 text-blue-600 rounded-full text-[9px] font-bold uppercase tracking-wider">
                    <CloudRain className="w-3 h-3" /> Relatórios de Desvio
                 </div>
                 <h3 className="text-xl font-bold text-slate-900 leading-tight tracking-tight">
                    Impacto Climático na <span className="text-[#007E7A]">Produção</span>
                 </h3>
                 <p className="text-slate-400 text-xs font-medium">
                    Análise baseada em {data?.fieldStats?.totalRDOs} diários de campo.
                 </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                 <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100/50 text-center">
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1">Dias com Atraso</p>
                    <p className="text-3xl font-bold text-[#ECB11F] leading-none">{data?.fieldStats?.diasDesvio}</p>
                 </div>
                 <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100/50 text-center">
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1">Eficiência Real</p>
                    <p className="text-3xl font-bold text-teal-600 leading-none">{100 - (data?.fieldStats?.taxaImpacto || 0)}%</p>
                 </div>
              </div>
           </div>
        </div>
      </section>

      {/* PROPERTY ANALYTICS TABLE */}
      <section className="space-y-4">
        <h2 className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] px-2">Performance por Categoria</h2>
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50">
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Modelo</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Estoque</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Ocupação</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider text-center">Operacional</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {propertyStats.map((row, i) => (
                <tr key={i} className="hover:bg-slate-50/30 transition-all">
                  <td className="px-6 py-4">
                    <span className="font-bold text-slate-800 tracking-tight">{row.type}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-xs font-bold text-slate-600">{row.stats?.total} Unid.</span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3 w-32">
                      <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-[#007E7A] transition-all duration-1000" style={{ width: `${row.stats?.ocupacao}%` }} />
                      </div>
                      <span className="text-[10px] font-bold text-slate-900">{row.stats?.ocupacao}%</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center">
                     <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-2.5 py-1 rounded-lg mr-2">{row.stats?.aguardando} AGD</span>
                     <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-lg">{row.stats?.reforma} REF</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* INDIVIDUAL PERFORMANCE TABLE */}
      <section className="space-y-4">
        <div className="flex items-center justify-between px-2">
          <h2 className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">Desempenho de Execução (Individual)</h2>
          <span className="text-[9px] font-black text-brand-green uppercase bg-emerald-50 px-2 py-0.5 rounded-full">Top 10 Finalizadas</span>
        </div>
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50">
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Imóvel / OS</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Tempo Gasto</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider text-center">Status Performance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {data?.performanceData.items.map((item, i) => (
                <tr key={item.id} className="hover:bg-slate-50/30 transition-all">
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <span className="font-bold text-slate-800 tracking-tight text-xs uppercase">{item.imovel}</span>
                      <span className="text-[9px] font-bold text-slate-400 uppercase">OS: {item.numero_os}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <Clock className={`w-3 h-3 ${item.isWithinDeadline ? 'text-teal-500' : 'text-rose-500'}`} />
                      <span className="text-xs font-black text-slate-700">{item.dias} dias</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center">
                     <span className={`text-[9px] font-black uppercase px-3 py-1 rounded-full ${
                       item.isWithinDeadline 
                        ? 'text-teal-600 bg-teal-50 border border-teal-100' 
                        : 'text-rose-600 bg-rose-50 border border-rose-100'
                     }`}>
                       {item.status}
                     </span>
                  </td>
                </tr>
              ))}
              {(!data?.performanceData.items || data.performanceData.items.length === 0) && (
                <tr>
                  <td colSpan={3} className="px-6 py-10 text-center text-slate-400 text-[10px] font-bold uppercase tracking-widest italic">
                    Nenhuma reforma finalizada para o período selecionado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* FOOTER ACTION */}
      <section className="pt-4">
        <div className="bg-white rounded-3xl border border-slate-100 p-6 flex items-center justify-between shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-amber-50 text-[#ECB11F] rounded-2xl shadow-sm">
              <ShieldAlert className="w-6 h-6 stroke-[1.5px]" />
            </div>
            <div>
              <h4 className="font-bold text-slate-900">Ações Pendentes</h4>
              <p className="text-slate-400 text-xs font-medium">Existem {data?.checklists.semOS} inspeções aguardando vínculo com O.S.</p>
            </div>
          </div>
          <Link href="/checklists" className="px-6 py-2.5 bg-slate-900 text-white rounded-full font-bold text-[12px] hover:bg-slate-800 transition-all shadow-md active:scale-95">
            Ver Pendências
          </Link>
        </div>
      </section>
    </div>
  );
}
