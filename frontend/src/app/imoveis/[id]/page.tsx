import ImovelDetailClient from "./ImovelDetailClient";

export function generateStaticParams() {
  return [{ id: 'view' }];
}

export default function ImovelDetailPage() {
  return <ImovelDetailClient />;
}
