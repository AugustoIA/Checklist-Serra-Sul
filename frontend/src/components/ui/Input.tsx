import React, { forwardRef } from 'react';
import { LucideIcon } from 'lucide-react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  icon?: LucideIcon;
  rightElement?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, helperText, icon: Icon, rightElement, className = '', ...props }, ref) => {
    return (
      <div className="w-full space-y-1.5 group">
        {label && (
          <label className="label-enterprise px-1">
            {label}
            {props.required && <span className="text-rose-500 ml-1">*</span>}
          </label>
        )}
        
        <div className="relative flex items-center">
          {Icon && (
            <div className="absolute left-3.5 text-slate-400 pointer-events-none transition-colors group-focus-within:text-emerald-500">
              <Icon className="w-4 h-4" />
            </div>
          )}
          
          <input
            ref={ref}
            className={`
              input-enterprise h-11
              ${Icon ? 'pl-11' : 'pl-3.5'}
              ${rightElement ? 'pr-11' : 'pr-3.5'}
              ${error 
                ? 'border-rose-400 bg-rose-50/20 focus:ring-rose-500/10 focus:border-rose-500' 
                : 'focus:border-emerald-500'}
              ${className}
            `}
            {...props}
          />

          {rightElement && (
            <div className="absolute right-3.5 flex items-center">
              {rightElement}
            </div>
          )}
        </div>

        {(error || helperText) && (
          <div className="flex flex-col gap-1 px-1">
            {error && (
              <span className="text-[11px] font-bold text-rose-500 uppercase tracking-widest animate-in slide-in-from-top-1">
                {error}
              </span>
            )}
            {helperText && !error && (
              <span className="text-[11px] font-medium text-slate-400">
                {helperText}
              </span>
            )}
          </div>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
