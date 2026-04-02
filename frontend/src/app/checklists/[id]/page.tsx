import ChecklistDetailClient from "./ChecklistDetailClient";

export function generateStaticParams() {
  return [{ id: 'view' }];
}

export default function ChecklistDetailPage() {
  return <ChecklistDetailClient />;
}
