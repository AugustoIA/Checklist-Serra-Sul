-- Adicionar coluna 'is_sandbox' em todas as tabelas principais para isolamento de dados
ALTER TABLE public.relatorios_diarios ADD COLUMN IF NOT EXISTS is_sandbox boolean DEFAULT false;
ALTER TABLE public.ordens_servico ADD COLUMN IF NOT EXISTS is_sandbox boolean DEFAULT false;
ALTER TABLE public.insumos ADD COLUMN IF NOT EXISTS is_sandbox boolean DEFAULT false;
ALTER TABLE public.checklists ADD COLUMN IF NOT EXISTS is_sandbox boolean DEFAULT false;
ALTER TABLE public.imoveis ADD COLUMN IF NOT EXISTS is_sandbox boolean DEFAULT false;
ALTER TABLE public.estoque ADD COLUMN IF NOT EXISTS is_sandbox boolean DEFAULT false;
ALTER TABLE public.rdo_fotos ADD COLUMN IF NOT EXISTS is_sandbox boolean DEFAULT false;
ALTER TABLE public.requisicoes ADD COLUMN IF NOT EXISTS is_sandbox boolean DEFAULT false;

-- Índices para performance na filtragem de testes
CREATE INDEX IF NOT EXISTS idx_rdo_sandbox ON public.relatorios_diarios(is_sandbox);
CREATE INDEX IF NOT EXISTS idx_os_sandbox ON public.ordens_servico(is_sandbox);
CREATE INDEX IF NOT EXISTS idx_insumos_sandbox ON public.insumos(is_sandbox);
