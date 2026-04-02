'use client';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import React, { useMemo } from 'react';
import { 
  Settings, 
  Users, 
  Building, 
  LogOut, 
  FileText, 
  CheckCircle2, 
  BarChart3, 
  Sparkles, 
  ShoppingCart, 
  ClipboardList, 
  Package,
  HelpCircle,
  Download,
  School
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { generateManualPDF } from '@/lib/utils/manual-generator';
import { toast } from 'sonner';

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export const Sidebar = ({ isOpen, onClose }: SidebarProps) => {
  const pathname = usePathname();
  const router = useRouter();
  const { user, signOut } = useAuth();

  const handleDownloadManual = async () => {
    try {
      await generateManualPDF();
    } catch (err) {
      console.error('Erro ao gerar manual:', err);
    }
  };

  const allNavItems = [
    { id: 'dashboard', label: 'Visualização BI', icon: BarChart3, href: '/dashboard', roles: ['ADMIN', 'ENGENHEIRO'] },
    { id: 'checklists', label: 'Checklists', icon: CheckCircle2, href: '/checklists', roles: ['ADMIN', 'ENGENHEIRO', 'FISCAL'] },
    { id: 'os', label: 'Ordens de Serviço', icon: FileText, href: '/os', roles: ['ADMIN', 'ENGENHEIRO', 'FISCAL'] },
    { id: 'rdo', label: 'Diário de Obra (RDO)', icon: ClipboardList, href: '/rdo', roles: ['ADMIN', 'ENGENHEIRO', 'FISCAL'] },
    { id: 'suprimentos', label: 'Suprimentos & Compras', icon: ShoppingCart, href: '/suprimentos', roles: ['ADMIN', 'ENGENHEIRO', 'FISCAL'] },
    { id: 'estoque', label: 'Estoque Central', icon: Package, href: '/estoque', roles: ['ADMIN', 'ENGENHEIRO'] },
    { id: 'data-hub', label: 'Gestão de Dados I.A.', icon: Sparkles, href: '/data-hub', roles: ['ADMIN', 'ENGENHEIRO'] },
    { id: 'ai-analytics', label: 'BI Inteligente', icon: BarChart3, href: '/ai-analytics', roles: ['ADMIN', 'ENGENHEIRO'] },
    { id: 'escolas', label: 'Inspeção Escolar', icon: School, href: '/escolas', roles: ['ADMIN', 'ENGENHEIRO', 'FISCAL'] },
    { id: 'finalizacao', label: 'Finalização', icon: CheckCircle2, href: '/finalizacao', roles: ['ADMIN', 'ENGENHEIRO', 'FISCAL', 'PRESTADOR'] },
    { id: 'imoveis', label: 'Imóveis', icon: Building, href: '/imoveis', roles: ['ADMIN', 'ENGENHEIRO'] },
    { id: 'equipe', label: 'Equipe', icon: Users, href: '/equipe', roles: ['ADMIN', 'ENGENHEIRO'] },
    { id: 'configuracoes', label: 'Configurações', icon: Settings, href: '/configuracoes', roles: ['ADMIN', 'ENGENHEIRO'] },
  ];

  const navItems = useMemo(() => {
    if (!user) return [];
    
    return allNavItems.filter(item => {
      // Administradores sempre visualizam todas as abas por segurança
      if (user.role === 'ADMIN') return true;
      
      // Se o usuário tiver abas específicas liberadas, usa esse controle granular
      if (user.allowed_tabs && user.allowed_tabs.length > 0) {
        return user.allowed_tabs.includes(item.id);
      }
      
      // Fallback: Se não houver configuração granular, mantém o acesso baseado em cargo
      return item.roles.includes(user.role);
    });
  }, [user]);

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] md:hidden transition-all duration-200"
          onClick={onClose}
        />
      )}

      <aside className={`
        fixed inset-y-0 left-0 w-64 bg-brand-dark text-white flex-col transition-all duration-300 z-[101]
        md:relative md:translate-x-0 md:flex border-r border-slate-800
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="p-8 flex flex-col items-center relative overflow-hidden group">
          <div className="w-24 h-24 mb-6 relative z-10">
            {/* Base Glow */}
            <div className="absolute inset-0 bg-brand-gold/20 blur-[30px] rounded-full group-hover:bg-brand-gold/40 transition-all duration-1000 animate-pulse" />
            
            {/* The Logo Container */}
            <div className="relative w-full h-full bg-slate-900 rounded-[2.5rem] p-5 shadow-[0_20px_50px_rgba(0,0,0,0.5)] border border-white/5 flex items-center justify-center overflow-hidden transition-all duration-700 group-hover:shadow-brand-gold/10 group-hover:scale-105 group-hover:-rotate-1">
               <div className="absolute inset-0 bg-gradient-to-tr from-black via-slate-900 to-slate-800" />
               
               {/* Custom Architectural Logo Icon */}
               <svg viewBox="0 0 100 100" className="w-full h-full relative z-10 text-brand-gold drop-shadow-[0_0_10px_rgba(212,175,55,0.4)]">
                  <path d="M20 80 V30 L50 15 L80 30 V80" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M35 80 V45 L50 38 L65 45 V80" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M20 55 H80 M20 68 H80" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2 4" opacity="0.5" />
                  <circle cx="50" cy="15" r="3" className="fill-brand-gold animate-pulse" />
               </svg>
               
               {/* Glass Overlay */}
               <div className="absolute inset-0 bg-white/5 backdrop-blur-[1px] opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
            </div>
          </div>
          
          <div className="text-center relative z-10">
            <h2 className="text-[26px] font-black text-white tracking-[-0.03em] leading-none mb-2">
              CHECKLIST<span className="text-brand-gold">.</span>
            </h2>
            <div className="flex items-center justify-center gap-2">
               <div className="h-[1px] w-6 bg-gradient-to-r from-transparent to-brand-gold/40" />
               <p className="text-[10px] text-slate-400 uppercase tracking-[0.5em] font-bold">Serra Sul</p>
               <div className="h-[1px] w-6 bg-gradient-to-l from-transparent to-brand-gold/40" />
            </div>
          </div>
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-brand-gold/5 blur-[60px] rounded-full pointer-events-none" />
        </div>

        <nav className="flex-1 px-4 space-y-1.5 mt-4 overflow-y-auto overflow-x-hidden scrollbar-thin scrollbar-thumb-slate-800">
          {navItems.map((item: any) => {
            const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
            return (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => onClose && onClose()}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-100 transform active:scale-[0.98] active:translate-y-0.5 ${
                  isActive 
                    ? 'bg-brand-green text-white shadow-lg shadow-brand-green/20 scale-[1.02]' 
                    : 'text-slate-400 hover:bg-slate-800/80 hover:text-white hover:translate-x-1'
                }`}
              >
                <item.icon className={`w-5 h-5 transition-transform duration-300 ${isActive ? 'rotate-3 scale-110' : 'group-hover:scale-110'}`} />
                <span className={`text-sm tracking-tight transition-all ${isActive ? 'font-black' : 'font-bold'}`}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-2">
          <button 
            onClick={handleDownloadManual}
            className="flex w-full items-center justify-between gap-3 px-4 py-3 bg-brand-gold/5 border border-brand-gold/20 text-brand-gold rounded-xl hover:bg-brand-gold/10 transition-all text-xs font-black uppercase tracking-widest group"
          >
            <div className="flex items-center gap-2">
               <HelpCircle className="w-4 h-4" />
               Manual do Sistema
            </div>
            <Download className="w-4 h-4 animate-bounce group-hover:scale-110" />
          </button>

          <button 
            onClick={async () => {
              await signOut();
              toast.success('Sessão encerrada com sucesso.');
              router.push('/login');
            }}
            className="flex w-full items-center gap-3 px-4 py-3 text-slate-500 hover:text-rose-400 hover:bg-rose-500/5 rounded-xl transition-all text-xs font-bold"
          >
            <LogOut className="w-4 h-4" />
            Sair do Sistema
          </button>
        </div>
      </aside>
    </>
  );
};
