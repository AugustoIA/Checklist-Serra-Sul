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
    { label: 'Sem O.S. Vinculada', value: data?.checklists.semOS || 0, icon: FileText, color: 'text-amber-600' },
  ];

  const COLORS = ['#007E7A', '#F9B233', '#1e3a8a', '#64748b'];

  const propertyStats = Object.entries(data?.imoveis || {}).map(([type, stats]) => ({
    type,
    stats: stats as any
  }));

  return (
    <div className="space-y-8 max-w-[1600px] mx-auto pb-10 animate-in fade-in duration-700">
      {/* EXTREME BI HEADER */}
      <div className="bg-slate-900 rounded-[2.5rem] p-8 md:p-10 shadow-2xl relative overflow-hidden border border-slate-800">
        <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-brand-gold/10 to-transparent pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-brand-gold rounded-2xl shadow-lg shadow-brand-gold/20">
                <BarChart3 className="w-6 h-6 text-slate-900" />
              </div>
              <div>
                <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight italic">Visualização <span className="text-brand-gold">BI</span></h1>
                <p className="text-slate-400 text-sm font-bold uppercase tracking-[0.3em]">Serra Sul Real-Time Analytics</p>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1">
             <div className="text-[10px] font-black text-brand-gold uppercase tracking-[0.3em]">Avanço Físico Médio</div>
             <div className="flex items-center gap-4">
                <div className="w-48 h-3 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
                   <div 
                      className="h-full bg-brand-gold shadow-[0_0_15px_rgba(212,175,55,0.5)] transition-all duration-1000" 
                      style={{ width: `${data?.avgProgressFisico || 0}%` }} 
                   />
                </div>
                <span className="text-3xl font-black text-white italic">{data?.avgProgressFisico || 0}%</span>
             </div>
          </div>

          {/* High-Precision Filters */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 bg-slate-800/50 p-1.5 rounded-2xl border border-slate-700 backdrop-blur-md">
              <select 
                value={year} 
                onChange={(e) => setYear(Number(e.target.value))}
                className="bg-transparent text-white text-xs font-black uppercase tracking-widest px-4 py-2 outline-none cursor-pointer hover:text-brand-gold transition-colors"
              >
                {[2024, 2025, 2026].map(y => <option key={y} value={y} className="bg-slate-900">{y}</option>)}
              </select>
              <div className="w-px h-6 bg-slate-700 mx-1" />
              <select 
                value={month === undefined ? 'all' : month} 
                onChange={(e) => setMonth(e.target.value === 'all' ? undefined : Number(e.target.value))}
                className="bg-transparent text-white text-xs font-black uppercase tracking-widest px-4 py-2 outline-none cursor-pointer hover:text-brand-gold transition-colors"
              >
                <option value="all" className="bg-slate-900 text-brand-gold">Período Anual</option>
                {monthsList.map((m, i) => <option key={i} value={i} className="bg-slate-900">{m}</option>)}
              </select>
            </div>

            <div className="flex items-center gap-2 bg-slate-800/50 p-1.5 rounded-2xl border border-slate-700 backdrop-blur-md min-w-[200px]">
              <FilterIcon className="w-4 h-4 text-slate-500 ml-3" />
              <select 
                value={imovelId || 'all'} 
                onChange={(e) => setImovelId(e.target.value === 'all' ? undefined : e.target.value)}
                className="bg-transparent text-white text-xs font-black uppercase tracking-widest px-4 py-2 outline-none cursor-pointer hover:text-brand-gold transition-colors flex-1"
              >
                <option value="all" className="bg-slate-900 text-brand-gold">Todos os Imóveis</option>
                {Object.entries(groupedImoveis).map(([modelo, items]: [string, any]) => (
                  <optgroup key={modelo} label={modelo.toUpperCase()} className="bg-slate-900 text-brand-gold font-black">
                    {items.map((i: any) => (
                      <option key={i.id} value={i.id} className="bg-slate-900 text-white font-normal">
                        {i.complemento}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            <button className="p-3 bg-brand-gold text-slate-900 rounded-2xl font-black shadow-lg shadow-brand-gold/20 hover:scale-105 active:scale-95 transition-all">
              <TrendingUp className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
      
      {/* PRIMARY BI SEGMENT */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-8 rounded-[2rem] border border-slate-200 shadow-xl space-y-8">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <h3 className="text-lg font-black text-slate-800 tracking-tight flex items-center gap-2">
                <Activity className="w-5 h-5 text-brand-gold" />
                Fluxo de Investimento (Realizado vs Planejado)
              </h3>
              <p className="text-xs font-medium text-slate-400 uppercase tracking-widest">Comparativo Financeiro Mensal Acumulado</p>
            </div>
            <div className="flex gap-4">
              <div className="flex items-center gap-2">
                <div className="w-3 h-1 bg-slate-200 rounded-full" />
                <span className="text-[10px] font-black text-slate-400 uppercase">Estimado</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-1 bg-brand-gold rounded-full" />
                <span className="text-[10px] font-black text-slate-800 uppercase">Realizado</span>
              </div>
            </div>
          </div>
          
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.financialComparison}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" fontSize={10} fontWeight="black" axisLine={false} tickLine={false} tick={{fill: '#94a3b8'}} />
                <YAxis fontSize={10} fontWeight="black" axisLine={false} tickLine={false} tick={{fill: '#94a3b8'}} />
                <Tooltip 
                  cursor={{fill: '#f8fafc'}}
                  contentStyle={{borderRadius: '1.5rem', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)', padding: '1rem'}}
                  formatter={(value: any) => [formatCurrency(value), '']}
                />
                <Bar dataKey="planejado" fill="#f1f5f9" radius={[8, 8, 0, 0]} barSize={20} />
                <Bar dataKey="realizado" fill="#D4AF37" radius={[8, 8, 0, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-slate-900 p-8 rounded-[2rem] shadow-2xl space-y-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-brand-gold/10 blur-[80px] rounded-full" />
          <div className="space-y-1 relative z-10">
            <h3 className="text-lg font-black text-white tracking-tight flex items-center gap-2">
              <Activity className="w-5 h-5 text-brand-gold" />
              Eficiência Operacional
            </h3>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-widest">Checklists para O.S.</p>
          </div>

          <div className="space-y-6 relative z-10">
            <div className="p-6 bg-slate-800/50 rounded-2xl border border-slate-700/50 backdrop-blur-md">
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Fluxo de Conversão</span>
                <span className="text-xs font-black text-brand-gold italic">
                  {data ? Math.round((data.conversionFlow.vinculados / data.conversionFlow.total) * 100) : 0}%
                </span>
              </div>
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[10px] font-bold text-slate-400 px-1">
                    <span>Total de Inspeções</span>
                    <span className="text-white">{data?.conversionFlow.total}</span>
                  </div>
                  <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                    <div className="h-full bg-slate-400 w-full" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[10px] font-bold text-emerald-400 px-1">
                    <span>O.S. Vinculadas</span>
                    <span className="text-white">{data?.conversionFlow.vinculados}</span>
                  </div>
                  <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500" style={{ width: `${(data?.conversionFlow.vinculados || 0) / (data?.conversionFlow.total || 1) * 100}%` }} />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[10px] font-bold text-amber-500 px-1">
                    <span>Aguardando O.S.</span>
                    <span className="text-white">{data?.conversionFlow.pendentes}</span>
                  </div>
                  <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                    <div className="h-full bg-amber-500" style={{ width: `${(data?.conversionFlow.pendentes || 0) / (data?.conversionFlow.total || 1) * 100}%` }} />
                  </div>
                </div>
              </div>
            </div>

            <div className="p-6 bg-brand-gold rounded-2xl shadow-lg shadow-brand-gold/10">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-slate-900 rounded-xl">
                  <TrendingUp className="w-6 h-6 text-brand-gold" />
                </div>
                <div>
                  <p className="text-[9px] font-black text-slate-800 uppercase tracking-widest">Potencial de Investimento</p>
                  <p className="text-xl font-black text-slate-900">{formatCurrency((data?.conversionFlow.pendentes || 0) * 15000)}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* OS Metrics Grid */}
      <section className="space-y-4">
        <h2 className="flex items-center gap-2 text-sm font-black text-slate-400 uppercase tracking-widest px-2">
          <Activity className="w-4 h-4" />
          Métricas de Campo (Real-Time)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {osStats.map((stat, i) => (
            <div key={i} className={`bg-white p-8 rounded-3xl border ${stat.border} shadow-lg shadow-slate-200/50 hover:shadow-xl transition-all duration-300 group relative overflow-hidden`}>
              <div className="relative z-10 flex flex-col gap-4">
                <div className={`w-12 h-12 rounded-2xl ${stat.bg} ${stat.color} flex items-center justify-center group-hover:scale-110 transition-transform duration-500 shadow-sm`}>
                  <stat.icon className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">{stat.label}</p>
                  <h3 className="text-4xl font-black text-slate-800 tracking-tighter">{stat.value}</h3>
                </div>
              </div>
              <div className="absolute -right-4 -bottom-4 opacity-[0.03] group-hover:opacity-[0.08] transition-opacity">
                <stat.icon className="w-24 h-24" />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* S-Curve Chart and Sector Stats */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-8 rounded-[2rem] border border-slate-200 shadow-xl space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-black text-slate-800 tracking-tight flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-brand-green" />
              S-Curve: Evolução Física vs Financeira
            </h3>
            <div className="flex gap-4 text-[9px] font-black uppercase tracking-widest">
              <span className="flex items-center gap-1.5 text-slate-300"><div className="w-2.5 h-2.5 bg-slate-200 rounded-sm"/> Previsto</span>
              <span className="flex items-center gap-1.5 text-brand-green"><div className="w-2.5 h-2.5 bg-brand-green rounded-sm"/> Acumulado</span>
            </div>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.sCurveData}>
                <defs>
                  <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#007E7A" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="#007E7A" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" fontSize={10} fontWeight="black" axisLine={false} tickLine={false} tick={{fill: '#94a3b8'}} />
                <YAxis fontSize={10} fontWeight="black" axisLine={false} tickLine={false} tick={{fill: '#94a3b8'}} />
                <Tooltip 
                  contentStyle={{borderRadius: '1.5rem', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)', padding: '1rem'}}
                  formatter={(value: number) => [new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(value), '']}
                />
                  <Area 
                    type="monotone" 
                    dataKey="previsto" 
                    name="Previsto" 
                    stroke="#e2e8f0" 
                    strokeWidth={2} 
                    fill="transparent" 
                    strokeDasharray="5 5" 
                  />
                  <Area 
                    type="monotone" 
                    dataKey="valorAcumulado" 
                    name="Financeiro" 
                    stroke="#007E7A" 
                    strokeWidth={5} 
                    fillOpacity={1} 
                    fill="url(#colorValue)"
                  >
                    <LabelList 
                      dataKey="valorAcumulado" 
                      position="top" 
                      offset={10} 
                      content={(props: any) => {
                        const { x, y, value, index } = props;
                        const isLast = index === (data?.sCurveData.length - 1);
                        if (!isLast) return null;
                        return (
                          <text x={x} y={y - 10} fill="#007E7A" fontSize={10} fontWeight="black" textAnchor="middle">
                            {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(value)}
                          </text>
                        );
                      }}
                    />
                  </Area>
                </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
  
        <div className="bg-white p-8 rounded-[2rem] border border-slate-200 shadow-xl space-y-6">
          <h3 className="text-lg font-black text-slate-800 tracking-tight flex items-center gap-2">
            <PieIcon className="w-5 h-5 text-brand-gold" />
            Avanço Físico por Setor
          </h3>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.sectorStats} layout="vertical" margin={{ left: 20 }}>
                <XAxis type="number" domain={[0, 100]} hide fontSize={10} />
                <YAxis type="category" dataKey="name" fontSize={9} fontWeight="black" width={100} axisLine={false} tickLine={false} tick={{fill: '#475569'}} />
                <Tooltip 
                  cursor={{fill: '#f8fafc'}}
                  contentStyle={{borderRadius: '1rem', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}}
                  formatter={(value: any) => [`${value}% Concluído`, 'Progresso']}
                />
                <Bar dataKey="avgProgress" radius={[0, 8, 8, 0]} barSize={25}>
                  {data?.sectorStats?.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                  <LabelList 
                    dataKey="avgProgress" 
                    position="right" 
                    formatter={(val: number) => `${val}%`} 
                    style={{ fontSize: '10px', fontWeight: '900', fill: '#1e293b' }} 
                    offset={10}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="pt-2 border-t border-slate-100">
             <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest text-center italic">Calculado via Medição Manual do Engenheiro de Campo</p>
          </div>
        </div>
      </section>

      {/* WEATHER IMPACT ANALYTICS (Phase 9) */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white p-8 rounded-[2rem] border border-slate-200 shadow-xl space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-black text-slate-800 tracking-tight flex items-center gap-2">
              <CloudRain className="w-5 h-5 text-blue-500" />
              Incidência Climática
            </h3>
          </div>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={Object.entries(data?.fieldStats?.climaStats || {}).map(([name, value]) => ({ name, value }))}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {Object.entries(data?.fieldStats?.climaStats || {}).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={['#F9B233', '#94a3b8', '#3b82f6', '#4f46e5'][index % 4]} />
                  ))}
                </Pie>
                <Tooltip 
                   contentStyle={{borderRadius: '1rem', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '10px', fontWeight: 'bold', paddingTop: '10px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-2 bg-slate-900 p-8 rounded-[2rem] border border-slate-800 shadow-2xl relative overflow-hidden flex flex-col justify-center">
           <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 blur-[100px] rounded-full" />
           <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
              <div className="space-y-4">
                 <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-500/20 text-blue-400 rounded-full text-[10px] font-black uppercase tracking-widest">
                    <Wind className="w-3 h-3" /> Relatórios de Desvio (Fase 9)
                 </div>
                 <h3 className="text-3xl font-black text-white leading-tight">
                    Impacto do Clima na <span className="text-brand-gold">Produtividade</span>
                 </h3>
                 <p className="text-slate-400 text-sm font-medium italic">
                    Baseado em {data?.fieldStats?.totalRDOs} diários analisados via satélite e GPS.
                 </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                 <div className="bg-white/5 border border-white/10 p-6 rounded-3xl backdrop-blur-sm text-center">
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Dias com Atraso</p>
                    <p className="text-4xl font-black text-brand-gold leading-none">{data?.fieldStats?.diasDesvio}</p>
                    <p className="text-[9px] font-bold text-slate-400 mt-2">PARALISAÇÃO TOTAL/PARCIAL</p>
                 </div>
                 <div className="bg-white/5 border border-white/10 p-6 rounded-3xl backdrop-blur-sm text-center">
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Eficiência Real</p>
                    <p className="text-4xl font-black text-emerald-400 leading-none">{100 - (data?.fieldStats?.taxaImpacto || 0)}%</p>
                    <p className="text-[9px] font-bold text-slate-400 mt-2">DO POTENCIAL DE CAMPO</p>
                 </div>
              </div>
           </div>

           <div className="mt-8 pt-6 border-t border-white/5 relative z-10">
              <div className="flex items-center gap-3 text-amber-400/80">
                 <AlertTriangle className="w-5 h-5" />
                 <p className="text-xs font-bold italic">Insight: O índice de chuvas neste período causou uma perda estimada de {Math.round((data?.fieldStats?.diasDesvio || 0) * 8.5)} horas de mão de obra direta.</p>
              </div>
           </div>
        </div>
      </section>

      {/* Property Category Analytics */}
      <section className="space-y-4">
        <h2 className="flex items-center gap-2 text-sm font-black text-slate-400 uppercase tracking-widest px-2">
          <Home className="w-4 h-4" />
          Analytics por Categoria
        </h2>
        <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-xl overflow-hidden p-2">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 shadow-sm">
                  <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Modelo</th>
                  <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Estoque</th>
                  <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Ocupação</th>
                  <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Jurídico</th>
                  <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Operacional</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {propertyStats.map((row, i) => (
                  <tr key={i} className="hover:bg-slate-50/50 transition-all group">
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-4">
                        <div className="w-3 h-3 rounded-full bg-brand-gold ring-4 ring-brand-gold/10 group-hover:scale-125 transition-transform" />
                        <span className="font-black text-slate-800 tracking-tight italic">{row.type}</span>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <span className="font-black text-blue-600 bg-blue-50 px-4 py-1.5 rounded-xl text-xs">{row.stats?.total} Unid.</span>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-4 min-w-[140px]">
                        <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden shadow-inner">
                          <div className="h-full bg-brand-green shadow-lg transition-all duration-1000" style={{ width: `${row.stats?.ocupacao}%` }} />
                        </div>
                        <span className="text-xs font-black text-slate-800">{row.stats?.ocupacao}%</span>
                      </div>
                    </td>
                    <td className="px-8 py-6 text-center font-black text-rose-500 text-sm italic">{row.stats?.juridico} JUR</td>
                    <td className="px-8 py-6 text-center flex justify-center gap-4">
                       <span className="text-[10px] font-black text-amber-600 bg-amber-50 px-3 py-1 rounded-lg border border-amber-100">{row.stats?.aguardando} AGD</span>
                       <span className="text-[10px] font-black text-blue-600 bg-blue-50 px-3 py-1 rounded-lg border border-blue-100">{row.stats?.reforma} REF</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Footer Section & Field Graph */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-3xl p-8 border border-slate-200 shadow-xl relative overflow-hidden">
          <div className="flex items-center justify-between mb-6">
             <div>
               <h3 className="text-xl font-black text-slate-800 tracking-tight">Efetivo de Campo</h3>
               <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Histórico Diário</p>
             </div>
             <Users className="w-8 h-8 text-blue-100" />
          </div>
          <div className="h-[200px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.fieldStats?.history}>
                <defs>
                  <linearGradient id="colorField" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" fontSize={8} fontWeight="black" tickFormatter={(v) => new Date(v).toLocaleDateString('pt-BR', {day:'2-digit', month:'2-digit'})} axisLine={false} tickLine={false} tick={{fill: '#94a3b8'}} />
                <YAxis fontSize={10} fontWeight="black" axisLine={false} tickLine={false} tick={{fill: '#94a3b8'}} />
                <Tooltip contentStyle={{borderRadius: '1rem', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}} />
                <Area type="monotone" dataKey="value" stroke="#2563eb" fillOpacity={1} fill="url(#colorField)" strokeWidth={3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
        
        <div className="bg-white rounded-3xl border border-slate-200 p-8 flex flex-col justify-between shadow-sm border-b-4 border-b-brand-gold">
          <div className="space-y-4">
            <div className="p-3 bg-amber-50 text-brand-gold rounded-2xl w-fit">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h4 className="font-black text-xl text-slate-800">Alertas Críticos</h4>
            <p className="text-slate-500 text-sm">
              Existem <span className="text-rose-600 font-bold">{data?.checklists.semOS} checklists</span> pendentes.
            </p>
          </div>
          <Link href="/checklists" className="mt-6 w-full py-3 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-colors shadow-lg flex items-center justify-center">
            Ver Pendências
          </Link>
        </div>
      </section>
    </div>
  );
}
