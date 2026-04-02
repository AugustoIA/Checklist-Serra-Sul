'use client';

import React, { useState } from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { useAuth } from '@/hooks/useAuth';
 
export function LayoutShell({ children }: { children: React.ReactNode }) {
  const { isLoading } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
 
  // REMOVIDO TELA DE ABERTURA / SOLICITAÇÃO (MODO ACESSO DIRETO)
  if (isLoading) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-[#06080c]">
         <div className="relative w-32 h-32 animate-pulse">
            <img src="/logo-serra-sul.png" alt="Logo" className="w-full h-full object-contain opacity-50" />
         </div>
      </div>
    );
  }

  // FLUXO NORMAL (Logado e Ativo)
  return (
    <div className="flex flex-col md:flex-row h-screen overflow-hidden animate-in fade-in duration-500">
      <Sidebar isOpen={isMobileMenuOpen} onClose={() => setIsMobileMenuOpen(false)} />
      
      <div className="flex-1 flex flex-col h-screen overflow-hidden relative">
        <Header onMenuClick={() => setIsMobileMenuOpen(true)} />
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-slate-50 p-4 md:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
