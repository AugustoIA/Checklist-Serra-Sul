import OSEditClient from "./OSEditClient";

export function generateStaticParams() {
  return [{ id: 'edit' }];
}

export default function EditarOSPage() {
  return <OSEditClient />;
}
