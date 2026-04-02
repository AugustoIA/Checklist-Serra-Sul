import { z } from 'zod';

/**
 * Schema Zod para validação de criação de Ordem de Serviço.
 * Garante integridade dos dados ANTES de chegarem ao Supabase.
 */
export const createOSSchema = z.object({
  numero_os: z.string().min(1, 'Número da OS é obrigatório'),
  empresa: z.string().min(1, 'Empresa é obrigatória'),
  complemento: z.union([z.string(), z.array(z.string())]).optional(),
  status: z.enum(['pendente', 'andamento', 'finalizada']).default('pendente'),
  valor: z.union([z.number(), z.string()]).optional(),
  prazo_estimado: z.string().nullable().optional(),
  data_abertura: z.string().optional(),
  escopo: z.string().optional(),
  tipo_escopo: z.string().optional(),
  epis_necessarios: z.string().optional(),
  trabalho_altura: z.string().optional(),
  obs_seguranca: z.string().optional(),
  itens_servico: z.any().optional(), // JSON complexo — validado separadamente
  rateio_imoveis: z.any().optional(),
  checklist_vinculado: z.string().optional(),
  nome_solicitante: z.string().optional(),
  nome_executante: z.string().optional(),
  is_sandbox: z.boolean().default(false),
});

export const updateOSSchema = createOSSchema.partial().extend({
  progresso_fisico: z.number().min(0).max(100).optional(),
  assinatura_solicitante: z.string().optional(),
  assinatura_executante: z.string().optional(),
});

export type CreateOSInput = z.infer<typeof createOSSchema>;
export type UpdateOSInput = z.infer<typeof updateOSSchema>;
