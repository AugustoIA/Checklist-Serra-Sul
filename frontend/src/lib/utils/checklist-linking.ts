/**
 * Lógica centralizada para determinar se um checklist está vinculado a uma OS.
 * Antes, esta mesma lógica existia duplicada em:
 *   - os.actions.ts > fetchPendingChecklists()
 *   - dashboard.actions.ts > fetchDashboardStats()
 * 
 * Agora é um helper puro, testável e reutilizável.
 */

import { parseServiceItems } from './parse-items';

export interface ChecklistLinkContext {
  /** Números de checklist vinculados (ex: "CL2026001") */
  linkedNumbers: Set<string>;
  /** IDs de checklist vinculados */
  linkedIds: Set<string>;
  /** Endereços/complementos vinculados */
  linkedAddresses: Set<string>;
}

/**
 * Constrói o contexto de vinculação a partir dos dados brutos das OSs.
 * Aceita o array de OSs como vem do Supabase.
 */
export function buildLinkContext(osRows: any[]): ChecklistLinkContext {
  const linkedNumbers = new Set<string>();
  const linkedIds = new Set<string>();
  const linkedAddresses = new Set<string>();

  (osRows || []).forEach(os => {
    // A. Itens de Serviço (JSON) — checklistNum dentro de cada item
    const items = parseServiceItems(os.itens_servico);
    items.forEach(item => {
      if (item.checklistNum) linkedNumbers.add(item.checklistNum);
    });

    // B. Campo checklist_vinculado (CSV de IDs ou Números)
    if (os.checklist_vinculado) {
      const parts = os.checklist_vinculado
        .split(',')
        .map((s: string) => s.trim())
        .filter(Boolean);
      parts.forEach((p: string) => {
        linkedIds.add(p);
        linkedNumbers.add(p);
      });
    }

    // C. Endereços diretos
    if (os.complemento) linkedAddresses.add(os.complemento);
    if (os.escopo) linkedAddresses.add(os.escopo);

    // D. Rateio de imóveis
    if (Array.isArray(os.rateio_imoveis)) {
      os.rateio_imoveis.forEach((r: any) => {
        if (r.complemento) linkedAddresses.add(r.complemento);
      });
    }
  });

  return { linkedNumbers, linkedIds, linkedAddresses };
}

/**
 * Verifica se um checklist individual está vinculado a alguma OS.
 */
export function isChecklistLinked(
  checklist: { id?: string | number; num_checklist?: string; complemento?: string },
  ctx: ChecklistLinkContext
): boolean {
  const ckId = checklist.id?.toString() || '';
  const ckNum = checklist.num_checklist || '';
  const ckAddr = checklist.complemento || '';

  // 1. Vinculado por número do checklist
  if (ckNum && ctx.linkedNumbers.has(ckNum)) return true;

  // 2. Vinculado por ID
  if (ckId && (ctx.linkedIds.has(ckId) || ctx.linkedIds.has(`CK-${ckId}`))) return true;

  // 3. Vinculado por endereço
  if (ckAddr) {
    const hasAddressMatch = Array.from(ctx.linkedAddresses).some(la =>
      la === ckAddr ||
      la.includes(`[${ckAddr}]`) ||
      (la.includes(ckAddr) && la.length > 50)
    );
    if (hasAddressMatch) return true;
  }

  return false;
}
