-- 1. Criação da Tabela de Histórico de O.S. (Audit Trail)
-- Nota: Usamos BIGINT para os_id para compatibilidade com a tabela ordens_servico
CREATE TABLE IF NOT EXISTS os_historico (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    os_id BIGINT REFERENCES ordens_servico(id) ON DELETE CASCADE,
    data_alteracao TIMESTAMPTZ NOT NULL DEFAULT now(),
    usuario_nome TEXT NOT NULL DEFAULT 'Gestor',
    campo_alterado TEXT NOT NULL, -- Ex: 'valor', 'status', 'empresa'
    valor_antigo TEXT,
    valor_novo TEXT,
    motivo TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Índice para buscas rápidas por O.S.
CREATE INDEX IF NOT EXISTS idx_os_historico_os_id ON os_historico(os_id);

-- 3. Habilitar permissões (RLS)
ALTER TABLE os_historico ENABLE ROW LEVEL SECURITY;

-- 4. Políticas de Acesso
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Permitir tudo para usuários autenticados' AND tablename = 'os_historico') THEN
        CREATE POLICY "Permitir tudo para usuários autenticados" ON os_historico FOR ALL TO authenticated USING (true);
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Permitir leitura pública' AND tablename = 'os_historico') THEN
        CREATE POLICY "Permitir leitura pública" ON os_historico FOR SELECT TO anon USING (true);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Permitir inserção pública' AND tablename = 'os_historico') THEN
        CREATE POLICY "Permitir inserção pública" ON os_historico FOR INSERT TO anon WITH CHECK (true);
    END IF;
END $$;
