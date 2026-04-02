'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Lock, Mail, ArrowRight, Loader2, AlertCircle, CheckCircle } from 'lucide-react';

export default function LoginPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectedFrom = searchParams.get('redirectedFrom') || '/dashboard';
  const supabase = createBrowserSupabaseClient();

  // MODO ACESSO DIRETO: Se o usuário já estiver "logado" (virtual ou real), joga pro dashboard.
  useEffect(() => {
    if (!authLoading && user) {
      router.replace(redirectedFrom);
    }
  }, [user, authLoading, router, redirectedFrom]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const { error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (authError) throw authError;

      router.push(redirectedFrom);
      router.refresh();
    } catch (err: any) {
      setError('Acesso negado. Verifique suas credenciais.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#0a0a0c] flex items-center justify-center p-6 font-sans overflow-hidden relative">
      
      {/* Background Ornaments */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-brand-green/10 blur-[120px] rounded-full" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-brand-gold/5 blur-[120px] rounded-full" />
      <div className="absolute inset-0 opacity-[0.02]" 
           style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)', backgroundSize: '40px 40px' }} />

      <div className="w-full max-w-[420px] relative z-10 animate-in fade-in zoom-in duration-700">
        
        {/* Branding Area */}
        <div className="flex flex-col items-center mb-12 text-center">
          <div className="w-16 h-16 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-center mb-6 shadow-2xl backdrop-blur-sm group hover:border-brand-green/30 transition-all duration-500">
             <div className="w-8 h-8 text-brand-green group-hover:scale-110 transition-transform duration-500">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M3 21V9L12 3L21 9V21" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M9 21V13H15V21" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
             </div>
          </div>
          <h1 className="text-xs font-black text-white/40 uppercase tracking-[0.5em] mb-2">Serra Sul Real Estate</h1>
          <h2 className="text-3xl font-black text-white tracking-tight italic uppercase">Portal de Acesso</h2>
        </div>

        {/* Login Form */}
        <div className="bg-white/[0.03] border border-white/10 p-10 rounded-[2.5rem] backdrop-blur-xl shadow-2xl">
          
          {error && (
            <div className="mb-8 p-4 bg-rose-500/10 border border-rose-500/20 rounded-2xl flex items-center gap-3 text-rose-400 animate-in slide-in-from-top-4 duration-300">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <p className="text-xs font-black uppercase tracking-tight leading-tight">{error}</p>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em] ml-2">Identificação</label>
              <div className="relative group">
                <Mail className="absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20 group-focus-within:text-brand-green transition-colors" />
                <input 
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-white/5 border border-white/5 text-white pl-14 pr-6 py-4.5 rounded-2xl font-bold text-sm focus:ring-4 focus:ring-brand-green/10 focus:border-brand-green/30 outline-none transition-all placeholder:text-white/10"
                  placeholder="usuario@serrasul.com"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-end px-2">
                <label className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em]">Senha</label>
              </div>
              <div className="relative group">
                <Lock className="absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20 group-focus-within:text-brand-green transition-colors" />
                <input 
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-white/5 border border-white/5 text-white pl-14 pr-6 py-4.5 rounded-2xl font-bold text-sm focus:ring-4 focus:ring-brand-green/10 focus:border-brand-green/30 outline-none transition-all placeholder:text-white/10"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button 
              type="submit" 
              disabled={isLoading}
              className="w-full bg-brand-green text-black py-5 rounded-2xl font-black text-sm flex items-center justify-center gap-3 hover:bg-brand-green/90 active:scale-95 transition-all shadow-xl shadow-brand-green/20 disabled:opacity-50"
            >
              {isLoading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>ENTRAR NO SISTEMA <ArrowRight className="w-5 h-5" /></>
              )}
            </button>
          </form>
          
          <div className="mt-10 pt-8 border-t border-white/5 text-center">
             <p className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em]">
               Integrated Management Platform
             </p>
          </div>
        </div>

        <p className="text-center mt-10 text-[9px] font-bold text-white/10 uppercase tracking-widest">
          © 2026 Serra Sul Real Estate BI · Enterprise v1.5.0
        </p>
      </div>
    </div>
  );
}
