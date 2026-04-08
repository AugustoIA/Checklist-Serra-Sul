import React from 'react';

interface Tab {
  id: string;
  label: string;
  icon?: React.ElementType;
}

interface TabsProps {
  tabs: Tab[];
  activeTab: string;
  onChange: (id: string) => void;
  className?: string;
}

export function Tabs({ tabs, activeTab, onChange, className = '' }: TabsProps) {
  return (
    <div className={`flex items-center gap-0.5 p-0.5 bg-slate-100 rounded-md border border-slate-200 overflow-x-auto custom-scrollbar no-scrollbar ${className}`}>
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        const Icon = tab.icon;
        
        return (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            className={`
              flex items-center gap-2 px-3 py-1.5 rounded-[calc(var(--radius-md)-2px)] text-[11px] font-black uppercase tracking-widest transition-all whitespace-nowrap
              ${isActive 
                ? 'bg-brand-navy text-white shadow-md shadow-slate-900/10' 
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/60'}
            `}
          >
            {Icon && <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-emerald-500' : 'text-slate-400'}`} />}
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

export function TabPanel({ id, activeTab, children, className = '' }: { id: string; activeTab: string; children: React.ReactNode; className?: string }) {
  if (id !== activeTab) return null;
  
  return (
    <div className={`animate-in fade-in slide-in-from-top-1 duration-300 ${className}`}>
      {children}
    </div>
  );
}
