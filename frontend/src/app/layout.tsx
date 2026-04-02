import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { LayoutShell } from '@/components/layout/LayoutShell';
import { Providers } from './providers';

// A fonte Inter injetada nativamente e propagada pro Tailwind via variável de CSS
const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: 'Checklist Serra Sul | Gestão de Obras',
  description: 'Sistema oficial de inspeção e gestão de obras Serra Sul - Padrão Vale S.A.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body className={`${inter.variable} font-sans bg-slate-50 text-slate-800 antialiased`}>
        <Providers>
          <LayoutShell>
            {children}
          </LayoutShell>
        </Providers>
      </body>
    </html>
  );
}
