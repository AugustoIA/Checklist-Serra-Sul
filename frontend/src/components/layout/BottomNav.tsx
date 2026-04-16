'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  BarChart3, 
  CheckCircle2, 
  FileText, 
  ClipboardList, 
  ShoppingCart,
  Package,
  Sparkles,
  School,
  Building,
  Users,
  Settings,
  Plus,
  BrainCircuit,
  BookOpen
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

export function BottomNav() {
  const pathname = usePathname();
  const { user } = useAuth();

  const allNavItems = [
    { id: 'dashboard',    label: 'Painel',   icon: BarChart3,    href: '/dashboard',    roles: ['ADMIN', 'ENGENHEIRO'] },
    { id: 'checklists',   label: 'Checks',   icon: CheckCircle2, href: '/checklists',   roles: ['ADMIN', 'ENGENHEIRO', 'FISCAL'] },
    { id: 'os',           label: 'O.S.',     icon: FileText,     href: '/os',           roles: ['ADMIN', 'ENGENHEIRO', 'FISCAL'] },
    { id: 'diario-fiscal',label: 'Diário',   icon: BookOpen,     href: '/diario-fiscal',roles: ['ADMIN', 'ENGENHEIRO', 'FISCAL'] },
    { id: 'rdo',          label: 'RDO',      icon: ClipboardList,href: '/rdo',          roles: ['ADMIN', 'ENGENHEIRO', 'FISCAL'] },
    { id: 'suprimentos',  label: 'Supri',    icon: ShoppingCart, href: '/suprimentos',  roles: ['ADMIN', 'ENGENHEIRO', 'FISCAL'] },
    { id: 'estoque',      label: 'Estoque',  icon: Package,      href: '/estoque',      roles: ['ADMIN', 'ENGENHEIRO'] },
    { id: 'data-hub',     label: 'Central',  icon: Sparkles,     href: '/data-hub',     roles: ['ADMIN', 'ENGENHEIRO'] },
    { id: 'ai-analytics', label: 'BI',       icon: BrainCircuit, href: '/ai-analytics', roles: ['ADMIN', 'ENGENHEIRO'] },
    { id: 'escolas',      label: 'Escolas',  icon: School,       href: '/escolas',      roles: ['ADMIN', 'ENGENHEIRO', 'FISCAL'] },
    { id: 'imoveis',      label: 'Imóveis',  icon: Building,     href: '/imoveis',      roles: ['ADMIN', 'ENGENHEIRO'] },
    { id: 'equipe',       label: 'Equipe',   icon: Users,        href: '/equipe',       roles: ['ADMIN', 'ENGENHEIRO'] },
    { id: 'configuracoes',label: 'Config',   icon: Settings,     href: '/configuracoes',roles: ['ADMIN', 'ENGENHEIRO'] },
  ];

  const navItems = React.useMemo(() => {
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
    <div className="md:hidden">
      {/* Espaçador para o conteúdo não ficar atrás da nav */}
      <div className="h-[84px] w-full" />

      {/* FAB — posicionado fixo ANTES da nav, sem bloquear toque */}
      <div className="fixed bottom-[72px] left-1/2 -translate-x-1/2 z-[101]">
        <Link
          href="/checklists/novo"
          className="flex items-center justify-center w-[52px] h-[52px] bg-[#007E7A] rounded-full shadow-lg shadow-[#007E7A]/30 border-2 border-white active:scale-90 transition-all duration-200"
        >
          <Plus className="w-7 h-7 text-white stroke-[2.5px]" />
        </Link>
      </div>

      {/* DOCK PRINCIPAL — scroll lateral livre */}
      <div className="fixed bottom-0 left-0 right-0 z-[100] bg-white/90 backdrop-blur-xl border-t border-gray-200 shadow-[0_-1px_0_rgba(0,0,0,0.06)]">
        {/* Home indicator safe area */}
        <nav className="h-[58px] flex items-stretch overflow-x-auto no-scrollbar snap-x snap-mandatory touch-pan-x">
          {navItems.map((item) => {
            const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
            const Icon = item.icon;

            return (
              <Link
                key={item.id}
                href={item.href}
                className={`
                  flex flex-col items-center justify-center min-w-[58px] flex-shrink-0 h-full snap-start relative transition-all
                  ${isActive ? 'text-[#007E7A]' : 'text-[#8E8E93]'}
                `}
              >
                {/* Indicador topo quando ativo */}
                {isActive && (
                  <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[2.5px] bg-[#007E7A] rounded-b-full" />
                )}
                <Icon
                  className={`w-[21px] h-[21px] mb-[3px] transition-all ${isActive ? 'stroke-[2.5px]' : 'stroke-[1.8px] opacity-65'}`}
                />
                <span className={`text-[9px] font-bold tracking-tight leading-none ${isActive ? 'text-[#007E7A]' : 'text-[#8E8E93] opacity-70'}`}>
                  {item.label}
                </span>
              </Link>
            );
          })}

          {/* Espaço reservado para o FAB central não sobrepor itens */}
          <div className="min-w-[58px] flex-shrink-0" aria-hidden />
        </nav>

        {/* Home indicator nativo iOS */}
        <div className="h-[18px] flex items-center justify-center pb-1">
          <div className="w-28 h-[4px] bg-black/10 rounded-full" />
        </div>
      </div>
    </div>
  );
}
