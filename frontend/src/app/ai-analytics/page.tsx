'use client';

import React, { useState } from 'react';
import { 
  Upload, 
  Sparkles, 
  BarChart3, 
  PieChart as PieIcon, 
  LineChart as LineIcon,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  ArrowRight,
  BrainCircuit,
  Zap,
  ChevronRight,
  Loader2
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, LineChart, Line, Legend, AreaChart, Area
} from 'recharts';
import { generateUniversalAnalytics } from '@/app/actions/ai.actions';
import { useAuth } from '@/hooks/useAuth';

const COLORS = ['#007E7A', '#F2A900', '#1E3A8A', '#10B981', '#F59E0B', '#3B82F6', '#6366F1'];

export default function AIAnalyticsPage() {
  const { user } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFile = e.target.files?.[0];
    if (uploadedFile) {
      setFile(uploadedFile);
      setError(null);
    }
  };

  const startAnalysis = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);

    try {
      // 1. Parse File
      const reader = new FileReader();
      reader.onload = async (evt) => {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json(ws);

        if (data.length === 0) {
          setError('A planilha parece estar vazia.');
          setLoading(false);
          return;
        }

        // 2. Call AI
        const response = await generateUniversalAnalytics(data, prompt);
        if (response.success) {
          setResult(response.data);
        } else {
          setError(response.error || 'Erro na análise com I.A.');
        }
        setLoading(false);
      };
      reader.readAsBinaryString(file);
    } catch (err: any) {
      setError('Erro ao processar arquivo: ' + err.message);
      setLoading(false);
    }
  };

  if (user && user.role !== 'ADMIN' && user.role !== 'ENGENHEIRO') {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] space-y-4">
        <AlertCircle className="w-16 h-16 text-rose-500" />
        <h2 className="text-2xl font-black text-slate-800">Acesso Restrito</h2>
        <p className="text-slate-500">Apenas administradores podem acessar o BI Inteligente.</p>
      </div>
    );
  }

  return (
    <div className="space-y-10 max-w-7xl mx-auto pb-20 animate-in fade-in duration-700">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
            <BrainCircuit className="w-10 h-10 text-brand-green" />
            Machine Learning BI
          </h1>
          <p className="text-slate-500 font-medium">Faça upload de qualquer dado e deixe a I.A. criar seu Dashboard.</p>
        </div>
      </div>

      {!result && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Form Side */}
          <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-xl space-y-8">
            <div className="space-y-4">
              <h3 className="text-xl font-black text-slate-800 tracking-tight">1. Envie seus dados</h3>
              <div className="border-4 border-dashed border-slate-100 rounded-[2rem] p-10 text-center hover:border-brand-green/30 transition-all group relative">
                <input 
                  type="file" 
                  accept=".csv,.xlsx,.xls" 
                  onChange={handleFileUpload}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
                <div className="flex flex-col items-center gap-4">
                   <div className="p-5 bg-slate-50 rounded-3xl group-hover:scale-110 transition-transform duration-500">
                     <FileSpreadsheet className="w-10 h-10 text-slate-400 group-hover:text-brand-green" />
                   </div>
                   <div className="space-y-1">
                     <p className="font-black text-slate-700">{file ? file.name : 'Clique ou arraste sua planilha'}</p>
                     <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">CSV, XLSX ou XLS</p>
                   </div>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-xl font-black text-slate-800 tracking-tight">2. O que você quer saber?</h3>
              <textarea 
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Ex: Identifique os produtos mais vendidos e crie uma projeção mensal... ou apenas deixe em branco para análise geral."
                className="w-full h-32 bg-slate-50 border-none rounded-3xl p-6 text-sm font-bold text-slate-700 focus:ring-4 focus:ring-brand-green/10 outline-none resize-none"
              />
            </div>

            <button 
              onClick={startAnalysis}
              disabled={!file || loading}
              className={`w-full py-5 rounded-2xl font-black flex items-center justify-center gap-3 transition-all shadow-lg ${
                !file || loading 
                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed' 
                  : 'bg-slate-900 text-white hover:bg-black hover:-translate-y-1 hover:shadow-brand-green/20'
              }`}
            >
              {loading ? (
                <>
                  <Loader2 className="w-6 h-6 animate-spin" />
                  ANALISANDO PADRÕES...
                </>
              ) : (
                <>
                  <Zap className="w-6 h-6 text-brand-gold" />
                  GERAR DASHBOARD INTELIGENTE
                </>
              )}
            </button>
            {error && <p className="text-rose-500 text-xs font-bold text-center mt-4">⚠️ {error}</p>}
          </div>

          {/* Tips Side */}
          <div className="space-y-6">
            <div className="bg-brand-dark rounded-[2.5rem] p-10 text-white relative overflow-hidden shadow-2xl">
              <div className="relative z-10 space-y-6">
                <div className="p-4 bg-white/10 rounded-2xl w-fit">
                  <Sparkles className="w-8 h-8 text-brand-gold" />
                </div>
                <h3 className="text-3xl font-black leading-tight italic">Transforme dados brutos em inteligência de mercado.</h3>
                <p className="text-slate-400 text-sm leading-relaxed">Nossa I.A. processa milhares de linhas em segundos para identificar correlações, tendências e anomalias que o olho humano pode ignorar.</p>
                
                <div className="grid grid-cols-2 gap-4 pt-6">
                  <div className="bg-white/5 p-4 rounded-2xl border border-white/10">
                    <p className="text-[10px] font-black text-brand-gold uppercase tracking-[0.2em] mb-1">Precisão</p>
                    <p className="text-xl font-black">99.8%</p>
                  </div>
                  <div className="bg-white/5 p-4 rounded-2xl border border-white/10">
                    <p className="text-[10px] font-black text-brand-gold uppercase tracking-[0.2em] mb-1">Velocidade</p>
                    <p className="text-xl font-black">~15s/Análise</p>
                  </div>
                </div>
              </div>
              <div className="absolute top-0 right-0 w-80 h-80 bg-brand-green/20 blur-[120px] rounded-full -mr-40 -mt-20 opacity-50" />
            </div>

            <div className="bg-white border border-slate-200 p-8 rounded-[2.5rem] space-y-4 shadow-sm">
               <h4 className="font-black text-slate-800 flex items-center gap-2">
                 <CheckCircle2 className="w-5 h-5 text-brand-green" />
                 O que pode ser analisado?
               </h4>
               <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
                 {['Vendas e Faturamento', 'Gestão de Estoques', 'Planilhas de RH', 'Custos de Obra', 'Performance de Time', 'Dados Financeiros'].map((item, i) => (
                   <li key={i} className="flex items-center gap-2 text-xs font-bold text-slate-500 bg-slate-50 p-3 rounded-xl border border-slate-100">
                     <ArrowRight className="w-3 h-3 text-brand-gold" />
                     {item}
                   </li>
                 ))}
               </ul>
            </div>
          </div>
        </div>
      )}

      {/* Result Dashboard */}
      {result && (
        <div className="space-y-10 animate-in slide-in-from-bottom-10 duration-1000">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-slate-200 pb-8">
            <div className="space-y-1">
              <h2 className="text-3xl font-black text-slate-900 tracking-tight italic">{result.title}</h2>
              <p className="text-slate-500 font-bold">{result.description}</p>
            </div>
            <button 
              onClick={() => setResult(null)}
              className="px-6 py-3 bg-white border border-slate-200 rounded-2xl font-black text-xs text-slate-600 hover:bg-slate-50 transition-all flex items-center gap-2"
            >
              Nova Análise
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {result.kpis?.map((kpi: any, i: number) => (
              <div key={i} className="bg-white p-8 rounded-[2rem] border border-slate-200 shadow-xl group hover:-translate-y-2 transition-all duration-500">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{kpi.label}</p>
                    {kpi.trend === 'up' ? (
                      <TrendingUp className="w-4 h-4 text-emerald-500" />
                    ) : kpi.trend === 'down' ? (
                      <TrendingUp className="w-4 h-4 text-rose-500 rotate-180" />
                    ) : null}
                  </div>
                  <h3 className="text-3xl font-black text-slate-900 group-hover:text-brand-green transition-colors leading-none">{kpi.value}</h3>
                </div>
              </div>
            ))}
          </div>

          {/* Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {result.charts?.map((chart: any, i: number) => (
              <div key={i} className="bg-white p-10 rounded-[3rem] border border-slate-200 shadow-2xl space-y-8">
                <div className="flex items-center justify-between">
                  <h4 className="text-xl font-black text-slate-800 tracking-tight flex items-center gap-3 italic">
                    {chart.type === 'pie' ? <PieIcon className="w-5 h-5 text-brand-gold" /> : 
                     chart.type === 'line' ? <LineIcon className="w-5 h-5 text-brand-green" /> : 
                     <BarChart3 className="w-5 h-5 text-blue-600" />}
                    {chart.title}
                  </h4>
                </div>
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    {chart.type === 'pie' ? (
                      <PieChart>
                        <Pie
                          data={chart.data}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percent }) => `${(percent * 100).toFixed(0)}%`}
                          outerRadius={100}
                          innerRadius={60}
                          fill="#8884d8"
                          dataKey="value"
                          stroke="none"
                        >
                          {chart.data.map((_: any, index: number) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{borderRadius: '1rem', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}} />
                        <Legend iconType="circle" />
                      </PieChart>
                    ) : chart.type === 'line' ? (
                      <LineChart data={chart.data}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="name" fontSize={10} fontWeight="black" axisLine={false} tickLine={false} />
                        <YAxis fontSize={10} fontWeight="black" axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={{borderRadius: '1rem', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}} />
                        <Line type="monotone" dataKey="value" stroke="#007E7A" strokeWidth={4} dot={{r: 6, fill: '#007E7A', strokeWidth: 3, stroke: '#fff'}} />
                      </LineChart>
                    ) : (
                      <BarChart data={chart.data}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="name" fontSize={10} fontWeight="black" axisLine={false} tickLine={false} />
                        <YAxis fontSize={10} fontWeight="black" axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={{borderRadius: '1rem', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}} />
                        <Bar dataKey="value" fill="#007E7A" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    )}
                  </ResponsiveContainer>
                </div>
              </div>
            ))}
          </div>

          {/* Deep Insight */}
          <div className="bg-slate-900 p-12 rounded-[3.5rem] text-white space-y-8 relative overflow-hidden shadow-2xl">
            <div className="relative z-10 space-y-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-brand-green rounded-2xl">
                   <Sparkles className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-2xl font-black tracking-tight italic">Análise Profunda da I.A.</h3>
              </div>
              <p className="text-slate-300 text-lg leading-relaxed font-medium italic">
                "{result.insight}"
              </p>
            </div>
            <div className="absolute bottom-0 right-0 w-96 h-96 bg-brand-gold/10 blur-[120px] rounded-full -mr-32 -mb-32" />
          </div>
        </div>
      )}
    </div>
  );
}
