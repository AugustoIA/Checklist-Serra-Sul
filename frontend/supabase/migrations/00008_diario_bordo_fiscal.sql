-- Relatório Diário do Fiscal (Diário de Bordo)
-- Estética Enterprise - Serra Sul

CREATE TABLE IF NOT EXISTS diario_bordo_fiscal (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    fiscal_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    data DATE NOT NULL DEFAULT CURRENT_DATE,
    hora_inicio TIME,
    hora_fim TIME,
    status_atividades JSONB DEFAULT '{}'::jsonb,
    relatorio_texto TEXT,
    fotos TEXT[] DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    UNIQUE(fiscal_id, data)
);

-- Habilitar RLS
ALTER TABLE diario_bordo_fiscal ENABLE ROW LEVEL SECURITY;

-- Políticas de Segurança (Apple style security)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Fiscais podem ver seus próprios diários') THEN
        CREATE POLICY "Fiscais podem ver seus próprios diários" ON diario_bordo_fiscal
            FOR SELECT USING (auth.uid() = fiscal_id);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Fiscais podem inserir seus próprios diários') THEN
        CREATE POLICY "Fiscais podem inserir seus próprios diários" ON diario_bordo_fiscal
            FOR INSERT WITH CHECK (auth.uid() = fiscal_id);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Fiscais podem atualizar seus próprios diários') THEN
        CREATE POLICY "Fiscais podem atualizar seus próprios diários" ON diario_bordo_fiscal
            FOR UPDATE USING (auth.uid() = fiscal_id);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Admins e Engenheiros podem ver tudo') THEN
        CREATE POLICY "Admins e Engenheiros podem ver tudo" ON diario_bordo_fiscal
            FOR SELECT USING (
                EXISTS (
                    SELECT 1 FROM profiles 
                    WHERE id = auth.uid() 
                    AND role IN ('ADMIN', 'ENGENHEIRO')
                )
            );
    END IF;
END $$;
