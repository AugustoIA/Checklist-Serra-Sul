-- ========================================================
-- MIGRATION: 00004_fix_schema_alignment.sql
-- DESC: Alinha o banco de dados com as rotas/ações atuais
--       e implementa automação de perfis (Auth Triggers)
-- ========================================================

-- 1. Renomeação de Tabelas para alinhar com o código atual
ALTER TABLE IF EXISTS properties RENAME TO imoveis;
ALTER TABLE IF EXISTS service_orders RENAME TO ordens_servico;
ALTER TABLE IF EXISTS os_checklists RENAME TO checklists;

-- 2. Garantir que Perfis sejam vinculados ao Auth do Supabase
-- Modifica a tabela profiles para aceitar o UUID do auth do Supabase
ALTER TABLE profiles 
DROP CONSTRAINT IF EXISTS profiles_id_key,
ALTER COLUMN id SET DEFAULT NULL; -- O ID vira o UID do Auth

-- 3. Trigger robusto para criação automática de Perfil
-- Toda vez que um usuário se cadastra no Auth, criamos um perfil no Public
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    new.id, 
    new.email, 
    COALESCE(new.raw_user_meta_data->>'full_name', 'Novo Usuário'), 
    'FISCAL' -- Role padrão
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 4. Melhoria de RLS (Para Produção)
ALTER TABLE imoveis ENABLE ROW LEVEL SECURITY;
ALTER TABLE ordens_servico ENABLE ROW LEVEL SECURITY;

-- Exemplo de política: Apenas logados podem ler
DROP POLICY IF EXISTS "Authenticated users can read imoveis" ON imoveis;
CREATE POLICY "Authenticated users can read imoveis" 
ON imoveis FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Authenticated users can read ordens" ON ordens_servico;
CREATE POLICY "Authenticated users can read ordens" 
ON ordens_servico FOR SELECT TO authenticated USING (true);

-- 5. Índices Genéricos para Performance
CREATE INDEX IF NOT EXISTS idx_imoveis_block_lot ON imoveis(block_lot);
CREATE INDEX IF NOT EXISTS idx_os_number ON ordens_servico(os_number);
