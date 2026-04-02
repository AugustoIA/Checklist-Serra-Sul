import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchRequisicoes, createRequisicao, createCotacao, aprovarVencedor, fetchRequisicaoById, fetchCotacoes } from '@/app/actions/supply.actions';

export function useSuprimentos() {
  const queryClient = useQueryClient();

  const requisicoesQuery = useQuery({
    queryKey: ['requisicoes'],
    queryFn: async () => {
      const result = await fetchRequisicoes();
      if (!result.success) throw new Error(result.error);
      return result.data;
    }
  });

  const createReq = useMutation({
    mutationFn: async (payload: { data: any, itens: any[] }) => {
      return await createRequisicao(payload.data, payload.itens);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['requisicoes'] })
  });

  const addCotacao = useMutation({
    mutationFn: async (payload: any) => {
      return await createCotacao(payload);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['requisicoes'] })
  });

  const aprovarCotacao = useMutation({
    mutationFn: async ({ reqId, cotacaoId, aprovador }: { reqId: string, cotacaoId: string, aprovador: string }) => {
      return await aprovarVencedor(reqId, cotacaoId, aprovador);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['requisicoes'] })
  });

  return {
    requisicoes: requisicoesQuery.data || [],
    isLoading: requisicoesQuery.isLoading,
    error: requisicoesQuery.error,
    createReq,
    addCotacao,
    aprovarCotacao
  };
}

export function useRequisicao(id: string) {
  return useQuery({
    queryKey: ['requisicao', id],
    queryFn: async () => {
      const result = await fetchRequisicaoById(id);
      if (!result.success) throw new Error(result.error);
      return result.data;
    },
    enabled: !!id
  });
}

export function useCotacoes(requisicaoId: string) {
  return useQuery({
    queryKey: ['cotacoes', requisicaoId],
    queryFn: async () => {
      const result = await fetchCotacoes(requisicaoId);
      if (!result.success) throw new Error(result.error);
      return result.data;
    },
    enabled: !!requisicaoId
  });
}
