-- ========================================================
-- MIGRATION: 00005_final_enterprise_alignment.sql
-- DESC: Alinha o banco de dados com os nomes de colunas e 
--       tabelas que a Interface UI (React) já está usando.
--       Isso elimina erros de 'Column not found' no Dashboard e OS.
-- ========================================================

-- 1. Tabela de Imóveis (Alinhada com useImoveis e Dashboard)
CREATE TABLE IF NOT EXISTS imoveis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "Complemento" TEXT, -- Nome exato esperado pelo CSV e UI
  "Modelo de Imóvel" TEXT,
  "Status" TEXT,
  "Status da Ocupação (2)" TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Tabela de Ordens de Serviço (Alinhada com useOS e Dashboard)
CREATE TABLE IF NOT EXISTS ordens_servico (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  numero_os TEXT UNIQUE NOT NULL,
  empresa TEXT,
  complemento TEXT, -- Localização/Escopo
  valor NUMERIC(15, 2) DEFAULT 0,
  status TEXT DEFAULT 'pendente',
  data_abertura TIMESTAMPTZ DEFAULT now(),
  prazo_estimado DATE,
  progresso_fisico INTEGER DEFAULT 0,
  tipo_escopo TEXT,
  itens_servico JSONB DEFAULT '[]'::jsonb,
  is_sandbox BOOLEAN DEFAULT false,
  checklist_vinculado TEXT, -- Relacionamento lógico
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Tabela de Checklists (Alinhada com useChecklists)
CREATE TABLE IF NOT EXISTS checklists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  num_checklist TEXT UNIQUE NOT NULL,
  complemento TEXT,
  data_inspecao DATE,
  fiscal TEXT,
  tipo_escopo TEXT,
  is_sandbox BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 5. Tabelas Adicionais para BI (Suprimentos e RDO)
CREATE TABLE IF NOT EXISTS cotacoes_fornecedor (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vencedora BOOLEAN DEFAULT false,
  valor_total NUMERIC(15, 2) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS relatorios_diarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  efetivo_proprio INTEGER DEFAULT 0,
  efetivo_terceiro INTEGER DEFAULT 0,
  data DATE DEFAULT current_date,
  clima TEXT,
  desvio_clima BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 6. Habilitar RLS em TUDO
ALTER TABLE imoveis ENABLE ROW LEVEL SECURITY;
ALTER TABLE ordens_servico ENABLE ROW LEVEL SECURITY;
ALTER TABLE checklists ENABLE ROW LEVEL SECURITY;
ALTER TABLE cotacoes_fornecedor ENABLE ROW LEVEL SECURITY;
ALTER TABLE relatorios_diarios ENABLE ROW LEVEL SECURITY;

-- Políticas de acesso autenticado básico (Fase 1)
CREATE POLICY "Allow authenticated Select" ON imoveis FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated Select" ON ordens_servico FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated Select" ON checklists FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated Select" ON cotacoes_fornecedor FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated Select" ON relatorios_diarios FOR SELECT TO authenticated USING (true);

-- 7. Views de BI (Melhoria de Performance)
-- View para o Dashboard não precisar fazer loops pesados no JS
CREATE OR REPLACE VIEW dashboard_metrics AS
SELECT 
  (SELECT count(*) FROM ordens_servico WHERE is_sandbox = false) as total_os,
  (SELECT count(*) FROM ordens_servico WHERE status = 'finalizada' AND is_sandbox = false) as os_finalizadas,
  (SELECT count(*) FROM checklists WHERE is_sandbox = false) as total_checklists,
  (SELECT avg(progresso_fisico) FROM ordens_servico WHERE status != 'finalizada' AND is_sandbox = false) as avg_progress;
