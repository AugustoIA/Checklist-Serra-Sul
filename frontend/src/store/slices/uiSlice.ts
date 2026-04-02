import { StateCreator } from 'zustand';

export interface UIState {
  theme: 'light' | 'dark';
  isSidebarOpen: boolean;
  activeContext: {
    propertyId: string | null;
    osId: string | null;
  };
  setTheme: (theme: 'light' | 'dark') => void;
  toggleSidebar: () => void;
  setActiveContext: (propertyId?: string | null, osId?: string | null) => void;
  resetUI: () => void;
}

export const createUISlice: StateCreator<UIState, [], [], UIState> = (set) => ({
  theme: 'light',
  isSidebarOpen: true,
  activeContext: { propertyId: null, osId: null },
  setTheme: (theme) => set({ theme }),
  toggleSidebar: () => set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),
  setActiveContext: (propertyId, osId) => set((state) => ({
    activeContext: {
      propertyId: propertyId !== undefined ? propertyId : state.activeContext.propertyId,
      osId: osId !== undefined ? osId : state.activeContext.osId,
    }
  })),
  resetUI: () => set({ activeContext: { propertyId: null, osId: null } }),
});
