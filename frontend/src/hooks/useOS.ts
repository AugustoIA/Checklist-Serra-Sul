import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchOrders, fetchOrderById, createOrder, updateOrder } from '@/app/actions/os.actions';

import { useSandbox } from '@/context/SandboxContext';

export function useOrders() {
  const { isSandbox } = useSandbox();
  
  return useQuery({
    queryKey: ['orders', isSandbox],
    queryFn: async () => {
      const result = await fetchOrders(isSandbox);
      if (!result.success) throw new Error(result.error);
      return result.data;
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}

export function useOrder(id: string | number) {
  return useQuery({
    queryKey: ['orders', id],
    queryFn: async () => {
      const result = await fetchOrderById(id);
      if (!result.success) throw new Error(result.error);
      return result.data;
    },
    enabled: !!id,
  });
}

export function useCreateOrder() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: createOrder,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
    },
  });
}

export function useUpdateOrder() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, data }: { id: string | number, data: any }) => updateOrder(id, data),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['orders', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
    },
  });
}
