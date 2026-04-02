-- =======================================================
-- MIGRATION: 00000_schema_init.sql (IDEMPOTENTE)
-- PROJETO: Checklist Obras - Serra Sul (Enterprise)
-- BANCO: Supabase (PostgreSQL 15+)
-- =======================================================

-- 0. DANGER ZONE: Limpeza para Recriação
DROP TABLE IF EXISTS os_checklist_answers CASCADE;
DROP TABLE IF EXISTS os_checklists CASCADE;
DROP TABLE IF EXISTS checklist_items CASCADE;
DROP TABLE IF EXISTS checklist_sections CASCADE;
DROP TABLE IF EXISTS checklist_templates CASCADE;
DROP TABLE IF EXISTS os_finalizations CASCADE;
DROP TABLE IF EXISTS service_orders CASCADE;
DROP TABLE IF EXISTS companies CASCADE;
DROP TABLE IF EXISTS properties CASCADE;

DROP TYPE IF EXISTS property_model CASCADE;
DROP TYPE IF EXISTS property_status CASCADE;
DROP TYPE IF EXISTS os_status CASCADE;
DROP TYPE IF EXISTS service_unit CASCADE;

-- 1. Criação dos Enums fortemente tipados (Mesmo padrão do Zod e TS)
CREATE TYPE property_model AS ENUM ('MILÃO', 'VERONA', 'NÁPOLES', 'NÁPOLES_PLUS', 'APARTAMENTOS', 'IMPERIAL');
CREATE TYPE property_status AS ENUM ('Pendente', 'Andamento', 'Concluído');
CREATE TYPE os_status AS ENUM ('pendente', 'andamento', 'finalizada');
CREATE TYPE service_unit AS ENUM ('un', 'm2', 'm', 'h', 'vb', 'kg', 'l');

-- 2. Tabelas Core

CREATE TABLE properties (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  block_lot TEXT NOT NULL, -- Ex: Q 29 L 32
  model property_model NOT NULL,
  status property_status NOT NULL DEFAULT 'Pendente',
  address TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE companies (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  cnpj TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE service_orders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  company_id UUID REFERENCES companies(id), -- Permitir null se não tiver mapeado no csv
  os_number TEXT NOT NULL UNIQUE,
  status os_status NOT NULL DEFAULT 'pendente',
  open_date DATE NOT NULL,
  deadline_date DATE,
  completion_date DATE,
  total_value NUMERIC(15, 2),
  
  safety_info JSONB NOT NULL DEFAULT '{"required_epis": [], "height_work": []}'::jsonb,
  scope_description TEXT NOT NULL,
  verification_data JSONB DEFAULT '{}'::jsonb,
  
  technical_observations TEXT,
  executors_names TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ==========================================
-- TABELA COMPLEMENTAR: FINALIZAÇÕES DE OS 
-- ==========================================
CREATE TABLE os_finalizations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  os_id UUID REFERENCES service_orders(id) ON DELETE CASCADE,
  os_number_legacy TEXT, 
  finalization_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  responsible_name TEXT,
  signature_url TEXT,
  notes TEXT,
  metadata JSONB DEFAULT '{}'::jsonb, 
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Tabelas de Checklist Dinâmico

CREATE TABLE checklist_templates (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE checklist_sections (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  template_id UUID NOT NULL REFERENCES checklist_templates(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  icon TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE checklist_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  section_id UUID NOT NULL REFERENCES checklist_sections(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  has_qty BOOLEAN NOT NULL DEFAULT false,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE os_checklists (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  os_id UUID NOT NULL REFERENCES service_orders(id) ON DELETE CASCADE,
  template_id UUID REFERENCES checklist_templates(id),
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ
);

CREATE TABLE os_checklist_answers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  os_checklist_id UUID NOT NULL REFERENCES os_checklists(id) ON DELETE CASCADE,
  item_id UUID NOT NULL REFERENCES checklist_items(id),
  is_checked BOOLEAN NOT NULL DEFAULT false,
  quantity NUMERIC(10, 2),
  notes TEXT,
  photo_url TEXT, -- Link para o Supabase Storage Bucket
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Row Level Security Suprema (Liberação do ETL e Read)
ALTER TABLE properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE os_finalizations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin MIGRATION ALL" ON properties FOR ALL USING (true);
CREATE POLICY "Admin MIGRATION ALL" ON companies FOR ALL USING (true);
CREATE POLICY "Admin MIGRATION ALL" ON service_orders FOR ALL USING (true);
CREATE POLICY "Admin MIGRATION ALL" ON os_finalizations FOR ALL USING (true);
