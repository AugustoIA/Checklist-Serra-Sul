import { z } from 'zod';

export const osSchema = z.object({
  numero_os: z.string().min(1, "Número da OS é obrigatório"),
  data_abertura: z.string().min(1, "Data de abertura é obrigatória"),
  data_conclusao: z.string().optional().nullable(),
  status: z.enum(['pendente', 'andamento', 'finalizada', 'cancelada']).default('pendente'),
  complemento: z.array(z.string()).min(1, "Pelo menos uma localização é obrigatória"),
  modelo: z.string().optional(),
  tipo_escopo: z.string().optional(),
  escopo: z.string().optional(),
  empresa: z.string().min(1, "Empresa executora é obrigatória"),
  valor: z.string().optional(),
  rateio_imoveis: z.array(z.object({
    complemento: z.string(),
    tipo_escopo: z.string().optional(),
    valor: z.string().optional()
  })).optional(),
  itens_servico: z.array(z.object({
    descricao: z.string(),
    quantidade: z.union([z.string(), z.number()]).optional(),
    unidade: z.string().optional(),
    responsavel: z.string().optional(),
    concluido: z.boolean().default(false),
    propertyId: z.string().optional(),
    checklistNum: z.string().optional(),
    propertyName: z.string().optional(),
    valor_unitario: z.string().optional()
  })).default([]),
  assinatura_solicitante: z.string().optional().nullable(),
  nome_solicitante: z.string().optional(),
  assinatura_executante: z.string().optional().nullable(),
  nome_executante: z.string().optional(),
  prazo_estimado: z.string().optional(),
  epis_necessarios: z.string().optional(),
  trabalho_altura: z.string().optional(),
  obs_seguranca: z.string().optional(),
  executado_conforme: z.string().optional().nullable(),
  planejamento_ok: z.string().optional().nullable(),
  limpeza_5s: z.string().optional().nullable(),
  checklist_vinculado: z.string().optional(),
  motivo_edicao: z.string().optional(),
});

export type OSInput = z.infer<typeof osSchema>;
