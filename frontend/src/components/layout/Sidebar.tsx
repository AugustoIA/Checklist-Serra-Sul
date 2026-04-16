'use client';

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
  ChevronLeft,
  ChevronRight,
  Package,
  School,
  HelpCircle,
  Download,
  BookOpen
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { generateManualPDF } from '@/lib/utils/manual-generator';
import { toast } from 'sonner';

interface SidebarProps {
  isCollapsed?: boolean;
  onToggle?: () => void;
  isOpen?: boolean; // For mobile
  onClose?: () => void; // For mobile
}

export const Sidebar = ({ isCollapsed, onToggle, isOpen }: SidebarProps) => {
  const pathname = usePathname();
  const router = useRouter();
  const { user, signOut } = useAuth();

  const handleDownloadManual = async () => {
    try {
      toast.info('Gerando manual técnico...');
      await generateManualPDF();
      toast.success('Manual pronto!');
    } catch (err) {
      console.error('Erro ao gerar manual:', err);
    }
  };

  const allNavItems = [
    { id: 'dashboard', label: 'Painel BI', icon: BarChart3, href: '/dashboard', roles: ['ADMIN', 'ENGENHEIRO'] },
    { id: 'checklists', label: 'Checklists', icon: CheckCircle2, href: '/checklists', roles: ['ADMIN', 'ENGENHEIRO', 'FISCAL'] },
    { id: 'os', label: 'Ordens de Serviço', icon: FileText, href: '/os', roles: ['ADMIN', 'ENGENHEIRO', 'FISCAL'] },
    { id: 'diario-fiscal', label: 'Diário do Fiscal', icon: BookOpen, href: '/diario-fiscal', roles: ['ADMIN', 'ENGENHEIRO', 'FISCAL'] },
    { id: 'rdo', label: 'Diário de Obra', icon: ClipboardList, href: '/rdo', roles: ['ADMIN', 'ENGENHEIRO', 'FISCAL'] },
    { id: 'suprimentos', label: 'Suprimentos', icon: ShoppingCart, href: '/suprimentos', roles: ['ADMIN', 'ENGENHEIRO', 'FISCAL'] },
    { id: 'estoque', label: 'Estoque Central', icon: Package, href: '/estoque', roles: ['ADMIN', 'ENGENHEIRO'] },
    { id: 'data-hub', label: 'Data Hub I.A.', icon: Sparkles, href: '/data-hub', roles: ['ADMIN', 'ENGENHEIRO'] },
    { id: 'ai-analytics', label: 'Analytics', icon: BarChart3, href: '/ai-analytics', roles: ['ADMIN', 'ENGENHEIRO'] },
    { id: 'escolas', label: 'Inspec. Escolar', icon: School, href: '/escolas', roles: ['ADMIN', 'ENGENHEIRO', 'FISCAL'] },
    { id: 'finalizacao', label: 'Finalização', icon: CheckCircle2, href: '/finalizacao', roles: ['ADMIN', 'ENGENHEIRO', 'FISCAL', 'PRESTADOR'] },
    { id: 'imoveis', label: 'Imóveis', icon: Building, href: '/imoveis', roles: ['ADMIN', 'ENGENHEIRO'] },
    { id: 'equipe', label: 'Gestão Equipe', icon: Users, href: '/equipe', roles: ['ADMIN', 'ENGENHEIRO'] },
    { id: 'configuracoes', label: 'Configurações', icon: Settings, href: '/configuracoes', roles: ['ADMIN', 'ENGENHEIRO'] },
  ];

  const navItems = useMemo(() => {
    if (!user) return [];
    return allNavItems.filter(item => {
      if (user.role === 'ADMIN') return true;
      if (user.allowed_tabs && user.allowed_tabs.length > 0) {
        return user.allowed_tabs.includes(item.id);
      }
      return item.roles.includes(user.role);
    });
  }, [user]);

  return (
    <aside className={`
      h-full bg-[#F2F2F7] border-r border-gray-200 flex flex-col transition-all duration-300 ease-in-out
      ${isCollapsed ? 'w-[72px]' : 'w-64'}
      ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      fixed md:relative z-[60]
    `}>
      {/* Header / Logo Section (Apple Style) */}
      <div className={`flex items-center px-6 h-16 border-b border-gray-100 ${isCollapsed ? 'justify-center' : 'justify-between'}`}>
        {!isCollapsed && (
          <div className="flex flex-col">
            <h1 className="text-[15px] font-bold text-black tracking-tight leading-none">
              Serra <span className="text-[#ECB11F]">Sul</span>
            </h1>
            <span className="text-[9px] font-medium text-[#8E8E93] uppercase tracking-widest mt-1.5">
              Engenharia Hub
            </span>
          </div>
        )}
        
        {/* Toggle Button for Desktop (Invisible until Hover) */}
        <button 
          onClick={onToggle}
          className="hidden md:flex p-1.5 rounded-xl hover:bg-white text-[#8E8E93] hover:text-[#007AFF] transition-all border border-transparent hover:border-gray-100 shadow-sm"
        >
          {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Navigation Section (Native iOS List Style) */}
      <nav className="flex-1 px-3 space-y-1 mt-6 overflow-y-auto no-scrollbar">
        {navItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.id}
              href={item.href}
              className={`
                flex items-center gap-3.5 px-4 py-3 rounded-2xl transition-all group relative
                ${isActive ? 'bg-white text-[#007AFF] shadow-[0_2px_10px_rgba(0,0,0,0.05)] border border-gray-100' : 'text-[#8E8E93] hover:bg-white/50 hover:text-black'}
                ${isCollapsed ? 'justify-center' : ''}
              `}
            >
              <item.icon className={`w-[18px] h-[18px] shrink-0 ${isActive ? 'stroke-[2.5px]' : 'stroke-2 opacity-70 group-hover:opacity-100'}`} />
              
              {!isCollapsed && (
                <span className={`text-[13px] font-semibold tracking-tight ${isActive ? 'text-[#007AFF]' : ''}`}>
                  {item.label}
                </span>
              )}

              {isActive && !isCollapsed && (
                <div className="absolute right-3 w-1.5 h-1.5 bg-[#007AFF] rounded-full shadow-[0_0_8px_rgba(0,122,255,0.4)]" />
              )}
              
              {/* Tooltip for Collapsed State */}
              {isCollapsed && (
                <div className="absolute left-full ml-4 px-3 py-2 bg-black text-white text-[11px] font-bold tracking-tight rounded-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all whitespace-nowrap z-50 shadow-2xl">
                  {item.label}
                </div>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer Actions (Apple Pro Style) */}
      <div className={`p-4 border-t border-gray-100 bg-white/30 space-y-2 ${isCollapsed ? 'items-center' : ''}`}>
        <button 
          onClick={handleDownloadManual}
          className={`
            flex items-center gap-3.5 w-full px-4 py-2.5 rounded-xl transition-all
            ${isCollapsed ? 'justify-center' : 'justify-between'}
            text-[#8E8E93] hover:bg-white hover:text-black hover:shadow-sm border border-transparent hover:border-gray-100
          `}
          title="Manual de Instruções"
        >
          <div className="flex items-center gap-3.5">
             <HelpCircle className="w-[18px] h-[18px] shrink-0" />
             {!isCollapsed && <span className="text-[13px] font-semibold tracking-tight">Suporte</span>}
          </div>
          {!isCollapsed && <Download className="w-3.5 h-3.5 opacity-40 shrink-0" />}
        </button>

        <button 
          onClick={async () => {
            await signOut();
            toast.success('Sessão encerrada.');
            router.push('/login');
          }}
          className={`
            flex items-center gap-3.5 w-full px-4 py-2.5 rounded-xl transition-all
            ${isCollapsed ? 'justify-center' : ''}
            text-[#8E8E93] hover:text-[#FF3B30] hover:bg-[#FF3B30]/5
          `}
          title="Sair do Sistema"
        >
          <LogOut className="w-[18px] h-[18px] shrink-0" />
          {!isCollapsed && <span className="text-[13px] font-semibold tracking-tight">Sair</span>}
        </button>
      </div>
    </aside>
  );
};
