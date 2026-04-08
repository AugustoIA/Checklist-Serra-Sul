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
  Loader2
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
    try {
      setLoading(true);
      const data = await fetchUserNotifications();
      if (Array.isArray(data)) {
        setNotifications(data);
      }
    } catch (err) {
      console.error('[NotificationBell] Load failed:', err);
    } finally {
      setLoading(false);
    }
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
        className={`relative p-2 rounded-xl transition-all group ${
          isOpen ? 'bg-slate-100 text-slate-800' : 'bg-slate-50 text-slate-400 hover:text-slate-600'
        }`}
      >
        <Bell className="w-5 h-5 transition-transform" />
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-rose-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center border-2 border-white shadow-sm">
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
          <div className="absolute right-0 mt-3 w-screen max-w-[380px] bg-white rounded-lg border border-slate-200 shadow-2xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
            {/* Header */}
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-900">
              <div className="space-y-0.5">
                <h3 className="text-[10px] font-black text-white uppercase tracking-[0.2em]">Centro de Alertas</h3>
                <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">{unreadCount} pendências ativas</p>
              </div>
              <button 
                onClick={() => setIsOpen(false)}
                className="p-1.5 hover:bg-white/10 rounded transition-colors"
              >
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>

            {/* List */}
            <div className="max-h-[70vh] md:max-h-[420px] overflow-y-auto scroll-smooth overscroll-contain divide-y divide-slate-50 bg-white custom-scrollbar">
              {loading ? (
                <div className="p-8 flex flex-col items-center justify-center gap-3">
                  <Loader2 className="w-6 h-6 text-brand-green animate-spin" />
                  <p className="text-[10px] font-bold text-slate-400">Sincronizando...</p>
                </div>
              ) : notifications.length === 0 ? (
                <div className="p-8 flex flex-col items-center justify-center gap-3 text-center">
                  <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center text-slate-200">
                    <Search className="w-6 h-6" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-slate-800">Sem notificações</p>
                    <p className="text-[10px] text-slate-400">Tudo em ordem por aqui.</p>
                  </div>
                </div>
              ) : (
                notifications.map((n) => (
                  <div 
                    key={n.id}
                    onClick={() => handleMarkRead(n.id, n.link)}
                    className={`p-4 flex items-start gap-3 hover:bg-slate-50/80 cursor-pointer transition-all active:scale-[0.99] group ${!n.is_read ? 'bg-emerald-50/10' : ''}`}
                  >
                    <div className={`mt-0.5 shrink-0 p-2 rounded-lg transition-colors ${!n.is_read ? 'bg-emerald-50' : 'bg-slate-100'}`}>
                      {getIcon(n.type)}
                    </div>
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between">
                        <p className={`text-[11px] font-black uppercase tracking-tight ${!n.is_read ? 'text-slate-900 font-black' : 'text-slate-500 font-bold'}`}>
                          {n.title}
                        </p>
                        <span className="text-[8px] font-black text-slate-300 uppercase tracking-widest bg-slate-50 px-1.5 py-0.5 rounded">
                          {new Date(n.created_at).toLocaleDateString('pt-BR', {day: '2-digit', month: '2-digit'})}
                        </span>
                      </div>
                      <p className={`text-[11px] font-medium leading-[1.5] ${!n.is_read ? 'text-slate-700' : 'text-slate-400'}`}>
                        {n.message}
                      </p>
                      {n.link && (
                        <div className="pt-2 flex items-center gap-1 text-[9px] font-black text-emerald-600 uppercase tracking-[0.1em] group-hover:gap-1.5 transition-all">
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
              <div className="p-4 bg-brand-gold/5 border-t border-brand-gold/10 space-y-2">
                <p className="text-[9px] font-bold text-slate-600 leading-tight">
                  Ativar alertas diretos no celular?
                </p>
                <button 
                  onClick={handleSubscribe}
                  className="w-full py-2 bg-brand-gold text-slate-900 rounded-lg text-[10px] font-bold uppercase tracking-wider hover:bg-yellow-500 transition-colors shadow-sm"
                >
                  Ativar Notificações 📱
                </button>
              </div>
            )}
            
            <div className="px-4 py-3 bg-slate-50 border-t border-slate-50 text-center">
              <Link href="/notificacoes" className="text-[9px] font-bold text-slate-400 hover:text-brand-green transition-colors uppercase tracking-wider">
                Ver todos
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
