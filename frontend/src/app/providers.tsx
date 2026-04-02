'use client';

import { QueryClient } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { useState } from 'react';
import { AuthProvider } from '@/hooks/useAuth';
import { SandboxProvider } from '@/context/SandboxContext';
import { get, set, del } from 'idb-keyval';
import type { PersistedClient, Persister } from '@tanstack/react-query-persist-client';
import { Toaster } from 'sonner';

const idbValidKey = 'checklist-obras-cache';

const createIDBPersister = (): Persister => ({
  persistClient: async (client: PersistedClient) => {
    try {
      await set(idbValidKey, client);
    } catch (e: any) {
      // Silenciar erro se for falha interna do navegador (comum em modos privados ou instâncias múltiplas)
      if (e?.name === 'UnknownError' || e?.message?.includes('Internal error')) {
        return;
      }
      console.error('Error persisting client to idb-keyval', e);
    }
  },
  restoreClient: async () => {
    try {
      return await get<PersistedClient>(idbValidKey);
    } catch (e: any) {
      if (e?.name === 'UnknownError' || e?.message?.includes('Internal error')) {
        return undefined;
      }
      console.error('Error restoring client from idb-keyval', e);
      return undefined;
    }
  },
  removeClient: async () => {
    try {
      await del(idbValidKey);
    } catch (e) {
      console.error('Error removing client from idb-keyval', e);
    }
  },
});

const noopPersister: Persister = {
  persistClient: async () => undefined,
  restoreClient: async () => undefined,
  removeClient: async () => undefined,
};

// Next.js SSR safe persister
const persister = typeof window !== 'undefined' ? createIDBPersister() : noopPersister;

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        gcTime: 1000 * 60 * 60 * 24 * 7, // 7 days storage in IndexedDB
        staleTime: 1000 * 60 * 5, // 5 mins before fetching again on background
        refetchOnWindowFocus: true, // Auto refetch on background focus returning
      },
    },
  }));
  
  return (
    <PersistQueryClientProvider 
      client={queryClient}
      persistOptions={{ persister }}
    >
      <SandboxProvider>
        <AuthProvider>
          {children}
          <Toaster position="bottom-right" richColors theme="light" closeButton />
        </AuthProvider>
      </SandboxProvider>
    </PersistQueryClientProvider>
  );
}
