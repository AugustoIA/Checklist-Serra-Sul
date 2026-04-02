import { redirect } from 'next/navigation';

export default function Home() {
  // A raiz do projeto joga o usuário direto para o Dashboard.
  // Em uma infraestrutura de produção aqui checaríamos o cookie/session do Supabase Auth.
  redirect('/dashboard');
}
