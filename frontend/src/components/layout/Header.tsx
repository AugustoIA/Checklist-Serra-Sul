import React, { useState } from 'react';
import { Menu, X, ArrowRight, Beaker, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useSandbox } from '@/context/SandboxContext';
import { NotificationBell } from './NotificationBell';

interface HeaderProps {
  onMenuClick?: () => void;
}

export const Header = ({ onMenuClick }: HeaderProps) => {
  const { user } = useAuth();
  const { isSandbox, toggleSandbox } = useSandbox();
  const [selectedNotification, setSelectedNotification] = useState<any>(null);

  const roleLabels: Record<string, string> = {
    'ADMIN': 'Administrador Sênior',
    'ENGENHEIRO': 'Engenheiro de Planejamento',
    'FISCAL': 'Fiscal de Campo',
    'PRESTADOR': 'Parceiro Técnico'
  };

  return (
    <header className={`h-16 w-full flex items-center justify-between px-4 lg:px-6 z-10 sticky top-0 shadow-sm transition-all duration-500 ${
      isSandbox ? 'bg-rose-50 border-b-2 border-rose-500 shadow-rose-200/50' : 'bg-white border-b border-slate-200'
    }`}>
      <div className="flex items-center gap-3">
        <button 
          onClick={onMenuClick}
          className="p-2 -ml-2 rounded-md hover:bg-slate-100 md:hidden text-slate-600 transition-colors"
        >
          <Menu className="w-6 h-6" />
        </button>
        
        {isSandbox ? (
          <div className="flex items-center gap-2 px-3 py-1.5 bg-rose-500 text-white rounded-xl shadow-lg shadow-rose-500/30 animate-pulse border border-rose-400">
             <Beaker className="w-4 h-4" />
             <span className="text-[10px] font-black uppercase tracking-widest italic">Ambiente de Testes Ativo</span>
          </div>
        ) : (
          <span className="text-lg font-black text-brand-gold md:hidden tracking-tighter uppercase italic">Checklist <span className="text-slate-800 not-italic">S.S.</span></span>
        )}
      </div>

      <div className="flex items-center gap-4">
        {/* Sandbox Toggle Button */}
        <button 
          onClick={toggleSandbox}
          className={`relative group flex items-center gap-2 px-4 py-2 rounded-2xl transition-all border-2 ${
            isSandbox 
              ? 'bg-white border-rose-500 text-rose-500 shadow-xl' 
              : 'bg-slate-50 border-slate-100 text-slate-400 hover:border-slate-300'
          }`}
          title={isSandbox ? "Sair do Modo de Teste" : "Ativar Modo de Teste"}
        >
          {isSandbox ? <Beaker className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
          <span className="hidden md:inline text-[9px] font-black uppercase tracking-widest">
            {isSandbox ? "Sair do Teste" : "Ambiente de Testes"}
          </span>
          <div className={`w-2 h-2 rounded-full absolute -top-1 -right-1 animate-ping ${isSandbox ? 'bg-rose-500' : 'bg-slate-300'}`} />
        </button>

        <div className="h-8 w-[1px] bg-slate-200 hidden md:block" />

        <NotificationBell />
        
        <div className="flex items-center gap-3 pl-4 border-l border-slate-200 cursor-pointer group">
          <div className="w-9 h-9 rounded-xl bg-brand-dark flex items-center justify-center text-brand-gold font-black text-xs shadow-sm group-hover:scale-110 transition-transform duration-300">
            {user?.name?.substring(0, 2).toUpperCase() || 'SS'}
          </div>
          <div className="hidden md:flex flex-col">
            <span className="text-sm font-black text-slate-700 leading-none">{user?.name || 'Visitante'}</span>
            <span className="text-[10px] text-slate-400 mt-1 font-black uppercase tracking-widest">
              {user ? (roleLabels[user.role] || user.role) : 'Login Necessário'}
            </span>
          </div>
        </div>
      </div>

      {/* Notification Detail Modal */}
      {selectedNotification && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md animate-in fade-in duration-300">
           <div className="bg-white w-full max-w-lg rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 slide-in-from-bottom-10 duration-500 border border-white/20">
              <div className="p-10 space-y-8 relative">
                 <button 
                  onClick={() => setSelectedNotification(null)}
                  className="absolute top-8 right-8 p-2 rounded-full hover:bg-slate-50 text-slate-400 transition-all active:scale-90"
                 >
                    <X className="w-6 h-6" />
                 </button>

                 <div className="flex items-center gap-6">
                    <div className={`p-5 rounded-[2rem] shadow-xl ${selectedNotification.bgColor} ${selectedNotification.color}`}>
                       <selectedNotification.icon className="w-8 h-8" />
                    </div>
                    <div className="space-y-1">
                       <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">{selectedNotification.time}</p>
                       <h3 className="text-[28px] font-black text-slate-900 italic tracking-tight leading-none uppercase">{selectedNotification.title}</h3>
                    </div>
                 </div>

                 <div className="space-y-4">
                    <p className="text-xl font-black text-slate-800 leading-tight italic">{selectedNotification.desc}</p>
                    <p className="text-slate-500 font-medium leading-relaxed bg-slate-50 p-6 rounded-3xl border border-slate-100 italic">
                      {selectedNotification.details}
                    </p>
                 </div>

                 <div className="flex gap-4 pt-4">
                    <button 
                      onClick={() => setSelectedNotification(null)}
                      className="flex-1 py-5 bg-brand-dark text-white rounded-[2rem] font-black text-xs uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-black transition-all active:scale-[0.98] shadow-xl shadow-brand-dark/20"
                    >
                       Acessar Documento <ArrowRight className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => setSelectedNotification(null)}
                      className="px-10 py-5 bg-white border-2 border-slate-100 text-slate-400 rounded-[2rem] font-black text-xs uppercase transition-all hover:bg-slate-50 active:scale-[0.98]"
                    >
                       Fechar
                    </button>
                 </div>
              </div>
           </div>
        </div>
      )}
    </header>
  );
};
