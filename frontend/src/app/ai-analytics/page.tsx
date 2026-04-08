'use client';

import React, { useState } from 'react';
import { 
  Upload, 
  Sparkles, 
  BarChart3, 
  PieChart as PieIcon, 
  LineChart as LineIcon,
  TrendingUp,
  TrendingDown,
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
        <h2 className="text-2xl font-bold text-slate-800">Acesso Restrito</h2>
        <p className="text-slate-500">Apenas administradores podem acessar o BI Inteligente.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10 animate-in fade-in duration-700 mt-6">
      {/* Header */}
      <div className="bg-white p-4 border border-slate-200 rounded-sm shadow-sm flex items-center justify-between">
        <div className="border-l-4 border-brand-green pl-4">
          <h1 className="text-xl font-black text-slate-800 uppercase tracking-widest flex items-center gap-2">
            <BrainCircuit className="w-5 h-5 text-brand-green" />
            Machine Learning BI
          </h1>
          <p className="text-slate-400 font-bold uppercase tracking-widest text-[9px] mt-0.5">Modelagem Universal de Dados por IA</p>
        </div>
      </div>

      {!result && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Form Side */}
          <div className="bg-white p-6 rounded-sm border border-slate-200 shadow-sm space-y-6">
            <div className="space-y-3">
              <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">1. Origem dos Dados</h3>
              <div className="border-2 border-dashed border-slate-200 rounded-sm p-6 text-center hover:border-brand-green/50 hover:bg-slate-50 transition-all group relative">
                <input 
                  type="file" 
                  accept=".csv,.xlsx,.xls" 
                  onChange={handleFileUpload}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
                <div className="flex flex-col items-center gap-3">
                   <div className="p-3 bg-slate-100 rounded-sm group-hover:bg-brand-green/10 transition-colors">
                     <FileSpreadsheet className="w-6 h-6 text-slate-400 group-hover:text-brand-green" />
                   </div>
                   <div className="space-y-0.5">
                     <p className="font-black text-xs text-slate-700 uppercase">{file ? file.name : 'Selecione Base de Dados'}</p>
                     <p className="text-[9px] text-slate-400 font-black uppercase tracking-widest">.CSV, .XLSX, .XLS</p>
                   </div>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">2. Parâmetros Analíticos (Prompt)</h3>
              <textarea 
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Exemplo: Fazer projeção de custos para os próximos 3 meses com base no histórico... (Opcional)"
                className="w-full h-24 bg-slate-50 border border-slate-200 rounded-sm p-4 text-[10px] font-black uppercase tracking-widest text-slate-700 focus:border-brand-navy outline-none resize-none placeholder:text-slate-300"
              />
            </div>

            <button 
              onClick={startAnalysis}
              disabled={!file || loading}
              className={`w-full py-3 rounded-sm font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 transition-all ${
                !file || loading 
                  ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed' 
                  : 'bg-brand-navy text-white hover:bg-slate-800 shadow-sm border border-brand-navy'
              }`}
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Processando Modelo...
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4 text-brand-gold" />
                  Gerar Dashboard
                </>
              )}
            </button>
            {error && <p className="text-rose-500 text-[10px] font-black text-center mt-2 uppercase tracking-widest">Falha: {error}</p>}
          </div>

          {/* Tips Side */}
          <div className="space-y-4">
            <div className="bg-brand-navy rounded-sm p-6 text-white relative overflow-hidden shadow-sm border border-slate-800">
              <div className="relative z-10 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white/10 rounded-sm">
                    <Sparkles className="w-4 h-4 text-brand-gold" />
                  </div>
                  <h3 className="text-sm font-black uppercase tracking-widest">Inteligência de Mercado</h3>
                </div>
                <p className="text-slate-300 text-[10px] uppercase tracking-widest leading-relaxed">
                  O motor de IA identifica correlações, tendências estruturais e anomalias logísticas imperceptíveis ao olho humano.
                </p>
                
                <div className="grid grid-cols-2 gap-4 pt-4 mt-4 border-t border-white/10">
                  <div>
                    <p className="text-[8px] font-black text-brand-gold uppercase tracking-widest mb-0.5">Precisão Modelo</p>
                    <p className="text-sm font-black tracking-widest">99.8%</p>
                  </div>
                  <div>
                    <p className="text-[8px] font-black text-brand-gold uppercase tracking-widest mb-0.5">Tempo Processamento</p>
                    <p className="text-sm font-black tracking-widest">~15s / Run</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 p-6 rounded-sm shadow-sm">
               <h4 className="text-[10px] font-black text-slate-800 uppercase tracking-widest mb-4 flex items-center gap-2">
                 <CheckCircle2 className="w-4 h-4 text-brand-green" /> Casos de Uso Validados
               </h4>
               <ul className="grid grid-cols-1 md:grid-cols-2 gap-2">
                 {['Custos Logísticos', 'Gestão de Insumos', 'Produtividade de Equipe', 'Auditoria Financeira', 'Projeção de Obras', 'Health Score'].map((item, i) => (
                   <li key={i} className="flex items-center gap-2 text-[9px] font-black text-slate-600 bg-slate-50 p-2 rounded-sm border border-slate-100 uppercase tracking-widest">
                     <ArrowRight className="w-2.5 h-2.5 text-brand-gold flex-shrink-0" />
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
        <div className="space-y-6 animate-in slide-in-from-bottom-10 duration-1000">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white p-6 border border-slate-200 rounded-sm shadow-sm">
            <div className="border-l-4 border-brand-green pl-4">
              <h2 className="text-xl font-black text-slate-900 tracking-widest uppercase">{result.title}</h2>
              <p className="text-slate-500 font-black text-[9px] uppercase tracking-widest mt-1">{result.description}</p>
            </div>
            <button 
              onClick={() => setResult(null)}
              className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-sm font-black text-[9px] uppercase tracking-widest text-slate-600 hover:bg-slate-100 transition-all flex items-center gap-2"
            >
              Nova Análise
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          {/* KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {result.kpis?.map((kpi: any, i: number) => (
              <div key={i} className="bg-white p-4 rounded-sm border border-slate-200 shadow-sm transition-all group">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">{kpi.label}</p>
                  {kpi.trend === 'up' ? (
                    <div className="p-1 bg-emerald-50 rounded-sm"><TrendingUp className="w-3 h-3 text-emerald-500" /></div>
                  ) : kpi.trend === 'down' ? (
                    <div className="p-1 bg-rose-50 rounded-sm"><TrendingDown className="w-3 h-3 text-rose-500" /></div>
                  ) : null}
                </div>
                <h3 className="text-xl font-black text-slate-800 tracking-tight leading-none truncate" title={kpi.value}>{kpi.value}</h3>
              </div>
            ))}
          </div>

          {/* Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {result.charts?.map((chart: any, i: number) => (
              <div key={i} className="bg-white p-6 rounded-sm border border-slate-200 shadow-sm flex flex-col">
                <div className="mb-6">
                  <h4 className="text-[10px] font-black text-slate-800 uppercase tracking-widest flex items-center gap-2">
                    {chart.type === 'pie' ? <PieIcon className="w-4 h-4 text-brand-gold" /> : 
                     chart.type === 'line' ? <LineIcon className="w-4 h-4 text-brand-green" /> : 
                     <BarChart3 className="w-4 h-4 text-blue-600" />}
                    {chart.title}
                  </h4>
                </div>
                <div className="h-[250px] w-full flex-1">
                  <ResponsiveContainer width="100%" height="100%">
                    {chart.type === 'pie' ? (
                      <PieChart>
                        <Pie
                          data={chart.data}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percent }) => `${(percent * 100).toFixed(0)}%`}
                          outerRadius={80}
                          innerRadius={40}
                          dataKey="value"
                          stroke="none"
                        >
                          {chart.data.map((_: any, index: number) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{borderRadius: '0.125rem', padding: '8px', fontSize: '10px', textTransform: 'uppercase', fontWeight: '900', border: '1px solid #e2e8f0', boxShadow: 'none'}} />
                        <Legend iconType="square" wrapperStyle={{fontSize: '9px', fontWeight: '900', textTransform: 'uppercase'}} />
                      </PieChart>
                    ) : chart.type === 'line' ? (
                      <LineChart data={chart.data}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="name" fontSize={9} fontWeight="900" textAnchor="end" height={40} angle={-45} tick={{fill: '#94a3b8'}} axisLine={false} tickLine={false} />
                        <YAxis fontSize={9} fontWeight="900" tick={{fill: '#94a3b8'}} width={35} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={{borderRadius: '0.125rem', padding: '8px', fontSize: '10px', textTransform: 'uppercase', fontWeight: '900', border: '1px solid #e2e8f0', boxShadow: 'none'}} />
                        <Line type="monotone" dataKey="value" stroke="#007E7A" strokeWidth={2} dot={{r: 3, fill: '#007E7A', strokeWidth: 1, stroke: '#fff'}} activeDot={{r: 5}} />
                      </LineChart>
                    ) : (
                      <BarChart data={chart.data}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="name" fontSize={9} fontWeight="900" textAnchor="end" height={40} angle={-45} tick={{fill: '#94a3b8'}} axisLine={false} tickLine={false} />
                        <YAxis fontSize={9} fontWeight="900" tick={{fill: '#94a3b8'}} width={35} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={{borderRadius: '0.125rem', padding: '8px', fontSize: '10px', textTransform: 'uppercase', fontWeight: '900', border: '1px solid #e2e8f0', boxShadow: 'none'}} />
                        <Bar dataKey="value" fill="#007E7A" radius={[2, 2, 0, 0]} />
                      </BarChart>
                    )}
                  </ResponsiveContainer>
                </div>
              </div>
            ))}
          </div>

          {/* Deep Insight */}
          <div className="bg-slate-50 border border-slate-200 p-6 rounded-sm space-y-4 shadow-sm border-l-4 border-l-brand-gold">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-brand-gold border border-amber-500 rounded-sm">
                 <Sparkles className="w-4 h-4 text-slate-900" />
              </div>
              <h3 className="text-[10px] font-black text-slate-800 uppercase tracking-widest">Súmula Executiva (IA Insight)</h3>
            </div>
            <p className="text-slate-600 text-sm font-bold leading-relaxed pl-2 border-l-2 border-slate-200">
              {result.insight}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
