-- ==========================================
-- MIGRATION: 00003_user_profiles.sql
-- DESC: Gestão de Perfis e Permissões (RBAC)
-- ==========================================

CREATE TYPE user_role AS ENUM ('ADMIN', 'ENGENHEIRO', 'FISCAL', 'PRESTADOR');

CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  role user_role NOT NULL DEFAULT 'FISCAL',
  is_active BOOLEAN DEFAULT true,
  last_login TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Habilitar RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Políticas de Segurança
-- 1. Qualquer usuário autenticado pode ler os perfis (para ver quem é quem)
CREATE POLICY "Profiles are viewable by authenticated users" 
ON profiles FOR SELECT 
TO authenticated 
USING (true);

-- 2. Apenas ADMIN pode inserir/atualizar/deletar perfis
CREATE POLICY "Admins can manage all profiles" 
ON profiles FOR ALL 
TO authenticated 
USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() AND profiles.role = 'ADMIN'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() AND profiles.role = 'ADMIN'
  )
);

-- Trigger para atualizar o campo updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_profiles_updated_at
BEFORE UPDATE ON profiles
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- Inserir usuário inicial (Augusto) para não perder acesso
-- Nota: O ID deve ser o UUID do Auth, mas para teste local podemos usar um placeholder
-- No Supabase real, isso seria via trigger de After Auth Signup
INSERT INTO profiles (email, full_name, role)
VALUES ('augusto@example.com', 'Augusto', 'ADMIN')
ON CONFLICT (email) DO NOTHING;
