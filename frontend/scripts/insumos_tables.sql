-- Tabela de Catálogo de Insumos (Materiais)
CREATE TABLE IF NOT EXISTS public.insumos (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    nome text NOT NULL,
    unidade_medida text NOT NULL DEFAULT 'UN', -- UN, M2, M, KG, L, PAR, CJ
    categoria text, -- Infraestrutura, Civil, Elétrica, Pintura
    preco_unitario numeric DEFAULT 0, -- Preço médio de compra
    estoque_minimo numeric DEFAULT 5, -- Alertar quando abaixo disso
    created_at timestamp with time zone DEFAULT now()
);

-- Tabela de Saldo de Estoque Central
CREATE TABLE IF NOT EXISTS public.estoque (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    insumo_id uuid REFERENCES public.insumos(id) ON DELETE CASCADE,
    quantidade numeric DEFAULT 0,
    ultima_atualizacao timestamp with time zone DEFAULT now(),
    UNIQUE(insumo_id)
);

-- Tabela de Movimentação (Histórico)
CREATE TABLE IF NOT EXISTS public.movimentacao_estoque (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    insumo_id uuid REFERENCES public.insumos(id) ON DELETE CASCADE,
    tipo text NOT NULL, -- 'ENTRADA' (Compra), 'SAIDA' (Obra), 'AJUSTE'
    quantidade numeric NOT NULL,
    os_id integer REFERENCES public.ordens_servico(id), -- Opcional: Vincular consumo à O.S.
    rdo_id uuid, -- Opcional: Vincular ao RDO
    motivo text,
    valor_historico numeric, -- Preço na época da movimentação
    responsavel text,
    created_at timestamp with time zone DEFAULT now()
);

-- Inserir alguns insumos de exemplo (Obras Serra Sul)
INSERT INTO public.insumos (nome, unidade_medida, categoria, estoque_minimo) VALUES
('Saco de Cimento (50kg)', 'UN', 'Básico', 50),
('Areia Lavada (m3)', 'M3', 'Básico', 10),
('Brita nº 1 (m3)', 'M3', 'Básico', 10),
('Tubo PVC 100mm (6m)', 'UN', 'Infraestrutura', 15),
('Fio Flexível 2.5mm (Perto)', 'M', 'Elétrica', 100),
('Tinta Branca (18L)', 'GL', 'Pintura', 10);

-- Inicializar saldo zero para os novos insumos
INSERT INTO public.estoque (insumo_id, quantidade)
SELECT id, 0 FROM public.insumos;

-- RLS (Security)
ALTER TABLE public.insumos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.estoque ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.movimentacao_estoque ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Ver insumos" ON public.insumos FOR SELECT TO authenticated USING (true);
CREATE POLICY "Ver estoque" ON public.estoque FOR SELECT TO authenticated USING (true);
CREATE POLICY "Ver movimentação" ON public.movimentacao_estoque FOR SELECT TO authenticated USING (true);
