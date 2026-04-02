'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { 
  Bell, 
  CheckCircle2, 
  AlertTriangle, 
  Info, 
  Search, 
  X, 
  ChevronRight,
  ShieldAlert,
  Loader2,
  Link as LinkIcon
} from 'lucide-react';
import Link from 'next/link';
import { fetchUserNotifications, markAsRead, subscribeUser } from '@/app/actions/notifications.actions';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';

const VAPID_PUBLIC_KEY = 'BC3TfTrnTp4LYG5Eqkb1ddeamOeQFmPLVhlCCEoKHg_VlBlQI-Ly6J8xdUCyD0-mvcfOe-SDb_PRrhXx5bFCnWM';

export const NotificationBell = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const router = useRouter();

  const loadNotifications = useCallback(async () => {
    const data = await fetchUserNotifications();
    setNotifications(data || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadNotifications();
    setPermission(Notification.permission);
  }, [loadNotifications]);

  const handleSubscribe = async () => {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      toast.error('Push não suportado neste dispositivo.');
      return;
    }

    try {
      const permissionResult = await Notification.requestPermission();
      setPermission(permissionResult);

      if (permissionResult !== 'granted') {
        toast.error('Permissão de notificação negada.');
        return;
      }

      const registration = await navigator.serviceWorker.ready;
      
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: VAPID_PUBLIC_KEY
      });

      const res = await subscribeUser(JSON.parse(JSON.stringify(subscription)), navigator.userAgent);
      
      if (res.success) {
        toast.success('Notificações Push ativadas com sucesso!');
      } else {
        toast.error('Falha ao registrar para notificações push.');
      }
    } catch (err) {
      console.error('Subscription error:', err);
      toast.error('Não foi possível ativar as notificações.');
    }
  };

  const handleMarkRead = async (id: string, link?: string) => {
    await markAsRead(id);
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
    if (link) {
      setIsOpen(false);
      router.push(link);
    }
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  const getIcon = (type: string) => {
    switch (type) {
      case 'success': return <CheckCircle2 className="w-4 h-4 text-emerald-500" />;
      case 'warning': return <AlertTriangle className="w-4 h-4 text-amber-500" />;
      case 'critical': return <ShieldAlert className="w-4 h-4 text-rose-500" />;
      default: return <Info className="w-4 h-4 text-blue-500" />;
    }
  };

  return (
    <div className="relative">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-3 bg-slate-50 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-2xl transition-all group"
      >
        <Bell className={`w-6 h-6 transition-transform ${isOpen ? 'rotate-12' : 'group-hover:scale-110'}`} />
        {unreadCount > 0 && (
          <span className="absolute top-2 right-2 w-5 h-5 bg-rose-500 text-white text-[10px] font-black rounded-full flex items-center justify-center border-2 border-white shadow-sm animate-pulse">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <>
          <div 
            className="fixed inset-0 z-40 bg-transparent" 
            onClick={() => setIsOpen(false)} 
          />
          <div className="absolute right-0 mt-4 w-[380px] bg-white rounded-3xl border border-slate-200 shadow-2xl z-50 overflow-hidden animate-in fade-in zoom-in slide-in-from-top-4 duration-300">
            {/* Header */}
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="space-y-1">
                <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest">Alertas de Obra</h3>
                <p className="text-[10px] text-slate-500 font-medium">Você possui {unreadCount} mensagens novas.</p>
              </div>
              <button 
                onClick={() => setIsOpen(false)}
                className="p-1.5 hover:bg-slate-200 rounded-lg transition-colors"
              >
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>

            {/* List */}
            <div className="max-h-[400px] overflow-y-auto divide-y divide-slate-100 bg-white">
              {loading ? (
                <div className="p-10 flex flex-col items-center justify-center gap-4">
                  <Loader2 className="w-8 h-8 text-brand-green animate-spin" />
                  <p className="text-xs font-bold text-slate-400">Consultando central...</p>
                </div>
              ) : notifications.length === 0 ? (
                <div className="p-10 flex flex-col items-center justify-center gap-4 text-center">
                  <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-300">
                    <Search className="w-8 h-8" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-slate-800">Nada por enquanto!</p>
                    <p className="text-xs text-slate-400">Você está em dia com todas as atualizações.</p>
                  </div>
                </div>
              ) : (
                notifications.map((n) => (
                  <div 
                    key={n.id}
                    onClick={() => handleMarkRead(n.id, n.link)}
                    className={`p-5 flex items-start gap-4 hover:bg-slate-50/80 cursor-pointer transition-colors group ${!n.is_read ? 'bg-brand-green/[0.02]' : ''}`}
                  >
                    <div className="mt-1 shrink-0 p-2 bg-slate-100 rounded-xl group-hover:bg-white transition-colors">
                      {getIcon(n.type)}
                    </div>
                    <div className="flex-1 space-y-1 mt-1">
                      <div className="flex items-center justify-between">
                        <p className={`text-xs font-black uppercase tracking-tight ${!n.is_read ? 'text-slate-900' : 'text-slate-500'}`}>
                          {n.title}
                        </p>
                        <span className="text-[9px] font-bold text-slate-400 uppercase italic">
                          {new Date(n.created_at).toLocaleDateString('pt-BR', {day: '2-digit', month: '2-digit'})}
                        </span>
                      </div>
                      <p className={`text-xs font-medium leading-relaxed ${!n.is_read ? 'text-slate-600' : 'text-slate-400'}`}>
                        {n.message}
                      </p>
                      {n.link && (
                        <div className="pt-2 flex items-center gap-1 text-[10px] font-black text-brand-green uppercase tracking-widest italic group-hover:translate-x-1 transition-transform">
                          Ver Detalhes
                          <ChevronRight className="w-3 h-3" />
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer / Permission Prompt */}
            {permission !== 'granted' && (
              <div className="p-6 bg-brand-gold/10 border-t border-brand-gold/20 space-y-3">
                <div className="flex items-start gap-3">
                  <div className="p-1.5 bg-brand-gold rounded-lg">
                    <Info className="w-3.5 h-3.5 text-slate-900" />
                  </div>
                  <p className="text-[10px] font-bold text-slate-800 italic leading-tight">
                    Deseja receber alertas importantes direto no seu celular (Push)? Ative abaixo:
                  </p>
                </div>
                <button 
                  onClick={handleSubscribe}
                  className="w-full py-3 bg-brand-gold text-slate-900 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-yellow-500 transition-colors shadow-sm"
                >
                  Ativar Notificações 📱
                </button>
              </div>
            )}
            
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 text-center">
              <Link href="/notificacoes" className="text-[10px] font-black text-slate-400 hover:text-brand-green transition-colors uppercase tracking-widest">
                Abrir Central Completa
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
