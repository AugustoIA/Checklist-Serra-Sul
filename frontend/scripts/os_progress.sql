-- Adicionar coluna de progresso físico na tabela de Ordens de Serviço
-- Se já existir, o comando falhará silenciosamente ou não fará nada.

ALTER TABLE public.ordens_servico 
ADD COLUMN IF NOT EXISTS progresso_fisico numeric DEFAULT 0;

ALTER TABLE public.ordens_servico 
ADD COLUMN IF NOT EXISTS data_conclusao_estimada date;

-- Comentário para documentação
COMMENT ON COLUMN public.ordens_servico.progresso_fisico IS 'Percentual de conclusão da obra (0-100) baseado nos itens de serviço.';
