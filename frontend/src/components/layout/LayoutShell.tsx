'use client';

import React, { useState } from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { BottomNav } from './BottomNav';
import { useAuth } from '@/hooks/useAuth';

export function LayoutShell({ children }: { children: React.ReactNode }) {
  const { isLoading } = useAuth();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-[#F2F2F7]">
        <div className="flex flex-col items-center gap-5">
          <div className="w-14 h-14 rounded-2xl bg-white shadow-sm border border-gray-200 flex items-center justify-center">
            <div className="w-7 h-7 border-[3px] border-gray-200 border-t-[#10B981] rounded-full animate-spin" />
          </div>
          <span className="text-[11px] font-semibold text-[#8E8E93] tracking-wide">Serra Sul Engineering</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[var(--background)] selection:bg-emerald-500/10 selection:text-emerald-600">
      {/* Desktop Sidebar */}
      <div className="hidden md:block">
        <Sidebar 
          isCollapsed={isSidebarCollapsed} 
          onToggle={() => setIsSidebarCollapsed(!isSidebarCollapsed)} 
        />
      </div>

      {/* Mobile Drawer Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-sm md:hidden transition-opacity"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* App Content */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden relative">
        <Header onMenuClick={() => setIsMobileMenuOpen(true)} />
        
        <main className="flex-1 overflow-x-hidden overflow-y-auto custom-scrollbar pb-28 md:pb-0">
          <div className="container mx-auto max-w-7xl px-4 py-8 md:px-8 md:py-10">
            {children}
          </div>
        </main>

        <BottomNav />
      </div>
    </div>
  );
}
