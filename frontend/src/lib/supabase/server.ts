import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { cookies } from 'next/headers';

// Em um cenário final importaríamos o seu `Database` generated types
// import { Database } from '@/types/database.types';

/**
 * Cliente Sever-Side rigoroso para Server Actions e API Routes.
 * Protegido contra vazamento de tokens, usa Next.js Cookies API para ler e renovar sessoes JWT 
 * via RLS do Supabase nativamente. Não expõe o Banco de Dados para a aba Network do navegador.
 */
export function createSupabaseServerClient() {
  const cookieStore = cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          try {
            cookieStore.set({ name, value, ...options });
          } catch (error) {
            // Este catch absorve erros que acontecem caso a Server Action chame `set` de um server component
            // que já iniciou o streaming da renderização.
          }
        },
        remove(name: string, options: CookieOptions) {
          try {
            cookieStore.set({ name, value: '', ...options });
          } catch (error) {
            // Error handling block
          }
        },
      },
    }
  );
}
