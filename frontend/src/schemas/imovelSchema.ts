import { z } from 'zod';

export const imovelSchema = z.object({
  id: z.string().uuid().optional(),
  complemento: z.string().min(1, 'Identificação é obrigatória'), // Ex: Casa 01
  endereco: z.string().min(1, 'Endereço é obrigatório'),
  bairro: z.string().min(1, 'Bairro é obrigatório'),
  modelo: z.enum(['CASA AMEC', 'IMPERIAL', 'FLAT', 'APARTAMENTO']),
  status: z.string().default('AGUARDANDO'),
  ocupacao: z.enum(['OCUPADO', 'VAGO']).default('VAGO'),
  created_at: z.string().optional(),
});

export type ImovelInput = z.infer<typeof imovelSchema>;
