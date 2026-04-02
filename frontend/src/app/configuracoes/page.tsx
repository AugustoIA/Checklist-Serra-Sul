'use client';

import React, { useState } from 'react';
import { 
  Settings, 
  Globe, 
  Shield, 
  Cpu, 
  Paintbrush, 
  HardHat, 
  Save,
  CheckCircle2,
  Zap,
  Building2,
  Calendar,
  Layers,
  Sparkles,
  Clock,
  TrendingDown,
  Eye,
  EyeOff,
  Users
} from 'lucide-react';
import { UserManagementTab } from '@/components/admin/UserManagementTab';
import { useAuth } from '@/hooks/useAuth';

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('geral');
  const [isSaving, setIsSaving] = useState(false);
  const { user } = useAuth();
  const [saved, setSaved] = useState(false);
  
  // Security State
  const [passwords, setPasswords] = useState({ current: '', new: '', confirm: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleSave = () => {
    if (activeTab === 'seguranca') {
      if (passwords.new && passwords.new !== passwords.confirm) {
        setError('As senhas não coincidem');
        setTimeout(() => setError(''), 3000);
        return;
      }
      if (passwords.new && passwords.new.length < 8) {
        setError('A nova senha deve ter pelo menos 8 caracteres');
        setTimeout(() => setError(''), 3000);
        return;
      }
    }

    setIsSaving(true);
    setTimeout(() => {
      setIsSaving(false);
      setSaved(true);
      if (activeTab === 'seguranca') {
        setPasswords({ current: '', new: '', confirm: '' });
      }
      setTimeout(() => setSaved(false), 3000);
    }, 1500);
  };

  const tabs = [
    { id: 'geral', label: 'Geral', icon: Globe },
    { id: 'obra', label: 'Parâmetros', icon: HardHat },
    { id: 'ai', label: 'Inteligência Artificial', icon: Sparkles },
    { id: 'visual', label: 'Aparência', icon: Paintbrush },
    { id: 'seguranca', label: 'Segurança', icon: Shield },
    ...(user?.role === 'ADMIN' ? [{ id: 'usuarios', label: 'Usuários', icon: Users }] : []),
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-10 animate-in fade-in duration-700 pb-20">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white p-10 rounded-[3rem] border border-slate-200 shadow-xl relative overflow-hidden">
        <div className="relative z-10 space-y-2">
          <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-4 italic uppercase">
            <div className="p-3 bg-brand-gold rounded-2xl text-white"><Settings className="w-8 h-8" /></div>
            Configurações do Sistema
          </h1>
          <p className="text-slate-400 font-bold uppercase tracking-[0.2em] text-[10px] ml-16">Personalize sua experiência e parâmetros de engenharia</p>
        </div>
        
        <div className="relative z-10 flex items-center gap-4">
          {error && <span className="text-[10px] font-black text-rose-500 uppercase tracking-widest animate-pulse">{error}</span>}
          <button 
            onClick={handleSave}
            disabled={isSaving}
            className={`px-8 py-4 rounded-2xl font-black text-sm flex items-center gap-3 transition-all shadow-xl active:scale-95 ${
              saved ? 'bg-emerald-500 text-white' : 'bg-brand-dark text-white hover:bg-black hover:-translate-y-1'
            }`}
          >
            {isSaving ? 'SALVANDO...' : saved ? <><CheckCircle2 className="w-5 h-5" /> ALTERAÇÕES SALVAS</> : <><Save className="w-5 h-5" /> SALVAR PREFERÊNCIAS</>}
          </button>
        </div>
        
        <div className="absolute top-0 right-0 w-80 h-80 bg-brand-gold/10 blur-[100px] rounded-full -mr-40 -mt-20" />
      </div>

      <div className="flex flex-col lg:flex-row gap-10">
        {/* Navigation Sidebar */}
        <aside className="w-full lg:w-72 space-y-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center gap-4 px-6 py-5 rounded-[2rem] transition-all duration-300 font-black text-sm italic tracking-tight ${
                activeTab === tab.id 
                  ? 'bg-brand-dark text-white shadow-brand-dark/20 shadow-2xl translate-x-3 scale-105' 
                  : 'text-slate-400 hover:bg-white hover:text-slate-800'
              }`}
            >
              <tab.icon className={`w-5 h-5 ${activeTab === tab.id ? 'text-brand-gold' : ''}`} />
              {tab.label}
            </button>
          ))}
        </aside>

        {/* Content Area */}
        <main className="flex-1 bg-white rounded-[3.5rem] border border-slate-200 shadow-2xl p-12 min-h-[600px] relative overflow-hidden">
          {activeTab === 'geral' && (
            <div className="space-y-10 animate-in slide-in-from-right-10 duration-500">
              <div className="space-y-2">
                <h3 className="text-2xl font-black text-slate-800 italic uppercase">Identidade do Projeto</h3>
                <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Informações base que aparecem em relatórios e cabeçalhos</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Nome da Planta / Obra</label>
                  <div className="relative group">
                    <Building2 className="absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300 group-focus-within:text-brand-gold transition-colors" />
                    <input 
                      type="text" 
                      defaultValue="Planta Serra Sul - Vale S.A."
                      className="w-full bg-slate-50 border-none rounded-3xl py-5 px-14 font-black text-slate-700 outline-none focus:ring-4 focus:ring-brand-gold/10 transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Data de Início Oficial</label>
                  <div className="relative group">
                    <Calendar className="absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
                    <input 
                      type="date" 
                      defaultValue="2024-01-15"
                      className="w-full bg-slate-50 border-none rounded-3xl py-5 px-14 font-black text-slate-700 outline-none focus:ring-4 focus:ring-brand-gold/10 transition-all"
                    />
                  </div>
                </div>
              </div>

              <div className="p-8 bg-brand-dark/5 rounded-[2.5rem] border border-brand-dark/5 space-y-4">
                 <div className="flex items-center gap-3">
                   <div className="p-2 bg-brand-gold rounded-xl text-white"><Layers className="w-5 h-5" /></div>
                   <h4 className="font-black text-slate-800 text-sm uppercase">Unidades de Medida Padrão</h4>
                 </div>
                 <p className="text-xs text-slate-500 font-medium">Configure como o sistema deve interpretar os dados importados de planilhas se não houver especificação.</p>
                 <div className="flex flex-wrap gap-3 pt-2">
                    {['m²', 'un', 'vb', 'h', 'kg'].map(u => (
                      <span key={u} className="px-5 py-2 bg-white rounded-full font-black text-[10px] border border-slate-100 shadow-sm text-slate-600">{u}</span>
                    ))}
                    <button className="px-5 py-2 bg-slate-900 text-white rounded-full font-black text-[10px] hover:scale-110 transition-transform">+ Nova</button>
                 </div>
              </div>
            </div>
          )}

          {activeTab === 'ai' && (
            <div className="space-y-10 animate-in slide-in-from-right-10 duration-500">
              <div className="space-y-2">
                <h3 className="text-2xl font-black text-slate-800 italic uppercase flex items-center gap-3">
                  <Zap className="w-7 h-7 text-brand-gold" />
                  Engine de Inteligência
                </h3>
                <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Controle o cérebro do sistema Serra Sul</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <div className="bg-slate-900 p-8 rounded-[2.5rem] text-white space-y-6 relative overflow-hidden group hover:scale-[1.02] transition-transform duration-500">
                    <div className="relative z-10 flex justify-between items-start">
                       <p className="text-[10px] font-black uppercase tracking-widest text-brand-gold">Modelo Atual</p>
                       <div className="w-3 h-3 bg-emerald-500 rounded-full animate-pulse" />
                    </div>
                    <h4 className="relative z-10 text-3xl font-black italic">Gemini 1.5 Flash</h4>
                    <p className="relative z-10 text-slate-400 text-xs leading-relaxed font-bold">Equilíbrio perfeito entre velocidade extrema e precisão para análise de documentos.</p>
                    <div className="absolute bottom-0 right-0 w-32 h-32 bg-brand-gold/5 blur-[40px] rounded-full group-hover:bg-brand-gold/20 transition-all" />
                 </div>

                 <div className="border-2 border-dashed border-slate-100 p-8 rounded-[2.5rem] space-y-6 flex flex-col justify-center items-center text-center hover:border-brand-gold/20 transition-all cursor-pointer">
                    <div className="p-4 bg-slate-50 rounded-2xl"><Cpu className="w-8 h-8 text-slate-300" /></div>
                    <div>
                       <h4 className="font-black text-slate-800 uppercase italic">Mudar para v1.5 Pro</h4>
                       <p className="text-[10px] text-slate-400 font-bold uppercase mt-1">Mais poder, maior latência</p>
                    </div>
                 </div>
              </div>

              <div className="space-y-4 pt-4 border-t border-slate-100">
                <div className="flex items-center justify-between">
                   <div className="space-y-1">
                      <p className="font-black text-slate-800 italic">Auto-Tagging de Imóveis</p>
                      <p className="text-xs text-slate-400 font-medium italic">Permitir que a I.A. sugira etiquetas baseadas em metas e atrasos.</p>
                   </div>
                   <div className="w-14 h-8 bg-brand-green rounded-full p-1 cursor-pointer">
                      <div className="w-6 h-6 bg-white rounded-full shadow-lg translate-x-6 transition-transform" />
                   </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'visual' && (
            <div className="space-y-10 animate-in slide-in-from-right-10 duration-500">
              <div className="space-y-2">
                <h3 className="text-2xl font-black text-slate-800 italic uppercase flex items-center gap-3">
                  <Paintbrush className="w-7 h-7 text-brand-gold" />
                  Personalização Visual
                </h3>
                <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Ajuste a interface para o seu conforto</p>
              </div>

              <div className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                   <div className="p-6 bg-slate-50 rounded-3xl border-4 border-brand-gold transition-all cursor-pointer group shadow-xl">
                      <div className="flex items-center justify-between mb-4">
                         <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-sm"><Globe className="w-5 h-5 text-slate-400" /></div>
                         <div className="w-6 h-6 rounded-full bg-brand-gold flex items-center justify-center text-white"><CheckCircle2 className="w-4 h-4" /></div>
                      </div>
                      <h4 className="font-black text-slate-800 italic uppercase">Modo Light</h4>
                      <p className="text-[10px] text-slate-400 font-bold uppercase mt-1">Alta visibilidade para campo</p>
                   </div>

                   <div className="p-6 bg-slate-900 rounded-3xl border-2 border-slate-800 opacity-60 hover:opacity-100 transition-all cursor-pointer group">
                      <div className="flex items-center justify-between mb-4">
                         <div className="w-10 h-10 bg-slate-800 rounded-xl flex items-center justify-center shadow-sm"><Zap className="w-5 h-5 text-slate-500" /></div>
                         <div className="w-5 h-5 rounded-full border-2 border-slate-700" />
                      </div>
                      <h4 className="font-black text-white italic uppercase">Modo Dark</h4>
                      <p className="text-[10px] text-slate-500 font-bold uppercase mt-1">Redução de fadiga ocular</p>
                   </div>
                </div>

                <div className="space-y-4">
                   <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Cor de Destaque Primária</label>
                   <div className="flex gap-4">
                      {['#D4AF37', '#006747', '#1E293B', '#E11D48'].map((color, i) => (
                        <div 
                          key={color}
                          className={`w-12 h-12 rounded-2xl cursor-pointer border-4 transition-all hover:scale-110 shadow-lg ${i === 0 ? 'border-brand-gold/40' : 'border-transparent'}`}
                          style={{ backgroundColor: color }}
                        />
                      ))}
                   </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'seguranca' && (
            <div className="space-y-10 animate-in slide-in-from-right-10 duration-500">
              <div className="space-y-2">
                <h3 className="text-2xl font-black text-slate-800 italic uppercase flex items-center gap-3">
                  <Shield className="w-7 h-7 text-brand-gold" />
                  Privacidade & Acesso
                </h3>
                <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Proteja sua conta e dados da obra</p>
              </div>

              <div className="space-y-8 bg-slate-50 p-8 rounded-[2.5rem] border border-slate-100">
                 <div className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Senha Atual</label>
                      <div className="relative">
                        <input 
                          type={showPassword ? "text" : "password"} 
                          value={passwords.current}
                          onChange={(e) => setPasswords({...passwords, current: e.target.value})}
                          placeholder="••••••••" 
                          className="w-full bg-white border-none rounded-2xl py-4 px-6 font-bold text-slate-700 outline-none focus:ring-4 focus:ring-brand-gold/10 transition-all border border-slate-100 shadow-sm" 
                        />
                        <button 
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-6 top-1/2 -translate-y-1/2 text-slate-300 hover:text-brand-gold transition-colors"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Nova Senha</label>
                        <input 
                          type="password" 
                          value={passwords.new}
                          onChange={(e) => setPasswords({...passwords, new: e.target.value})}
                          placeholder="Mínimo 8 caracteres" 
                          className="w-full bg-white border-none rounded-2xl py-4 px-6 font-bold text-slate-700 outline-none focus:ring-4 focus:ring-brand-gold/10 transition-all border border-slate-100 shadow-sm" 
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Confirmar Nova Senha</label>
                        <input 
                          type="password" 
                          value={passwords.confirm}
                          onChange={(e) => setPasswords({...passwords, confirm: e.target.value})}
                          placeholder="Repita a senha" 
                          className="w-full bg-white border-none rounded-2xl py-4 px-6 font-bold text-slate-700 outline-none focus:ring-4 focus:ring-brand-gold/10 transition-all border border-slate-100 shadow-sm" 
                        />
                      </div>
                    </div>
                 </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <div className="p-6 bg-emerald-50 rounded-3xl border border-emerald-100 flex items-center justify-between shadow-sm">
                    <div className="space-y-1">
                       <h4 className="font-black text-emerald-800 text-xs uppercase italic">Duplo Fator (2FA)</h4>
                       <p className="text-[10px] text-emerald-600 font-bold">Proteção Extra via E-mail</p>
                    </div>
                    <div className="w-12 h-6 bg-emerald-500 rounded-full flex items-center px-1">
                       <div className="w-4 h-4 bg-white rounded-full translate-x-6" />
                    </div>
                 </div>

                 <div className="p-6 bg-slate-100 rounded-3xl border border-slate-200 flex items-center justify-between opacity-50 shadow-sm">
                    <div className="space-y-1">
                       <h4 className="font-black text-slate-600 text-xs uppercase italic tracking-tighter">Limitar Sessões</h4>
                       <p className="text-[10px] text-slate-400 font-bold italic">Impedir logins múltiplos</p>
                    </div>
                    <div className="w-12 h-6 bg-slate-300 rounded-full flex items-center px-1">
                       <div className="w-4 h-4 bg-white rounded-full translate-x-0" />
                    </div>
                 </div>
              </div>
            </div>
          )}

          {activeTab === 'usuarios' && user?.role === 'ADMIN' && (
            <UserManagementTab />
          )}

          {activeTab === 'obra' && (
            <div className="space-y-10 animate-in slide-in-from-right-10 duration-500">
               <div className="space-y-2">
                  <h3 className="text-2xl font-black text-slate-800 italic uppercase flex items-center gap-3">
                    <HardHat className="w-7 h-7 text-brand-gold" />
                    Parâmetros Críticos de Obra
                  </h3>
                  <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Defina os gatilhos para alertas e cálculos de produtividade</p>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-4 p-8 bg-slate-50 rounded-[2.5rem] border border-slate-100">
                     <div className="flex items-center gap-3 mb-2">
                        <Clock className="w-5 h-5 text-brand-gold" />
                        <h4 className="font-black text-slate-800 text-xs uppercase italic">Jornada de Trabalho</h4>
                     </div>
                     <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Horas Úteis por Dia (H.H.)</label>
                        <input type="number" defaultValue="8.8" className="w-full bg-white border-none rounded-2xl py-4 px-6 font-black text-slate-700 outline-none focus:ring-4 focus:ring-brand-gold/10 shadow-sm" />
                     </div>
                  </div>

                  <div className="space-y-4 p-8 bg-slate-50 rounded-[2.5rem] border border-slate-100">
                     <div className="flex items-center gap-3 mb-2">
                        <TrendingDown className="w-5 h-5 text-rose-500" />
                        <h4 className="font-black text-slate-800 text-xs uppercase italic">Gatilho de Atraso</h4>
                     </div>
                     <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">% Desvio Curva S (Alerta)</label>
                        <input type="number" defaultValue="5" className="w-full bg-white border-none rounded-2xl py-4 px-6 font-black text-slate-700 outline-none focus:ring-4 focus:ring-brand-gold/10 shadow-sm" />
                     </div>
                  </div>
               </div>

               <div className="p-8 bg-brand-dark rounded-[2.5rem] text-white flex items-center justify-between shadow-2xl relative overflow-hidden">
                  <div className="relative z-10 space-y-1">
                     <h4 className="text-lg font-black italic">Modo de Auditoria Contínua</h4>
                     <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Validar todos os checklists via I.A. antes da aprovação final</p>
                  </div>
                  <div className="relative z-10 w-14 h-8 bg-brand-green rounded-full p-1 cursor-pointer">
                     <div className="w-6 h-6 bg-white rounded-full shadow-lg translate-x-6 transition-transform" />
                  </div>
                  <div className="absolute top-0 right-0 w-32 h-32 bg-brand-gold/10 blur-[40px] rounded-full" />
               </div>
            </div>
          )}

          <div className="absolute -bottom-20 -right-20 w-96 h-96 bg-brand-gold/5 blur-[120px] rounded-full" />
        </main>
      </div>
    </div>
  );
}
