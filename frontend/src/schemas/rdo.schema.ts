import { z } from 'zod';

/**
 * Schema Zod para validação de criação de Relatório Diário de Obra.
 */
export const createRDOSchema = z.object({
  os_id: z.number({ required_error: 'Selecione uma Ordem de Serviço' }),
  data: z.string().min(1, 'Data é obrigatória'),
  clima: z.string().default('☀️ Sol'),
  condicao_solo: z.string().default('Seco'),
  efetivo_proprio: z.number().int().min(0).default(0),
  efetivo_terceiro: z.number().int().min(0).default(0),
  desvio_clima: z.boolean().default(false),
  atividades_realizadas: z.string().min(1, 'Descreva as atividades realizadas'),
  ocorrencias_obs: z.string().optional().default(''),
  responsavel_nome: z.string().min(1, 'Nome do responsável é obrigatório'),
  assinatura_url: z.string().optional(),
  assinatura_lat: z.number().optional(),
  assinatura_lng: z.number().optional(),
  is_sandbox: z.boolean().default(false),
});

export type CreateRDOInput = z.infer<typeof createRDOSchema>;
