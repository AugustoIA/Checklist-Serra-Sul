import { StateCreator } from 'zustand';

export interface SyncState {
  isOfflineMode: boolean;
  pendingMutationQueue: string[]; // IDs de OS/Checklists pendentes para subir
  setOfflineMode: (isOffline: boolean) => void;
  addToPendingQueue: (id: string) => void;
  removeFromPendingQueue: (id: string) => void;
  clearPendingQueue: () => void;
}

export const createSyncSlice: StateCreator<SyncState, [], [], SyncState> = (set) => ({
  isOfflineMode: false,
  pendingMutationQueue: [],
  setOfflineMode: (isOffline) => set({ isOfflineMode: isOffline }),
  addToPendingQueue: (id) => set((state) => ({
    // Evitar arrays sujos
    pendingMutationQueue: state.pendingMutationQueue.includes(id) 
      ? state.pendingMutationQueue 
      : [...state.pendingMutationQueue, id]
  })),
  removeFromPendingQueue: (id) => set((state) => ({
    pendingMutationQueue: state.pendingMutationQueue.filter(existingId => existingId !== id)
  })),
  clearPendingQueue: () => set({ pendingMutationQueue: [] }),
});
