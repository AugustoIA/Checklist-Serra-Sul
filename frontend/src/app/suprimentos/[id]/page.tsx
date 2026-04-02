import RequisicaoClient from "./RequisicaoClient";

export function generateStaticParams() {
  return [{ id: 'view' }];
}

export default function RequisicaoDetalhesPage() {
  return <RequisicaoClient />;
}
