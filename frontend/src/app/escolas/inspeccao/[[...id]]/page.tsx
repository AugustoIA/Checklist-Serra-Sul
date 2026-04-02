import SchoolDetailClient from "./SchoolDetailClient";

/**
 * 🚀 DYNAMIC INSPECTION ROUTE (SPA MODE)
 * Esta estrutura Catch-all (opcional) isolada em uma subpasta garante que qualquer ID
 * seja tratado pelo mesmo componente físico sem conflitos com a listagem principal 
 * e respeitando a configuração 'output: export'.
 */
export function generateStaticParams() {
  // Gera o ponto de entrada estático /escolas/inspeccao/index.html
  return [{ id: [] }];
}

export default function EscolaInspecaoPage() {
  return <SchoolDetailClient />;
}
