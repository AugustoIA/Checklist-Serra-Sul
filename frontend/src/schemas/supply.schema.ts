import { z } from 'zod';

/**
 * Schema Zod para validação de criação de Requisição de Material.
 */
export const createRequisicaoSchema = z.object({
  os_id: z.union([z.number(), z.null()]).optional(),
  imovel_destino: z.string().optional(),
  solicitante: z.string().min(1, 'Nome do solicitante é obrigatório'),
  urgencia: z.enum(['ALTA', 'MÉDIA', 'BAIXA']).default('MÉDIA'),
  observacoes: z.string().optional(),
});

export const requisicaoItemSchema = z.object({
  descricao: z.string().min(1, 'Descrição do item é obrigatória'),
  quantidade: z.number().positive('Quantidade deve ser positiva'),
  unidade: z.string().min(1, 'Unidade é obrigatória').default('un'),
  aplicacao: z.string().optional(),
});

export const createCotacaoSchema = z.object({
  requisicao_id: z.string().uuid('ID de requisição inválido'),
  fornecedor_nome: z.string().min(1, 'Nome do fornecedor é obrigatório'),
  valor_total: z.number().positive('Valor deve ser positivo'),
  prazo_entrega_dias: z.number().int().positive('Prazo deve ser positivo'),
  condicao_pagamento: z.string().min(1, 'Condição de pagamento é obrigatória'),
  comprador_nome: z.string().min(1, 'Nome do comprador é obrigatório'),
});

export type CreateRequisicaoInput = z.infer<typeof createRequisicaoSchema>;
export type RequisicaoItemInput = z.infer<typeof requisicaoItemSchema>;
export type CreateCotacaoInput = z.infer<typeof createCotacaoSchema>;
