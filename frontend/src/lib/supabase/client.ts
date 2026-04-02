import { createBrowserClient } from '@supabase/ssr';

// Em um cenário final importaríamos o seu `Database` generated types
// import { Database } from '@/types/database.types'; 

/**
 * Cliente SSR Dinâmico otimizado para o lado do Browser (Client-Components, React Query Hooks, Zustand).
 * Este cliente usa a variável `NEXT_PUBLIC_*` de forma segura, pois o Supabase Row Level Security
 * bloqueia tudo que não for lícito, mesmo se a variável for lida pelo usuário maliciosa.
 */
export function createBrowserSupabaseClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
