-- ========================================================
-- MIGRATION: 00009_school_inspections.sql
-- DESC: Criação das tabelas para o Módulo de Inspeção Escolar
-- ========================================================

-- 1. Tabela Principal de Inspeção (Header)
CREATE TABLE IF NOT EXISTS school_inspections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  num_inspeccao TEXT UNIQUE NOT NULL,
  sap_id TEXT, -- Vínculo opcional com SAP
  escola_nome TEXT NOT NULL,
  data_inspecao DATE NOT NULL,
  tipo_inspecao TEXT NOT NULL CHECK (tipo_inspecao IN ('Rotina', 'Técnica', 'Urgente')),
  status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'resolvido', 'concluido')),
  fiscal_id TEXT NOT NULL, -- ID do usuário que realizou
  fiscal_nome TEXT,
  rep_nome TEXT, -- Nome do representante da escola
  signature_fiscal TEXT, -- URL da assinatura do fiscal
  signature_rep TEXT, -- URL da assinatura do representante
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Tabela de Itens/Locais Inspecionados
CREATE TABLE IF NOT EXISTS school_inspection_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inspeccao_id UUID REFERENCES school_inspections(id) ON DELETE CASCADE,
  bloco TEXT NOT NULL, -- Bloco/Setor da escola
  local TEXT NOT NULL, -- Local específico
  descricao_problema TEXT NOT NULL,
  data_limite DATE,
  fotos_antes JSONB DEFAULT '[]'::jsonb, -- Array de ISchoolEvidence {url, local, comentario}
  
  -- Campos de Resolução
  descricao_solucao TEXT,
  fotos_depois JSONB DEFAULT '[]'::jsonb,
  data_solucao DATE,
  concluido BOOLEAN DEFAULT false,
  
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Habilitar RLS
ALTER TABLE school_inspections ENABLE ROW LEVEL SECURITY;
ALTER TABLE school_inspection_items ENABLE ROW LEVEL SECURITY;

-- 4. Políticas de Acesso
CREATE POLICY "Allow authenticated read for inspections" ON school_inspections FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated insert for inspections" ON school_inspections FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Allow authenticated update for inspections" ON school_inspections FOR UPDATE TO authenticated USING (true);

CREATE POLICY "Allow authenticated read for items" ON school_inspection_items FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated insert for items" ON school_inspection_items FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Allow authenticated update for items" ON school_inspection_items FOR UPDATE TO authenticated USING (true);

-- Indices para performance
CREATE INDEX IF NOT EXISTS idx_school_inspections_num ON school_inspections(num_inspeccao);
CREATE INDEX IF NOT EXISTS idx_school_inspection_items_parent ON school_inspection_items(inspeccao_id);
