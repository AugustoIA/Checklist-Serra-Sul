-- 1. Relatório Diário de Obra (RDO)
CREATE TABLE public.relatorios_diarios (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    os_id bigint REFERENCES public.ordens_servico(id) ON DELETE CASCADE,
    data date DEFAULT CURRENT_DATE,
    clima varchar DEFAULT '☀️ Sol', -- ☀️ Sol, ☁️ Nublado, 🌧️ Chuva, ⛈️ Tempestade
    condicao_solo varchar DEFAULT 'Seco', -- Seco, Úmido, Lama
    efetivo_proprio integer DEFAULT 0,
    efetivo_terceiro integer DEFAULT 0,
    desvio_clima boolean DEFAULT false, -- Se afetou a produtividade
    atividades_realizadas text,
    ocorrencias_obs text,
    responsavel_nome varchar NOT NULL,
    created_at timestamp with time zone DEFAULT now()
);

-- 2. Fotos do RDO (Múltiplas por registro)
CREATE TABLE public.rdo_fotos (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    rdo_id uuid REFERENCES public.relatorios_diarios(id) ON DELETE CASCADE,
    url_foto text NOT NULL,
    legenda text,
    geotag_lat numeric,
    geotag_lng numeric,
    created_at timestamp with time zone DEFAULT now()
);

-- 3. Segurança (RLS)
ALTER TABLE public.relatorios_diarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rdo_fotos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Full Access RDO" ON public.relatorios_diarios FOR ALL USING (true);
CREATE POLICY "Full Access RDO Fotos" ON public.rdo_fotos FOR ALL USING (true);

-- IMPORTANTE: No painel do Supabase, certifique-se de criar um bucket chamado "rdo-fotos" 
-- na aba STORAGE para que as imagens sejam salvas fisicamente.
