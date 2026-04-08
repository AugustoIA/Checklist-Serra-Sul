import React from 'react';
import { Plus, SearchX } from 'lucide-react';

interface EmptyStateProps {
  icon?: React.ElementType;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
  };
}

export function EmptyState({ icon: Icon = SearchX, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center p-12 text-center bg-white border border-dashed border-slate-300 rounded-2xl">
      <div className="p-4 bg-slate-50 rounded-full mb-6">
        <Icon className="w-10 h-10 text-slate-300 stroke-[1.5px]" />
      </div>
      
      <h3 className="text-xl font-bold text-slate-800 mb-2">{title}</h3>
      <p className="text-[13px] font-medium text-slate-400 max-w-[320px] leading-relaxed mb-8">
        {description}
      </p>

      {action && (
        <button 
          onClick={action.onClick}
          className="btn-enterprise bg-emerald-500 text-white hover:bg-emerald-600 shadow-lg shadow-emerald-500/20 gap-2"
        >
          <Plus className="w-4 h-4" />
          {action.label}
        </button>
      )}
    </div>
  );
}
