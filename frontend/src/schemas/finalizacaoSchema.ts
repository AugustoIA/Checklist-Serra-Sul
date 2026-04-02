import { z } from 'zod';

export const photoSchema = z.object({
  id: z.string().optional(),
  data: z.string(), // base64 image
  local: z.string().optional(), // caption
});

export const finalizacaoSchema = z.object({
  os_id: z.string().min(1, 'Selecione uma O.S.'),
  numero_os: z.string().min(1),
  site: z.string().default('Serra Sul'),
  localidade: z.string().min(1, 'Localidade é obrigatória'),
  nome_obra: z.string().min(1, 'Nome da obra é obrigatório'),
  cliente: z.string().default('Vanessa Porto'),
  empresa: z.string().min(1, 'Empresa é obrigatória'),
  data_inicio: z.string().min(1),
  data_termino: z.string().min(1, 'Data de término é obrigatória'),
  escopo: z.string().min(1),
  acessibilidade: z.boolean().default(false),
  guia_arquitetura: z.boolean().default(false),
  sem_incidentes: z.boolean().default(false),
  observacoes: z.string().optional(),
  hh_total: z.number().default(0),
  photos: z.array(photoSchema).default([]),
  assinatura_contratada: z.string().nullable(),
  assinatura_fiscal: z.string().nullable(),
  nome_contratada: z.string().min(1, 'Nome do responsável da contratada é obrigatório'),
  nome_fiscal: z.string().min(1, 'Nome do fiscal é obrigatório'),
});

export type FinalizacaoInput = z.infer<typeof finalizacaoSchema>;
