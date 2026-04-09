'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { 
  Menu, 
  ChevronRight, 
  Beaker, 
  ShieldCheck,
  Home
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useSandbox } from '@/context/SandboxContext';
import { NotificationBell } from './NotificationBell';

interface HeaderProps {
  onMenuClick?: () => void;
}

export const Header = ({ onMenuClick }: HeaderProps) => {
  const { user } = useAuth();
  const { isSandbox, toggleSandbox } = useSandbox();
  const pathname = usePathname();

  // Gerador de Breadcrumbs baseado no Pathname
  const generateBreadcrumbs = () => {
    const paths = pathname.split('/').filter(p => p);
    return paths.map((path, index) => {
      const href = `/${paths.slice(0, index + 1).join('/')}`;
      const label = path === 'os' ? 'Ordens de Serviço' : 
                    path === 'rdo' ? 'Diário de Obra' : 
                    path.charAt(0).toUpperCase() + path.slice(1);
      
      return { label, href, isLast: index === paths.length - 1 };
    });
  };

  const breadcrumbs = generateBreadcrumbs();

  const roleLabels: Record<string, string> = {
    'ADMIN': 'Administrador Sênior',
    'ENGENHEIRO': 'Engenheiro Pleno',
    'FISCAL': 'Fiscal de Campo',
    'PRESTADOR': 'Parceiro Técnico'
  };

  return (
    <header className={`h-16 w-full flex items-center justify-between px-6 md:px-8 z-50 sticky top-0 border-b transition-all duration-300 ${
      isSandbox ? 'bg-rose-50/90 backdrop-blur-xl border-rose-200' : 'bg-white/90 backdrop-blur-xl border-gray-100'
    }`}>
      <div className="flex items-center gap-6">
        {/* Mobile Menu Trigger */}
        <button 
          onClick={onMenuClick}
          className="p-2 -ml-2 rounded-xl hover:bg-gray-100 md:hidden text-gray-500 transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Apple Style Breadcrumbs */}
        <nav className="hidden md:flex items-center text-[14px] font-semibold text-[#8E8E93]">
          <Link href="/dashboard" className="hover:text-[#007AFF] transition-colors flex items-center gap-2">
            <Home className="w-4 h-4" />
          </Link>
          
          {breadcrumbs.length > 0 && breadcrumbs.map((crumb) => (
            <React.Fragment key={crumb.href}>
              <ChevronRight className="w-4 h-4 mx-2 opacity-30 shrink-0" />
              <Link 
                href={crumb.href} 
                className={`hover:text-[#007AFF] transition-colors whitespace-nowrap ${crumb.isLast ? 'text-black font-bold' : ''}`}
              >
                {crumb.label}
              </Link>
            </React.Fragment>
          ))}
        </nav>

        {/* Mobile Brand Placeholder (System Style) */}
        <div className="md:hidden flex flex-col">
           <span className="text-sm font-bold text-black leading-none tracking-tight">
             SERRA <span className="text-[#ECB11F]">SUL</span>
           </span>
           <span className="text-[10px] font-bold text-[#007E7A] uppercase tracking-widest mt-1">Engenharia</span>
        </div>
      </div>

      <div className="flex items-center gap-4 md:gap-6">
        {/* Native iOS Pill Buttons */}
        <button 
          onClick={toggleSandbox}
          className={`flex items-center gap-2 px-4 py-2 rounded-full border text-[11px] font-bold uppercase tracking-widest transition-all shadow-sm ${
            isSandbox 
              ? 'bg-[#FF3B30] border-[#FF3B30] text-white' 
              : 'bg-white border-gray-200 text-[#8E8E93] hover:border-gray-300 hover:text-black'
          }`}
        >
          {isSandbox ? <Beaker className="w-3.5 h-3.5" /> : <ShieldCheck className="w-3.5 h-3.5" />}
          <span className="hidden sm:inline">
            {isSandbox ? "Modo Simulação" : "Operação"}
          </span>
        </button>

        <div className="h-4 w-[1px] bg-gray-200 hidden sm:block" />

        <div className="flex items-center gap-4">
          {/* Portal Target for Page Actions */}
          <div id="header-actions" className="flex items-center gap-2" />
          
          <NotificationBell />
          
          <div className="flex items-center gap-3 pl-4 border-l border-gray-100 cursor-pointer group">
            <div className="hidden lg:flex flex-col text-right">
              <span className="text-[13px] font-bold text-black leading-none">{user?.name || 'Visitante'}</span>
              <span className="text-[10px] text-[#8E8E93] mt-1.5 font-semibold uppercase tracking-wider">
                {user ? (roleLabels[user.role] || user.role) : 'Login'}
              </span>
            </div>
            <div className="w-10 h-10 rounded-2xl bg-[#F2F2F7] flex items-center justify-center text-[#007AFF] font-bold text-sm border border-gray-100 transition-all group-hover:scale-105 group-hover:shadow-md">
              {user?.name?.substring(0, 2).toUpperCase() || 'SS'}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
