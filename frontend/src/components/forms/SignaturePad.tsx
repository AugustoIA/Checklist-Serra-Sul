'use client';

import React, { useRef, useEffect } from 'react';
import SignaturePadNative from 'signature_pad';
import { Eraser, CheckCircle2 } from 'lucide-react';

interface SignaturePadProps {
  onSave: (dataUrl: string | null) => void;
  onClear?: () => void;
  defaultValue?: string | null;
  label?: string;
  variant?: 'light' | 'dark';
}

export const SignaturePad = ({ onSave, onClear, defaultValue, label, variant = 'light' }: SignaturePadProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const signaturePadRef = useRef<SignaturePadNative | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const ratio = Math.max(window.devicePixelRatio || 1, 1);
    canvas.width = canvas.offsetWidth * ratio;
    canvas.height = canvas.offsetHeight * ratio;
    canvas.getContext('2d')?.scale(ratio, ratio);

    // Manually prevent default on touch events to avoid the passive listener warning
    // This is required because signature_pad uses touchstart/touchmove internally
    const preventTouchDefault = (e: TouchEvent) => e.preventDefault();
    canvas.addEventListener('touchstart', preventTouchDefault, { passive: false });
    canvas.addEventListener('touchmove', preventTouchDefault, { passive: false });

    const isDark = variant === 'dark';
    signaturePadRef.current = new SignaturePadNative(canvas, {
      backgroundColor: isDark ? 'rgba(0,0,0,0)' : 'rgb(255, 255, 255)',
      penColor: isDark ? 'rgb(255, 215, 0)' : 'rgb(15, 23, 42)',
      velocityFilterWeight: 0.7,
      minWidth: 1.5,
      maxWidth: 3,
    });

    if (defaultValue) {
      signaturePadRef.current.fromDataURL(defaultValue);
    }

    signaturePadRef.current.addEventListener('endStroke', () => {
      const dataUrl = signaturePadRef.current?.toDataURL();
      onSave(dataUrl || null);
    });

    return () => {
      canvas.removeEventListener('touchstart', preventTouchDefault);
      canvas.removeEventListener('touchmove', preventTouchDefault);
      signaturePadRef.current?.off();
    };
  }, [variant, defaultValue, onSave]);

  const clear = () => {
    signaturePadRef.current?.clear();
    onSave(null);
    onClear?.();
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className={`text-[10px] font-bold uppercase tracking-widest flex items-center gap-2 ${variant === 'dark' ? 'text-slate-400' : 'text-slate-400'}`}>
          {label}
        </label>
        <button
          type="button"
          onClick={clear}
          className="flex items-center gap-1.5 text-[10px] font-bold text-rose-500 hover:text-rose-600 transition-colors uppercase tracking-wider"
        >
          <Eraser className="w-3 h-3" />
          Limpar
        </button>
      </div>
      <div className={`relative border-2 rounded-2xl overflow-hidden shadow-inner group transition-all ${
        variant === 'dark' 
          ? 'bg-white/5 border-white/10 focus-within:border-brand-gold' 
          : 'bg-white border-slate-200 focus-within:border-brand-green'
      }`}>
        <canvas
          ref={canvasRef}
          className="w-full h-40 touch-none cursor-crosshair"
        />
        <div className="absolute bottom-3 right-3 pointer-events-none opacity-20 group-hover:opacity-40 transition-opacity">
          <CheckCircle2 className="w-8 h-8 text-brand-green" />
        </div>
      </div>
      <p className="text-[9px] text-slate-400 font-medium italic text-center">
        Assine no campo acima (Toque ou Mouse)
      </p>
    </div>
  );
};
