import { z } from 'zod';

export const checklistSchema = z.object({
  num_checklist: z.string().min(1, "Número do checklist é obrigatório"),
  data_registro: z.string().optional(),
  complemento: z.string().min(1, "Localização é obrigatória"),
  modelo: z.string().optional(),
  tipo_escopo: z.string().optional(),
  data_inspecao: z.string().optional(),
  tipo_relatorio_fotos: z.string().optional(),
  itens_json: z.record(z.any()).default({}),
  fotos_json: z.record(z.any()).default({}),
  observacoes: z.string().optional(),
  fiscal: z.string().optional(),
});

export type ChecklistInput = z.infer<typeof checklistSchema>;
