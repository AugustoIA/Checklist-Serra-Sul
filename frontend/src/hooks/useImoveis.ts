'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  fetchImoveis, 
  fetchImovelById,
  updateImovelStatus, 
  fetchImoveisStats, 
  updateImovelOcupacao, 
  fetchImovelHistory,
  fetchImoveisForFilter
} from '@/app/actions/imovel.actions';

export function useImoveis(filters?: { status?: string; modelo?: string; search?: string; page?: number; pageSize?: number }) {
  return useQuery({
    queryKey: ['imoveis', filters],
    queryFn: () => fetchImoveis(filters),
  });
}

export function useImoveisForFilter() {
  return useQuery({
    queryKey: ['imoveisForFilter'],
    queryFn: () => fetchImoveisForFilter(),
    staleTime: 1000 * 60 * 30, // 30 minutes
  });
}

export function useImovel(id: string) {
  return useQuery({
    queryKey: ['imovel', id],
    queryFn: () => fetchImovelById(id),
    enabled: !!id
  });
}

export function useImoveisStats() {
  return useQuery({
    queryKey: ['imoveisStats'],
    queryFn: () => fetchImoveisStats(),
  });
}

export function useImovelHistory(imovelId: string) {
  return useQuery({
    queryKey: ['imovelHistory', imovelId],
    queryFn: () => fetchImovelHistory(imovelId),
    enabled: !!imovelId
  });
}

export function useUpdateImovelStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status, motivo }: { id: string; status: string; motivo?: string }) => 
      updateImovelStatus(id, status, motivo),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['imoveis'] });
      queryClient.invalidateQueries({ queryKey: ['imoveisStats'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
    },
  });
}

export function useUpdateImovelOcupacao() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, ocupacao, motivo }: { id: string; ocupacao: string; motivo?: string }) => 
      updateImovelOcupacao(id, ocupacao, motivo),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['imoveis'] });
      queryClient.invalidateQueries({ queryKey: ['imoveisStats'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
    },
  });
}
