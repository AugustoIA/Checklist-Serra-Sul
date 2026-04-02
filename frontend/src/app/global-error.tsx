'use client'; // Global Error Boundary Next14

import { ErrorFallback } from '@/components/ui/ErrorFallback';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="pt-BR">
      <body className="antialiased font-sans">
        <ErrorFallback error={error} reset={reset} isGlobal={true} />
      </body>
    </html>
  );
}
