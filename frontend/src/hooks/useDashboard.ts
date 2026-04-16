import { useQuery } from '@tanstack/react-query';
import { fetchDashboardStats } from '@/app/actions/dashboard.actions';

interface PropertyStat {
  total: number;
  ocupacao: number;
  aguardando: number;
  reforma: number;
  juridico: number;
}

interface DashboardStats {
  totalOS: number;
  finalizadas: number;
  pendentes: number;
  andamento: number;
  checklists: {
    hoje: number;
    total: number;
    semOS: number;
  };
  recentChecklists: Array<{
    id: string | number;
    num_checklist: string;
    complemento: string;
    data_inspecao: string;
    fiscal: string;
    isLinked: boolean;
  }>;
  sCurveData: Array<{ name: string; previsto: number; valorAcumulado: number }>;
  scopeDistribution: Array<{ name: string; value: number }>;
  imoveis: Record<string, PropertyStat>;
  conversionFlow: {
    total: number;
    vinculados: number;
    pendentes: number;
  };
  financialComparison: Array<{ name: string; planejado: number; realizado: number }>;
  pipelineStats: {
    vistorias: number;
    agendadas: number;
    emObra: number;
    entregues: number;
  };
  criticalAlerts: {
    atrasos: number;
    orcamentoEstourado: number;
    climaDelay: number;
  };
  performanceData: {
    avgDays: number;
    items: Array<{
      id: string;
      numero_os: string;
      imovel: string;
      dias: number;
      status: string;
      isWithinDeadline: boolean;
    }>;
  };
}

export function useDashboard(filters?: { year?: number; month?: number; imovelId?: string }) {
  return useQuery<DashboardStats, Error>({
    queryKey: ['dashboardStats', filters],
    queryFn: async () => {
      const result = await fetchDashboardStats(filters);
      if (!result.success || !result.data) {
        throw new Error(result.error || 'Erro ao carregar estatísticas');
      }
      return result.data as DashboardStats;
    },
    staleTime: 1000 * 60 * 5,
    retry: 2,
  });
}
