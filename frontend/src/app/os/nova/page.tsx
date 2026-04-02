'use client';
import { OSForm } from '@/components/forms/OSForm';
import { OSFormValues } from '@/schemas/osSchema';
import { useRouter } from 'next/navigation';

export default function NovaOSPage() {
  const router = useRouter();

  const handleOSSubmit = async (data: OSFormValues) => {
    // 💡 Simulação do payload cruzando com a Server Action real no futuro
    console.log('Dados interceptados via Zod Payload:', data);
    
    // Feedback estrito UX
    alert('✅ OS Validada com Sucesso pela camada Zod!\n\nPayload Gerado:\n' + JSON.stringify(data, null, 2));
    
    // Após a Mutação (Insert no Supabase), redirecionaríamos para Iniciar o Checklist Ativo:
    // router.push('/checklists/novo?os_id=' + res.id);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pt-2 animate-in fade-in duration-500">
      <nav className="text-sm font-medium text-slate-500 flex items-center gap-2 mb-6">
        <span className="hover:text-brand-green cursor-pointer transition-colors" onClick={() => router.push('/dashboard')}>Dashboard</span>
        <span>/</span>
        <span className="text-slate-800">Emitir Ordem de Serviço</span>
      </nav>
      
      <div className="bg-brand-gold/10 border border-brand-gold/30 p-4 rounded-lg flex gap-3 text-sm text-yellow-800 mb-6 shadow-sm">
        <div className="w-5 h-5 bg-brand-gold rounded-full flex items-center justify-center text-white font-bold flex-shrink-0">i</div>
        <p>O Formulário mapeará a OS atrelando-a ao Modêlo do Imóvel para então gerar os Checklists adequados (Telhado, Banheiros, Externo).</p>
      </div>

      <OSForm onSubmit={handleOSSubmit} />
    </div>
  );
}
