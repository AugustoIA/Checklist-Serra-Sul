'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  fetchFinalizacoes, 
  createFinalizacao, 
  fetchActiveOS 
} from '@/app/actions/finalizacao.actions';
import { FinalizacaoInput } from '@/schemas/finalizacaoSchema';

export function useFinalizacoes() {
  return useQuery({
    queryKey: ['finalizacoes'],
    queryFn: async () => {
      const result = await fetchFinalizacoes();
      if (!result.success) throw new Error(result.error);
      return result.data;
    },
  });
}

export function useActiveOS() {
  return useQuery({
    queryKey: ['active-os'],
    queryFn: async () => {
      const result = await fetchActiveOS();
      if (!result.success) throw new Error(result.error);
      return result.data;
    },
  });
}

export function useCreateFinalizacao() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: FinalizacaoInput) => createFinalizacao(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['finalizacoes'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
      queryClient.invalidateQueries({ queryKey: ['active-os'] });
    },
  });
}
