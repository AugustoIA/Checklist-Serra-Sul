import ChecklistEditClient from './ChecklistEditClient';

export function generateStaticParams() {
  return [{ id: 'edit' }];
}

export default function EditarChecklistPage() {
  return <ChecklistEditClient />;
}
