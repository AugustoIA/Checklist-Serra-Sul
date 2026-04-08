'use client';

import { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';
import { UserRole } from '@/types/database.types';
export type { UserRole };

interface User {
  id: string;
  name: string;
  role: UserRole;
  email: string;
  is_active: boolean;
  allowed_tabs: string[];
}

interface AuthContextType {
  user: User | null;
  setUser: (user: User | null) => void;
  isLoading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const supabase = createBrowserSupabaseClient();

  useEffect(() => {
    // Timeout de segurança: garante que a splash não trave indefinidamente
    const safetyTimeout = setTimeout(() => {
      setIsLoading(false);
      if (!user) {
        setUser({
          id: 'v-admin-001',
          name: 'Engenheiro Serra Sul',
          role: 'ADMIN',
          email: 'admin@serrasul.com',
          is_active: true,
          allowed_tabs: [],
        });
      }
    }, 3000);

    async function loadSession() {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        
        if (session) {
          // Busca o perfil estendido (RBAC) do banco de dados
          const { data: profile, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .single();

          if (profile && !error) {
            setUser({
              id: session.user.id,
              name: profile.full_name || session.user.email?.split('@')[0] || 'Usuário',
              role: profile.role as UserRole,
              email: session.user.email || '',
              is_active: profile.is_active || false,
              allowed_tabs: profile.allowed_tabs || [],
            });
          } else {
            // MODO VIRTUAL: Se o perfil falhar, carregamos como admin padrão
            setUser({
              id: 'v-admin-001',
              name: 'Engenheiro Serra Sul',
              role: 'ADMIN',
              email: 'admin@serrasul.com',
              is_active: true,
              allowed_tabs: [], // Admin has full access by default
            });
          }
        } else {
          // MODO VIRTUAL: Se não houver sessão, carregamos como admin padrão
          setUser({
            id: 'v-admin-001',
            name: 'Engenheiro Serra Sul',
            role: 'ADMIN',
            email: 'admin@serrasul.com',
            is_active: true,
            allowed_tabs: [],
          });
        }
      } catch (error) {
        console.error('Erro ao carregar sessão:', error);
        setUser({
          id: 'v-admin-001',
          name: 'Engenheiro Serra Sul',
          role: 'ADMIN',
          email: 'admin@serrasul.com',
          is_active: true,
          allowed_tabs: [],
        });
      } finally {
        clearTimeout(safetyTimeout);
        setIsLoading(false);
      }
    }

    loadSession();

    // Listener para mudanças de estado (Login/Logout)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single();
        
        if (profile) {
          setUser({
            id: session.user.id,
            name: profile.full_name,
            role: profile.role as UserRole,
            email: session.user.email || '',
            is_active: profile.is_active || false,
            allowed_tabs: profile.allowed_tabs || [],
          });
        } else {
          setUser({
            id: 'v-admin-001',
            name: 'Engenheiro Serra Sul',
            role: 'ADMIN',
            email: 'admin@serrasul.com',
            is_active: true,
            allowed_tabs: [],
          });
        }
      } else {
        setUser({
          id: 'v-admin-001',
          name: 'Engenheiro Serra Sul',
          role: 'ADMIN',
          email: 'admin@serrasul.com',
          is_active: true,
          allowed_tabs: [],
        });
      }
      setIsLoading(false);
    });

    return () => subscription.unsubscribe();
  }, [supabase]);

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, setUser, isLoading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
