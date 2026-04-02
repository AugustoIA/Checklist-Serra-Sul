'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';

interface SandboxContextType {
  isSandbox: boolean;
  toggleSandbox: () => void;
}

const SandboxContext = createContext<SandboxContextType | undefined>(undefined);

export function SandboxProvider({ children }: { children: React.ReactNode }) {
  const [isSandbox, setIsSandbox] = useState(false);

  useEffect(() => {
    // Carregar estado salvo apenas no cliente após montagem
    const saved = localStorage.getItem('serra_sul_sandbox');
    if (saved === 'true') setIsSandbox(true);
  }, []);

  const toggleSandbox = () => {
    const newState = !isSandbox;
    setIsSandbox(newState);
    localStorage.setItem('serra_sul_sandbox', String(newState));
  };

  return (
    <SandboxContext.Provider value={{ isSandbox, toggleSandbox }}>
      {children}
    </SandboxContext.Provider>
  );
}

export function useSandbox() {
  const context = useContext(SandboxContext);
  if (context === undefined) {
    throw new Error('useSandbox must be used within a SandboxProvider');
  }
  return context;
}
