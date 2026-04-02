'use client';

import React, { useRef, useEffect, useState } from 'react';
import { Eraser, CheckCircle2, AlertTriangle } from 'lucide-react';

interface SignaturePadProps {
  onSave: (base64: string) => void;
  onClear?: () => void;
}

export const SignaturePad = ({ onSave, onClear }: SignaturePadProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isEmpty, setIsEmpty] = useState(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Set canvas resolution for high-DPI displays
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resizeCanvas = () => {
      const parent = canvas.parentElement;
      if (parent) {
        canvas.width = parent.clientWidth;
        canvas.height = 200;
        ctx.strokeStyle = '#020617'; // Slate 950
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
      }
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    return () => window.removeEventListener('resize', resizeCanvas);
  }, []);

  const getCoordinates = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  };

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCoordinates(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
    setIsEmpty(false);
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    if (!isDrawing) return;

    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCoordinates(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const endDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    
    // Auto-save on each stroke
    const canvas = canvasRef.current;
    if (canvas) {
      onSave(canvas.toDataURL('image/png'));
    }
  };

  const clear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (ctx && canvas) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      setIsEmpty(true);
      onClear?.();
      onSave(''); // Clear signature in parent
    }
  };

  return (
    <div className="space-y-4">
      <div className="relative bg-slate-50 border-2 border-dashed border-slate-200 rounded-[2rem] overflow-hidden group touch-none">
        <canvas
          ref={canvasRef}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={endDrawing}
          onMouseLeave={endDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={endDrawing}
          className="cursor-crosshair w-full h-[200px]"
        />
        
        {isEmpty && (
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-slate-300">
            <span className="text-[10px] font-black uppercase tracking-[0.2em] mb-2">Assine Aqui</span>
            <div className="w-12 h-1 bg-slate-200 rounded-full animate-pulse" />
          </div>
        )}

        <button
          type="button"
          onClick={clear}
          className="absolute bottom-4 right-4 p-3 bg-white/80 backdrop-blur-md border border-slate-200 text-slate-400 rounded-2xl hover:bg-rose-50 hover:text-rose-500 hover:border-rose-100 transition-all opacity-0 group-hover:opacity-100"
          title="Limpar Assinatura"
        >
          <Eraser className="w-5 h-5" />
        </button>
      </div>

      <div className="flex items-center gap-2 px-4 py-2 bg-slate-100/50 rounded-xl">
         {!isEmpty ? (
           <>
             <CheckCircle2 className="w-4 h-4 text-emerald-500" />
             <span className="text-[9px] font-bold text-slate-600 uppercase tracking-widest italic">Assinatura Capturada com Sucesso</span>
           </>
         ) : (
           <>
             <AlertTriangle className="w-4 h-4 text-amber-500 animate-pulse" />
             <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest italic">Aguardando Validação Técnica</span>
           </>
         )}
      </div>
    </div>
  );
};
