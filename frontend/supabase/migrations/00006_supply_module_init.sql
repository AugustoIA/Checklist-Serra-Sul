-- ========================================================
-- MIGRATION: 00006_supply_module_init.sql
-- DESC: Inicializa as tabelas do módulo de Suprimentos
--       conforme as ações definidas em supply.actions.ts
-- ========================================================

-- 1. Cabeça da Requisição
CREATE TABLE IF NOT EXISTS requisicoes_material (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  numero_requisicao TEXT UNIQUE NOT NULL,
  os_id UUID REFERENCES ordens_servico(id), -- Vinculado a uma O.S. (Mestre)
  imovel_destino TEXT, -- Complemento/Localização
  solicitante TEXT NOT NULL,
  urgencia TEXT DEFAULT 'BAIXA', -- BAIXA, MEDIA, ALTA
  status TEXT DEFAULT 'PENDENTE_COTACAO', -- PENDENTE_COTACAO, EM_COTACAO, AGUARDANDO_COMPRA, ENTREGUE
  observacoes TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Itens da Requisição
CREATE TABLE IF NOT EXISTS requisicao_itens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  requisicao_id UUID NOT NULL REFERENCES requisicoes_material(id) ON DELETE CASCADE,
  descricao TEXT NOT NULL,
  quantidade NUMERIC(10, 2) NOT NULL,
  unidade TEXT NOT NULL, -- un, m, kg, etc
  aplicacao TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Log de Compras (Auditoria)
CREATE TABLE IF NOT EXISTS log_compras (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  requisicao_id UUID NOT NULL REFERENCES requisicoes_material(id) ON DELETE CASCADE,
  usuario_nome TEXT NOT NULL,
  acao TEXT NOT NULL, -- Ex: 'Requisição Criada', 'Cotação Aprovada'
  motivo TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 4. Refinamento de Cotações (Se já existir da migração anterior, adiciona colunas)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='cotacoes_fornecedor' AND column_name='requisicao_id') THEN
        ALTER TABLE cotacoes_fornecedor ADD COLUMN requisicao_id UUID REFERENCES requisicoes_material(id) ON DELETE CASCADE;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='cotacoes_fornecedor' AND column_name='fornecedor_nome') THEN
        ALTER TABLE cotacoes_fornecedor ADD COLUMN fornecedor_nome TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='cotacoes_fornecedor' AND column_name='prazo_entrega_dias') THEN
        ALTER TABLE cotacoes_fornecedor ADD COLUMN prazo_entrega_dias INTEGER;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='cotacoes_fornecedor' AND column_name='condicao_pagamento') THEN
        ALTER TABLE cotacoes_fornecedor ADD COLUMN condicao_pagamento TEXT;
    END IF;
END $$;

-- 5. Segurança RLS
ALTER TABLE requisicoes_material ENABLE ROW LEVEL SECURITY;
ALTER TABLE requisicao_itens ENABLE ROW LEVEL SECURITY;
ALTER TABLE log_compras ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated full access" ON requisicoes_material FOR ALL TO authenticated USING (true);
CREATE POLICY "Allow authenticated full access" ON requisicao_itens FOR ALL TO authenticated USING (true);
CREATE POLICY "Allow authenticated full access" ON log_compras FOR ALL TO authenticated USING (true);
CREATE POLICY "Allow authenticated full access" ON cotacoes_fornecedor FOR ALL TO authenticated USING (true);
