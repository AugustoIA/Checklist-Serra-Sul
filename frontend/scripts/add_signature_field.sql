-- Adicionar campo para URL da assinatura digital no Diário de Obra
ALTER TABLE public.relatorios_diarios 
ADD COLUMN IF NOT EXISTS assinatura_url text;

-- Opcional: Adicionar latitude e longitude da assinatura para validade jurídica (Geo-stamp)
ALTER TABLE public.relatorios_diarios 
ADD COLUMN IF NOT EXISTS assinatura_lat numeric,
ADD COLUMN IF NOT EXISTS assinatura_lng numeric;
