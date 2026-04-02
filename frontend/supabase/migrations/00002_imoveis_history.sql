-- 1. Tabela de Histórico de Imóvel (Identidade do Imóvel)
CREATE TABLE IF NOT EXISTS imoveis_historico (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    imovel_id UUID REFERENCES imoveis(id) ON DELETE CASCADE,
    data_evento TIMESTAMPTZ NOT NULL DEFAULT now(),
    usuario_nome TEXT NOT NULL DEFAULT 'Gestor',
    tipo_evento TEXT NOT NULL, -- 'status', 'ocupacao', 'reforma', 'comentario'
    valor_antigo TEXT,
    valor_novo TEXT,
    descricao TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Índice para buscas rápidas
CREATE INDEX IF NOT EXISTS idx_imoveis_historico_imovel_id ON imoveis_historico(imovel_id);

-- 3. Habilitar RLS
ALTER TABLE imoveis_historico ENABLE ROW LEVEL SECURITY;

-- 4. Políticas
CREATE POLICY "Permitir tudo para autenticados" ON imoveis_historico FOR ALL TO authenticated USING (true);
CREATE POLICY "Leitura pública" ON imoveis_historico FOR SELECT TO anon USING (true);
CREATE POLICY "Inserção pública" ON imoveis_historico FOR INSERT TO anon WITH CHECK (true);
