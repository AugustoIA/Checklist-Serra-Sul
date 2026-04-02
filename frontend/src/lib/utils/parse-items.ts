/**
 * Helper tipado para parsing seguro de itens_servico (JSON armazenado no Supabase).
 * Centraliza a lógica que antes era repetida em 5+ arquivos.
 */

export interface ServiceItem {
  descricao: string;
  quantidade: number | string;
  unidade: string;
  valor_unitario?: number | string;
  concluido: boolean;
  checklistNum?: string;
  propertyName?: string;
  responsavel?: string;
}

/**
 * Parse seguro de itens_servico, aceita JSON string ou array.
 * Nunca lança exceção — retorna array vazio em caso de falha.
 */
export function parseServiceItems(raw: unknown): ServiceItem[] {
  if (Array.isArray(raw)) return raw as ServiceItem[];

  if (typeof raw === 'string' && raw.length > 2) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as ServiceItem[];
    } catch {
      // Silencioso — retorna vazio
    }
  }

  return [];
}

/**
 * Calcula o progresso físico a partir dos itens de serviço.
 * Retorna percentual inteiro (0-100).
 */
export function calculatePhysicalProgress(items: ServiceItem[]): number {
  if (items.length === 0) return 0;
  const completed = items.filter(i => i.concluido).length;
  return Math.round((completed / items.length) * 100);
}

/**
 * Parse seguro de valor monetário brasileiro (R$ 67.094,12 → 67094.12)
 */
export function parseMoney(val: unknown): number {
  if (!val) return 0;
  if (typeof val === 'number') return val;
  
  let str = val.toString().trim();
  // Remove prefixo R$
  str = str.replace(/^R\$\s*/, '');
  
  if (str.includes(',')) {
    // Formato Brasileiro: 67.094,12 -> 67094.12
    return parseFloat(str.replace(/\./g, '').replace(',', '.')) || 0;
  }
  return parseFloat(str) || 0;
}
