'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Eraser, CheckCircle2 } from 'lucide-react';

interface SignaturePadProps {
  onSave: (base64: string) => void;
  onClear?: () => void;
}

export const SignaturePad = ({ onSave, onClear }: SignaturePadProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawingRef = useRef(false);
  const [isEmpty, setIsEmpty] = useState(true);

  const getCoordinates = (e: MouseEvent | TouchEvent): { x: number; y: number } => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    return { x: clientX - rect.left, y: clientY - rect.top };
  };

  const saveCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (canvas) onSave(canvas.toDataURL('image/png'));
  }, [onSave]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resizeCanvas = () => {
      const parent = canvas.parentElement;
      if (parent) {
        canvas.width = parent.clientWidth;
        canvas.height = 200;
        ctx.strokeStyle = '#020617';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
      }
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const handleStart = (e: MouseEvent | TouchEvent) => {
      // Must call preventDefault here to block scroll. Requires { passive: false }.
      e.preventDefault();
      const { x, y } = getCoordinates(e);
      ctx.beginPath();
      ctx.moveTo(x, y);
      isDrawingRef.current = true;
      setIsEmpty(false);
    };

    const handleMove = (e: MouseEvent | TouchEvent) => {
      e.preventDefault();
      if (!isDrawingRef.current) return;
      const { x, y } = getCoordinates(e);
      ctx.lineTo(x, y);
      ctx.stroke();
    };

    const handleEnd = () => {
      if (!isDrawingRef.current) return;
      isDrawingRef.current = false;
      saveCanvas();
    };

    // Mouse events
    canvas.addEventListener('mousedown', handleStart);
    canvas.addEventListener('mousemove', handleMove);
    canvas.addEventListener('mouseup', handleEnd);
    canvas.addEventListener('mouseleave', handleEnd);

    // Touch events MUST use { passive: false } to allow e.preventDefault()
    canvas.addEventListener('touchstart', handleStart, { passive: false });
    canvas.addEventListener('touchmove', handleMove, { passive: false });
    canvas.addEventListener('touchend', handleEnd);

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      canvas.removeEventListener('mousedown', handleStart);
      canvas.removeEventListener('mousemove', handleMove);
      canvas.removeEventListener('mouseup', handleEnd);
      canvas.removeEventListener('mouseleave', handleEnd);
      canvas.removeEventListener('touchstart', handleStart);
      canvas.removeEventListener('touchmove', handleMove);
      canvas.removeEventListener('touchend', handleEnd);
    };
  }, [saveCanvas]);

  const clear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (ctx && canvas) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      setIsEmpty(true);
      onClear?.();
      onSave('');
    }
  };

  return (
    <div className="space-y-4">
      <div className="relative bg-white border border-slate-200 rounded-sm overflow-hidden group touch-none shadow-inner">
        <canvas
          ref={canvasRef}
          className="cursor-crosshair w-full h-[180px]"
        />
        
        {isEmpty && (
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-slate-300">
            <span className="text-[10px] font-black uppercase tracking-[0.2em] mb-2 opacity-50">Assinatura Digital</span>
            <div className="w-16 h-0.5 bg-slate-100/50 rounded-full" />
          </div>
        )}

        <button
          type="button"
          onClick={clear}
          className="absolute bottom-2 right-2 p-2 bg-white/90 border border-slate-200 text-slate-400 rounded-sm hover:bg-rose-50 hover:text-rose-500 hover:border-rose-100 transition-all opacity-0 group-hover:opacity-100"
          title="Limpar"
        >
          <Eraser className="w-4 h-4" />
        </button>
      </div>

      <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 border border-slate-100 rounded-sm">
         {!isEmpty ? (
           <>
             <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
             <span className="text-[9px] font-black text-slate-600 uppercase tracking-widest leading-none">Vínculo Técnico Identificado</span>
           </>
         ) : (
           <>
             <div className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
             <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none">Aguardando Captura</span>
           </>
         )}
      </div>
    </div>
  );
};
