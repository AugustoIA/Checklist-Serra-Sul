-- SQL Builder for Suprimentos (Módulo de Compras)
-- Execute este script inteiro no painel "SQL Editor" do seu Supabase.

-- 1. Tabela Mestra: Requisições de Material (Feita no Canteiro ou Sede)
CREATE TABLE public.requisicoes_material (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    numero_requisicao varchar UNIQUE NOT NULL, -- Ex: REQ-2026-001 (Automático pelo sistema)
    os_id uuid REFERENCES public.ordens_servico(id) ON DELETE SET NULL, -- A qual obra pertence (Cálculo de Rateio)
    imovel_destino varchar, -- Ex: "QD45 Lote 02" (Ligação cirúrgica com o Rateio Múltiplo)
    solicitante varchar NOT NULL, -- Ex: Eng. Augusto ou Mestre de Obras
    urgencia varchar DEFAULT 'MÉDIA', -- ALTA, MÉDIA, BAIXA
    status varchar DEFAULT 'PENDENTE_COTACAO', -- PENDENTE_COTACAO, EM_COTACAO, AGUARDANDO_APROVACAO, PEDIDO_FECHADO, ENTREGUE 
    observacoes text,
    created_at timestamp with time zone DEFAULT now()
);

-- 2. Tabela Filha: Os itens exatos que foram pedidos (Ex: 50 sacos de cimento)
CREATE TABLE public.requisicao_itens (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    requisicao_id uuid REFERENCES public.requisicoes_material(id) ON DELETE CASCADE,
    descricao varchar NOT NULL, -- Cimento CP II 50kg
    quantidade numeric NOT NULL, -- 50
    unidade varchar DEFAULT 'un', -- Sacos, metros, cx
    aplicacao varchar -- Onde vai ser usado na obra (Opcional)
);

-- 3. Tabela do Setor de Compras: A Disputa entre Fornecedores (As 3 Cotações)
CREATE TABLE public.cotacoes_fornecedor (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    requisicao_id uuid REFERENCES public.requisicoes_material(id) ON DELETE CASCADE,
    fornecedor_nome varchar NOT NULL, -- Leroy Merlin, Telhanorte
    valor_total numeric NOT NULL, -- 1.500,00
    prazo_entrega_dias integer DEFAULT 1,
    condicao_pagamento varchar, -- 30/60/90, A Vista, Boleto
    vencedora boolean DEFAULT false, -- Se True, vira o Pedido de Compra Oficial e desconta do Rateio
    created_at timestamp with time zone DEFAULT now()
);

-- 4. Tabela de Logs (Auditoria de Compras)
CREATE TABLE public.log_compras (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    requisicao_id uuid REFERENCES public.requisicoes_material(id) ON DELETE CASCADE,
    usuario_nome varchar NOT NULL,
    acao varchar NOT NULL, -- "Cotação #2 Venceu", "Requisição Aprovada"
    motivo text,
    created_at timestamp with time zone DEFAULT now()
);

-- Habilitando as políticas de segurança padrão vazadas (Como o sistema atual ainda não tem permissões complexas geridas por RL)
ALTER TABLE public.requisicoes_material ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.requisicao_itens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cotacoes_fornecedor ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.log_compras ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Full Access Requisicoes" ON public.requisicoes_material FOR ALL USING (true);
CREATE POLICY "Full Access Itens" ON public.requisicao_itens FOR ALL USING (true);
CREATE POLICY "Full Access Cotacoes" ON public.cotacoes_fornecedor FOR ALL USING (true);
CREATE POLICY "Full Access Logs" ON public.log_compras FOR ALL USING (true);
