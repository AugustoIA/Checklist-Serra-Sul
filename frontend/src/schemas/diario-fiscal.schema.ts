import { z } from 'zod';

export const diarioFiscalSchema = z.object({
  id: z.string().uuid().optional(),
  fiscal_id: z.string().uuid(),
  data: z.string(), // YYYY-MM-DD
  hora_inicio: z.string().nullable().optional(),
  hora_fim: z.string().nullable().optional(),
  status_atividades: z.record(z.boolean()).default({
    fmds: false,
    inspecao: false,
    planejamento: false,
    verif_materiais: false,
    verif_mao_obra: false,
    verif_equipamentos: false,
    prog_amanha: false,
    info_cliente: false,
    analise_projeto: false,
    apoio_operacao: false,
    aprovacao_rdo: false,
    visita_orcamento: false,
  }),
  relatorio_texto: z.string().optional().default(''),
  fotos: z.array(z.string()).max(4).default([]),
});

export type DiarioFiscal = z.infer<typeof diarioFiscalSchema>;
