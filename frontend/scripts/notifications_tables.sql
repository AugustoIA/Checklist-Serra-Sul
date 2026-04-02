-- Tabela para armazenar as inscrições de Push (VAPID) de cada dispositivo
CREATE TABLE IF NOT EXISTS public.user_push_subscriptions (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id uuid REFERENCES auth.users(id),
    endpoint text NOT NULL,
    p256dh text NOT NULL,
    auth text NOT NULL,
    device_name text,
    created_at timestamp with time zone DEFAULT now(),
    last_used timestamp with time zone DEFAULT now()
);

-- Tabela para histórico de notificações enviadas
CREATE TABLE IF NOT EXISTS public.app_notifications (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id uuid REFERENCES auth.users(id),
    title text NOT NULL,
    message text NOT NULL,
    type text DEFAULT 'info', -- 'info', 'warning', 'success', 'critical'
    link text, -- link para redirecionamento (ex: /os/ID)
    is_read boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT now()
);

-- Políticas RLS (Segurança)
ALTER TABLE public.user_push_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_notifications ENABLE ROW LEVEL SECURITY;

-- Usuários só veem suas próprias inscrições e notificações
CREATE POLICY "Users can manage own subscriptions" 
    ON public.user_push_subscriptions 
    FOR ALL 
    USING (auth.uid() = user_id);

CREATE POLICY "Users can view own notifications" 
    ON public.app_notifications 
    FOR SELECT 
    USING (auth.uid() = user_id);

CREATE POLICY "Users can update own notifications" 
    ON public.app_notifications 
    FOR UPDATE 
    USING (auth.uid() = user_id);
