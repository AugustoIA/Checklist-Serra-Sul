
const { createClient } = require('@supabase/supabase-js');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '.env.local') });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function runSQL() {
  const sql = `
    CREATE TABLE IF NOT EXISTS diario_bordo_fiscal (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        fiscal_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
        data DATE NOT NULL DEFAULT CURRENT_DATE,
        ora_inicio TIME,
        ora_fim TIME,
        status_atividades JSONB DEFAULT '{}'::jsonb,
        relatorio_texto TEXT,
        fotos TEXT[] DEFAULT '{}',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
        UNIQUE(fiscal_id, data)
    );

    ALTER TABLE diario_bordo_fiscal ENABLE ROW LEVEL SECURITY;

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
  `;

  const { error } = await supabase.rpc('run_sql', { sql });
  
  if (error) {
    // If run_sql is not available, we can't easily run raw SQL from the client.
    // However, Supabase sometimes provides a way or I can try to use a migration-like approach if I had the CLI.
    // In this environment, I'll try to use a direct query if possible, or else I'll have to assume the user can run it.
    // Wait, I can try to use a more "native" way if available.
    console.error('Error running SQL via RPC:', error);
    
    // Fallback: Just try to describe what to do or try another method.
    // Usually, the RPC 'run_sql' needs to be manually enabled in Supabase.
  } else {
    console.log('SQL executed successfully');
  }
}

runSQL();
