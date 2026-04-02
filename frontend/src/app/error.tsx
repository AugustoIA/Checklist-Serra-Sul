'use client'; // Error boundaries precisam rodar no Client Components

import { useEffect } from 'react';
import { ErrorFallback } from '@/components/ui/ErrorFallback';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Escudo acionado
    console.error('Um erro foi interceptado pela Matrix Local:', error);
  }, [error]);

  return (
    <div className="w-full flex-1 p-6">
      {/* Aqui invocamos nosso escudo visual */}
      <ErrorFallback error={error} reset={reset} isGlobal={false} />
    </div>
  );
}
