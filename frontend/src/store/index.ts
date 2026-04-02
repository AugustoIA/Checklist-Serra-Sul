import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { createSelectors } from './utils/createSelectors';
import { UIState, createUISlice } from './slices/uiSlice';
import { SyncState, createSyncSlice } from './slices/syncSlice';

// Interface global aglomera as fatias
export interface RootState extends UIState, SyncState {}

const useStoreBase = create<RootState>()(
  persist(
    (...args) => ({
      ...createUISlice(...args),
      ...createSyncSlice(...args),
    }),
    {
      name: 'checklist-enterprise-storage',
      // No lado do Next.js Cliente, garantimos que o window existe
      storage: createJSONStorage(() => typeof window !== 'undefined' ? localStorage : null as any),
      partialize: (state) => ({ 
        theme: state.theme,
        isSidebarOpen: state.isSidebarOpen,
        pendingMutationQueue: state.pendingMutationQueue,
      }),
    }
  )
);

// O hook exposto ao restante da aplicação é embrulhado com gerador de Proxy (Atomic Selectors)
// Para usar o tema: const theme = useAppStore.use.theme() (Zero Render de dependência!)
export const useAppStore = createSelectors(useStoreBase);
