'use client';

import React, { useState, useEffect } from 'react';
import { 
  Bell, 
  CheckCircle2, 
  AlertTriangle, 
  Info, 
  ShieldAlert, 
  ChevronRight, 
  Search, 
  Filter,
  Trash2,
  Check
} from 'lucide-react';
import { fetchUserNotifications, markAsRead } from '@/app/actions/notifications.actions';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function NotificacoesPage() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const router = useRouter();

  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = async () => {
    try {
      setLoading(true);
      const data = await fetchUserNotifications();
      if (Array.isArray(data)) {
        setNotifications(data);
      }
    } catch (err) {
      toast.error('Erro ao carregar notificações.');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkRead = async (id: string, link?: string) => {
    await markAsRead(id);
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
    if (link) router.push(link);
  };

  const markAllRead = async () => {
    const unread = notifications.filter(n => !n.is_read);
    if (unread.length === 0) return;
    
    toast.info('Marcando todas como lidas...');
    await Promise.all(unread.map(n => markAsRead(n.id)));
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    toast.success('Todas as notificações foram lidas.');
  };

  const filtered = notifications.filter(n => 
    n.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
    n.message.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getIcon = (type: string) => {
    switch (type) {
      case 'success': return <CheckCircle2 className="w-5 h-5 text-emerald-500" />;
      case 'warning': return <AlertTriangle className="w-5 h-5 text-amber-500" />;
      case 'critical': return <ShieldAlert className="w-5 h-5 text-rose-500" />;
      default: return <Info className="w-5 h-5 text-blue-500" />;
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-10 animate-in fade-in duration-700">
      {/* Header Context */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-black text-slate-800 tracking-tight flex items-center gap-3">
            <Bell className="w-6 h-6 text-emerald-600" />
            Central de Alertas e Logs
          </h1>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Monitoramento de Eventos e Atividades em Tempo Real</p>
        </div>

        <div className="flex items-center gap-3">
          <button 
            onClick={markAllRead}
            disabled={notifications.every(n => n.is_read)}
            className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded text-[10px] font-black uppercase tracking-widest hover:bg-slate-800 transition-all disabled:opacity-30"
          >
            <Check className="w-3.5 h-3.5" /> Marcar Todas como Lidas
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="card-enterprise !p-3 flex flex-col md:flex-row gap-3 items-center">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text" 
            placeholder="Filtrar logs por conteúdo ou título..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded text-[12px] font-bold text-slate-700 outline-none focus:ring-1 focus:ring-emerald-500 transition-all"
          />
        </div>
        <div className="flex items-center gap-2 w-full md:w-auto">
          <div className="px-3 py-2 bg-white border border-slate-200 rounded text-[11px] font-bold text-slate-500 flex items-center gap-2 whitespace-nowrap">
            <Filter className="w-3.5 h-3.5" />
            Todos os Níveis
          </div>
        </div>
      </div>

      {/* Notifications List */}
      <div className="card-enterprise !p-0 overflow-hidden divide-y divide-slate-100">
        {loading ? (
          <div className="p-20 flex flex-col items-center justify-center gap-4">
            <div className="w-10 h-10 border-4 border-emerald-500/10 border-t-emerald-500 rounded-full animate-spin" />
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest animate-pulse">Sincronizando Feed de Eventos...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-20 text-center space-y-4">
            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto text-slate-200">
              <Search className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h3 className="font-bold text-slate-800">Nenhum evento encontrado</h3>
              <p className="text-[11px] text-slate-400 font-bold uppercase tracking-widest">Aguardando novas atividades do sistema</p>
            </div>
          </div>
        ) : (
          filtered.map((n) => (
            <div 
              key={n.id}
              onClick={() => handleMarkRead(n.id, n.link)}
              className={`p-6 flex items-start gap-4 hover:bg-slate-50 transition-all cursor-pointer group ${!n.is_read ? 'bg-emerald-50/10 border-l-4 border-l-emerald-500' : 'bg-white border-l-4 border-l-transparent'}`}
            >
              <div className={`mt-0.5 p-2.5 rounded-lg transition-colors ${!n.is_read ? 'bg-white' : 'bg-slate-50'}`}>
                {getIcon(n.type)}
              </div>
              
              <div className="flex-1 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className={`text-[12px] font-black uppercase tracking-tight ${!n.is_read ? 'text-slate-900' : 'text-slate-500'}`}>
                      {n.title}
                    </span>
                    {!n.is_read && (
                      <span className="bg-emerald-100 text-emerald-700 text-[9px] font-black px-1.5 py-0.5 rounded uppercase tracking-widest animate-pulse">Novo</span>
                    )}
                  </div>
                  <span className="text-[10px] font-bold text-slate-400 tabular-nums">
                    {new Date(n.created_at).toLocaleString('pt-BR', {
                      day: '2-digit', 
                      month: '2-digit', 
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </span>
                </div>
                
                <p className={`text-[13px] leading-relaxed max-w-3xl ${!n.is_read ? 'text-slate-700 font-medium' : 'text-slate-500'}`}>
                  {n.message}
                </p>

                <div className="flex items-center justify-between pt-2">
                  {n.link ? (
                    <div className="flex items-center gap-1.5 text-[10px] font-black text-emerald-600 uppercase tracking-widest hover:gap-2 transition-all">
                      Acessar Registro Vinculado
                      <ChevronRight className="w-3.5 h-3.5" />
                    </div>
                  ) : (
                    <div />
                  )}
                  
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                    <button className="p-2 text-slate-300 hover:text-rose-500 transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
