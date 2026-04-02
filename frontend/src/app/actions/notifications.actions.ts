'use server';

import { createSupabaseServerClient } from '@/lib/supabase/server';
import webpush from 'web-push';

// Configuração VAPID (Chaves geradas na Fase 6)
const VAPID_PUBLIC_KEY = 'BC3TfTrnTp4LYG5Eqkb1ddeamOeQFmPLVhlCCEoKHg_VlBlQI-Ly6J8xdUCyD0-mvcfOe-SDb_PRrhXx5bFCnWM';
const VAPID_PRIVATE_KEY = 'FoJPGcV3bPuQ5L17dX6R7PeneUH4lkijbFK3-0DS_F4';

webpush.setVapidDetails(
  'mailto:suporte@serrasul.com.br',
  VAPID_PUBLIC_KEY,
  VAPID_PRIVATE_KEY
);

/**
 * Inscreve um dispositivo do usuário para receber notificações Push
 */
export async function subscribeUser(subscription: any, deviceName?: string) {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return { success: false, error: 'Usuário não autenticado' };

  const { error } = await supabase
    .from('user_push_subscriptions')
    .upsert({
      user_id: user.id,
      endpoint: subscription.endpoint,
      p256dh: subscription.keys.p256dh,
      auth: subscription.keys.auth,
      device_name: deviceName || 'Navegador Web',
      last_used: new Date().toISOString()
    }, { onConflict: 'endpoint' });

  if (error) {
    console.error('Erro ao salvar inscrição de push:', error);
    return { success: false, error: error.message };
  }

  return { success: true };
}

/**
 * Envia uma notificação para um usuário específico (via Push e App Log)
 */
export async function sendNotification(userId: string, title: string, message: string, type: 'info' | 'warning' | 'success' | 'critical' = 'info', link?: string) {
  const supabase = createSupabaseServerClient();

  // 1. Salvar no histórico de notificações do App
  const { error: logError } = await supabase
    .from('app_notifications')
    .insert({
      user_id: userId,
      title,
      message,
      type,
      link
    });

  if (logError) console.error('Erro ao logar notificação:', logError);

  // 2. Buscar inscrições de Push deste usuário
  const { data: subscriptions } = await supabase
    .from('user_push_subscriptions')
    .select('*')
    .eq('user_id', userId);

  if (!subscriptions || subscriptions.length === 0) return { success: true, pushed: false };

  // 3. Disparar Push para cada dispositivo
  const pushPromises = subscriptions.map(async (sub) => {
    try {
      const pushConfig = {
        endpoint: sub.endpoint,
        keys: {
          p256dh: sub.p256dh,
          auth: sub.auth
        }
      };

      await webpush.sendNotification(
        pushConfig,
        JSON.stringify({ title, message, link, icon: '/icons/icon-192x192.png' })
      );
      return true;
    } catch (err: any) {
      if (err.statusCode === 410 || err.statusCode === 404) {
        // Inscrição expirada ou inválida, remover do banco
        await supabase.from('user_push_subscriptions').delete().eq('id', sub.id);
      }
      return false;
    }
  });

  await Promise.all(pushPromises);
  return { success: true, pushed: true };
}

/**
 * Busca as últimas notificações do usuário logado
 */
export async function fetchUserNotifications() {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return [];

  const { data, error } = await supabase
    .from('app_notifications')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(20);

  if (error) return [];
  return data;
}

/**
 * Envia uma notificação para todos os usuários com papel administrativo (ou todos inscritos)
 */
export async function notifyAllAdmins(title: string, message: string, _type: 'info' | 'warning' | 'success' | 'critical' = 'info', link?: string) {
  const supabase = createSupabaseServerClient();

  // 1. Buscar todas as inscrições ativas
  const { data: subscriptions } = await supabase
    .from('user_push_subscriptions')
    .select('*');

  if (!subscriptions || subscriptions.length === 0) return { success: true, pushed: 0 };

  // 2. Disparar para todos
  const pushPromises = subscriptions.map(async (sub) => {
    try {
      const pushConfig = {
        endpoint: sub.endpoint,
        keys: { p256dh: sub.p256dh, auth: sub.auth }
      };

      await webpush.sendNotification(
        pushConfig,
        JSON.stringify({ title, message, link, icon: '/icons/icon-192x192.png' })
      );
      return true;
    } catch (err: any) {
      if (err.statusCode === 410 || err.statusCode === 404) {
        await supabase.from('user_push_subscriptions').delete().eq('id', sub.id);
      }
      return false;
    }
  });

  const results = await Promise.all(pushPromises);
  const successCount = results.filter(Boolean).length;

  return { success: true, pushed: successCount };
}

/**
 * Marca uma notificação como lida
 */
export async function markAsRead(notificationId: string) {
  const supabase = createSupabaseServerClient();
  await supabase
    .from('app_notifications')
    .update({ is_read: true })
    .eq('id', notificationId);
}
