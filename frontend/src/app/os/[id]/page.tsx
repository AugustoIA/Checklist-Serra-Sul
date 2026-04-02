import OSDetailClient from "./OSDetailClient";

export function generateStaticParams() {
  return [{ id: 'view' }];
}

export default function OSDetailPage() {
  return <OSDetailClient />;
}
