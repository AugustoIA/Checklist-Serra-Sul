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
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-700 pb-24 mt-6">
      {/* Header */}
      <div className="page-header">
        <div className="space-y-1">
          <h1 className="text-[17px] font-bold text-gray-900 tracking-tight flex items-center gap-2.5">
            <Settings className="w-5 h-5 text-[#10B981]" />
            Configurações do Sistema
          </h1>
          <p className="text-[12px] font-medium text-[#8E8E93]">Parâmetros de engenharia e controle de acesso</p>
        </div>

        <div className="flex items-center gap-3">
          {error && (
            <span className="text-[12px] font-semibold text-rose-500 bg-rose-50 border border-rose-200 px-3 py-1.5 rounded-xl">
              {error}
            </span>
          )}
          <button
            onClick={handleSave}
            disabled={isSaving}
            className={`btn-primary ${saved ? '!bg-[#10B981]' : ''}`}
          >
            {isSaving ? (
              <span className="flex items-center gap-2"><span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" /> Salvando...</span>
            ) : saved ? (
              <><CheckCircle2 className="w-4 h-4" /> Salvo</>
            ) : (
              <><Save className="w-4 h-4" /> Salvar preferências</>
            )}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Navigation Sidebar */}
        <aside className="lg:col-span-1 flex flex-col gap-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all text-[13px] font-semibold ${
                activeTab === tab.id
                  ? 'bg-[#10B981] text-white shadow-sm'
                  : 'bg-white text-[#8E8E93] border border-gray-200 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              <tab.icon className={`w-4 h-4 ${activeTab === tab.id ? 'text-white' : 'text-[#8E8E93]'}`} />
              {tab.label}
            </button>
          ))}
        </aside>

        {/* Content Area */}
        <main className="lg:col-span-3 bg-white rounded-sm border border-slate-200 shadow-sm p-6 min-h-[500px]">
          {activeTab === 'geral' && (
            <div className="space-y-6 animate-in slide-in-from-right-10 duration-500">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest">Identidade do Projeto</h3>
                <p className="text-slate-400 text-[9px] font-black uppercase tracking-widest mt-1">Metadados de Relatórios & Operação</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[9px] font-black text-slate-600 uppercase tracking-widest">Nome da Obra</label>
                  <div className="relative">
                    <Building2 className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                    <input 
                      type="text" 
                      defaultValue="Planta Serra Sul - Vale S.A."
                      className="w-full bg-slate-50 border border-slate-200 rounded-sm py-2 pl-8 pr-3 font-black text-[10px] text-slate-800 uppercase outline-none focus:border-brand-navy transition-colors truncate"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[9px] font-black text-slate-600 uppercase tracking-widest">Data Início Checklists</label>
                  <div className="relative">
                    <Calendar className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
                    <input 
                      type="date" 
                      defaultValue="2024-01-15"
                      className="w-full bg-slate-50 border border-slate-200 rounded-sm py-2 pl-8 pr-2 font-black text-[10px] text-slate-800 uppercase outline-none focus:border-brand-navy transition-colors"
                    />
                  </div>
                </div>
              </div>

              <div className="p-4 bg-slate-50 rounded-sm border border-slate-200 space-y-3">
                 <div className="flex items-center gap-2 mb-2">
                   <Layers className="w-4 h-4 text-brand-navy" />
                   <h4 className="font-black text-slate-800 text-[10px] uppercase tracking-widest">Unidades Base de Inventário</h4>
                 </div>
                 <p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest">Configuração default para cadastros rápidos.</p>
                 <div className="flex flex-wrap gap-2 pt-2">
                    {['M2', 'UN', 'VB', 'HH', 'KG'].map(u => (
                      <span key={u} className="px-3 py-1 bg-white rounded-sm font-black text-[9px] uppercase tracking-widest border border-slate-200 shadow-sm text-brand-navy">{u}</span>
                    ))}
                    <button className="px-3 py-1 bg-brand-navy text-white rounded-sm font-black text-[9px] uppercase tracking-widest hover:bg-slate-800 transition-colors shadow-sm border border-transparent">+ ADD</button>
                 </div>
              </div>
            </div>
          )}

          {activeTab === 'ai' && (
            <div className="space-y-6 animate-in slide-in-from-right-10 duration-500">
              <div className="border-b border-slate-100 pb-3 flex items-center gap-2">
                <Zap className="w-4 h-4 text-brand-gold" />
                <div>
                  <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest">IA Engine</h3>
                  <p className="text-slate-400 text-[9px] font-black uppercase tracking-widest mt-1">Configuração de Processamento Neural</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 {/* Current Model */}
                 <div className="bg-white border-2 border-brand-green p-4 rounded-sm space-y-3 shadow-sm relative">
                    <div className="absolute top-2 right-2 flex items-center gap-1.5 bg-emerald-50 text-emerald-600 px-2 py-0.5 rounded-sm border border-emerald-100">
                      <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                      <span className="text-[8px] font-black uppercase tracking-widest">Ativo</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Cpu className="w-4 h-4 text-brand-green" />
                      <h4 className="text-xs font-black text-slate-800 uppercase tracking-widest">Gemini 1.5 Flash</h4>
                    </div>
                    <p className="text-slate-500 text-[9px] font-bold uppercase tracking-widest leading-relaxed">
                      Equilíbrio perfeito de latência para extração de dados e RDOs diários.
                    </p>
                 </div>

                 {/* Available Model */}
                 <div className="bg-slate-50 border border-slate-200 p-4 rounded-sm space-y-3 shadow-sm cursor-pointer hover:border-brand-navy hover:bg-slate-100 transition-all">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Cpu className="w-4 h-4 text-slate-400" />
                        <h4 className="text-xs font-black text-slate-600 uppercase tracking-widest">Gemini 1.5 Pro</h4>
                      </div>
                    </div>
                    <p className="text-slate-500 text-[9px] font-bold uppercase tracking-widest leading-relaxed">
                      Maior precisão em auditorias complexas, porém resposta mais lenta (~2s adic.)
                    </p>
                 </div>
              </div>

              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-sm">
                   <div className="space-y-0.5">
                      <p className="font-black text-[10px] text-slate-800 uppercase tracking-widest">Auto-Tagging Assistido</p>
                      <p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest">IA insere alertas automaticamente caso identifique atraso cruzado em Cronogramas.</p>
                   </div>
                   <div className="w-10 h-5 bg-brand-green border border-brand-green rounded-sm p-0.5 cursor-pointer shadow-sm">
                      <div className="w-4 h-4 bg-white rounded-sm translate-x-5 transition-transform" />
                   </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'visual' && (
            <div className="space-y-6 animate-in slide-in-from-right-10 duration-500">
              <div className="border-b border-slate-100 pb-3 flex items-center gap-2">
                <Paintbrush className="w-4 h-4 text-brand-gold" />
                <div>
                  <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest">Aparência do Workspace</h3>
                  <p className="text-slate-400 text-[9px] font-black uppercase tracking-widest mt-1">Configuração de Temas & Densidade</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 {/* Light */}
                 <div className="p-4 bg-white rounded-sm border-2 border-brand-navy shadow-sm cursor-pointer group flex flex-col justify-between h-24">
                    <div className="flex items-center justify-between">
                       <div className="flex items-center gap-2">
                         <Globe className="w-4 h-4 text-brand-navy" />
                         <h4 className="font-black text-sm text-brand-navy uppercase tracking-widest">Padrão Day</h4>
                       </div>
                       <CheckCircle2 className="w-4 h-4 text-brand-navy" />
                    </div>
                    <p className="text-[9px] text-slate-500 font-black uppercase tracking-widest">Visibilidade para campo (Alta Luz)</p>
                 </div>

                 {/* Dark */}
                 <div className="p-4 bg-slate-900 rounded-sm border border-slate-700 shadow-sm cursor-pointer group flex flex-col justify-between h-24 opacity-80 hover:opacity-100">
                    <div className="flex items-center justify-between">
                       <div className="flex items-center gap-2">
                         <Zap className="w-4 h-4 text-slate-400" />
                         <h4 className="font-black text-sm text-slate-300 uppercase tracking-widest">Noturno (Bi/Adm)</h4>
                       </div>
                       <div className="w-3 h-3 rounded-full border border-slate-600" />
                    </div>
                    <p className="text-[9px] text-slate-400 font-black uppercase tracking-widest">Contraste p/ escritório</p>
                 </div>
              </div>

              <div className="space-y-2 pt-2">
                 <label className="text-[9px] font-black text-slate-600 uppercase tracking-widest">Identidade Visual Primária (Acentos)</label>
                 <div className="flex gap-3">
                    {['#F2A900', '#007E7A', '#1E293B', '#E11D48'].map((color, i) => (
                      <div 
                        key={color}
                        className={`w-8 h-8 rounded-sm cursor-pointer border-2 transition-all hover:scale-110 shadow-sm ${i === 0 ? 'border-slate-800' : 'border-transparent'}`}
                        style={{ backgroundColor: color }}
                        title={color}
                      />
                    ))}
                 </div>
              </div>
            </div>
          )}

          {activeTab === 'seguranca' && (
            <div className="space-y-6 animate-in slide-in-from-right-10 duration-500">
              <div className="border-b border-slate-100 pb-3 flex items-center gap-2">
                <Shield className="w-4 h-4 text-brand-gold" />
                <div>
                  <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest">Segurança de Acesso</h3>
                  <p className="text-slate-400 text-[9px] font-black uppercase tracking-widest mt-1">Gerenciamento de Credenciais</p>
                </div>
              </div>

              <div className="space-y-4 bg-slate-50 p-6 rounded-sm border border-slate-200 shadow-sm">
                 <div className="space-y-1.5">
                   <label className="text-[9px] font-black text-slate-600 uppercase tracking-widest">Senha Operacional Atual</label>
                   <div className="relative">
                     <input 
                       type={showPassword ? "text" : "password"} 
                       value={passwords.current}
                       onChange={(e) => setPasswords({...passwords, current: e.target.value})}
                       placeholder="••••••••" 
                       className="w-full bg-white border border-slate-200 rounded-sm py-2 px-3 font-bold text-xs text-slate-800 outline-none focus:border-brand-navy transition-colors" 
                     />
                     <button 
                       onClick={() => setShowPassword(!showPassword)}
                       className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-brand-navy transition-colors"
                     >
                       {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                     </button>
                   </div>
                 </div>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                   <div className="space-y-1.5">
                     <label className="text-[9px] font-black text-brand-navy uppercase tracking-widest">Nova Senha</label>
                     <input 
                       type="password" 
                       value={passwords.new}
                       onChange={(e) => setPasswords({...passwords, new: e.target.value})}
                       placeholder="Mín. 8 caracteres" 
                       className="w-full bg-white border border-slate-200 rounded-sm py-2 px-3 font-bold text-xs text-slate-800 outline-none focus:border-brand-navy focus:ring-1 focus:ring-brand-navy/20 transition-colors" 
                     />
                   </div>
                   <div className="space-y-1.5">
                     <label className="text-[9px] font-black text-brand-navy uppercase tracking-widest">Confirmar Senha</label>
                     <input 
                       type="password" 
                       value={passwords.confirm}
                       onChange={(e) => setPasswords({...passwords, confirm: e.target.value})}
                       placeholder="Repita a senha" 
                       className="w-full bg-white border border-slate-200 rounded-sm py-2 px-3 font-bold text-xs text-slate-800 outline-none focus:border-brand-navy focus:ring-1 focus:ring-brand-navy/20 transition-colors" 
                     />
                   </div>
                 </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                 {/* 2FA MOCK */}
                 <div className="flex items-center justify-between p-4 bg-white border border-slate-200 rounded-sm shadow-sm">
                    <div className="space-y-0.5">
                       <h4 className="font-black text-slate-800 text-[10px] uppercase tracking-widest flex items-center gap-1.5">
                         MFA <span className="text-[8px] bg-slate-100 text-slate-500 px-1 py-0.5 rounded-sm">Duplo Fator</span>
                       </h4>
                       <p className="text-[8px] text-slate-400 font-black uppercase tracking-widest">Offline em Campo</p>
                    </div>
                    <div className="w-8 h-4 bg-slate-200 border border-slate-300 rounded-sm p-px cursor-not-allowed">
                       <div className="w-3 h-3 bg-white border border-slate-300 rounded-sm" />
                    </div>
                 </div>
                 {/* SESSIONS Limit */}
                 <div className="flex items-center justify-between p-4 bg-white border border-slate-200 rounded-sm shadow-sm">
                    <div className="space-y-0.5">
                       <h4 className="font-black text-slate-800 text-[10px] uppercase tracking-widest">Sessão Exclusiva</h4>
                       <p className="text-[8px] text-slate-400 font-black uppercase tracking-widest">Autologoff noutras guias</p>
                    </div>
                    <div className="w-8 h-4 bg-brand-green border border-brand-green rounded-sm p-px cursor-pointer">
                       <div className="w-3 h-3 bg-white rounded-sm translate-x-4 transition-transform shadow-sm" />
                    </div>
                 </div>
              </div>
            </div>
          )}

          {activeTab === 'usuarios' && user?.role === 'ADMIN' && (
            <div className="animate-in slide-in-from-right-10 duration-500">
               <UserManagementTab />
            </div>
          )}

          {activeTab === 'obra' && (
            <div className="space-y-6 animate-in slide-in-from-right-10 duration-500">
               <div className="border-b border-slate-100 pb-3 flex items-center gap-2">
                 <HardHat className="w-4 h-4 text-brand-gold" />
                 <div>
                   <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest">Métricas & Gatilhos</h3>
                   <p className="text-slate-400 text-[9px] font-black uppercase tracking-widest mt-1">Produtividade Base</p>
                 </div>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 bg-white border border-slate-200 rounded-sm shadow-sm space-y-3">
                     <div className="flex items-center gap-2 mb-2">
                        <Clock className="w-4 h-4 text-brand-navy" />
                        <h4 className="font-black text-slate-800 text-[10px] uppercase tracking-widest">Turno Normal</h4>
                     </div>
                     <div className="space-y-1.5">
                        <label className="text-[9px] font-black text-slate-600 uppercase tracking-widest">CH Efetiva (Horas/Dia)</label>
                        <input type="number" step="0.1" defaultValue="8.8" className="w-full bg-slate-50 border border-slate-200 rounded-sm py-2 px-3 font-black text-xs text-slate-800 outline-none focus:border-brand-navy transition-colors" />
                     </div>
                  </div>

                  <div className="p-4 bg-white border border-rose-200 rounded-sm shadow-sm space-y-3">
                     <div className="flex items-center gap-2 mb-2">
                        <TrendingDown className="w-4 h-4 text-rose-500" />
                        <h4 className="font-black text-rose-700 text-[10px] uppercase tracking-widest">Curva S (Desvio)</h4>
                     </div>
                     <div className="space-y-1.5">
                        <label className="text-[9px] font-black text-rose-600 uppercase tracking-widest">Tolerância Atraso (%)</label>
                        <input type="number" defaultValue="5" className="w-full bg-rose-50 border border-rose-200 rounded-sm py-2 px-3 font-black text-xs text-rose-800 outline-none focus:border-rose-500 transition-colors" />
                     </div>
                  </div>
               </div>

               <div className="p-4 bg-slate-50 border border-slate-200 rounded-sm shadow-sm flex items-center justify-between mt-2">
                  <div className="space-y-0.5">
                     <h4 className="text-[10px] font-black text-slate-800 uppercase tracking-widest">Regra de Fechamento</h4>
                     <p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest">Obrigar fotos em RDOs Diários</p>
                  </div>
                  <div className="w-10 h-5 bg-brand-navy border border-brand-navy rounded-sm p-0.5 cursor-pointer shadow-sm">
                     <div className="w-4 h-4 bg-white rounded-sm translate-x-5 transition-transform" />
                  </div>
               </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
