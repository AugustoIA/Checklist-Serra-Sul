import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  fetchChecklists, 
  createChecklist, 
  fetchChecklistById,
  updateChecklist 
} from '@/app/actions/checklist.actions';

import { useSandbox } from '@/context/SandboxContext';

export function useChecklists() {
  const { isSandbox } = useSandbox();
  
  return useQuery({
    queryKey: ['checklists', isSandbox],
    queryFn: async () => {
      const result = await fetchChecklists(isSandbox);
      if (!result.success) throw new Error(result.error);
      return result.data;
    },
  });
}

export function useChecklist(id: string | number) {
  return useQuery({
    queryKey: ['checklists', id],
    queryFn: async () => {
      const result = await fetchChecklistById(id);
      if (!result.success) throw new Error(result.error);
      return result.data;
    },
    enabled: !!id,
  });
}

export function useCreateChecklist() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createChecklist,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['checklists'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
    },
  });
}

export function useUpdateChecklist() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string | number; data: any }) => updateChecklist(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['checklists'] });
      queryClient.invalidateQueries({ queryKey: ['checklists', variables.id] });
    },
  });
}
