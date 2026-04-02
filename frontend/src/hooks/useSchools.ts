import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchSchoolInspections, fetchSchoolInspectionById, createSchoolInspection, resolveInspectionItem, updateSchoolSapId } from '@/app/actions/school.actions';

export function useSchoolInspections() {
  return useQuery({
    queryKey: ['schoolInspections'],
    queryFn: async () => {
      const result = await fetchSchoolInspections();
      if (!result.success) throw new Error(result.error);
      return result.data;
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}

export function useSchoolInspection(id: string) {
  return useQuery({
    queryKey: ['schoolInspections', id],
    queryFn: async () => {
      const result = await fetchSchoolInspectionById(id);
      if (!result.success) throw new Error(result.error);
      return result.data;
    },
    enabled: !!id,
  });
}

export function useCreateSchoolInspection() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ header, items }: { header: any, items: any[] }) => createSchoolInspection(header, items),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['schoolInspections'] });
    },
  });
}

export function useResolveSchoolItem() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ itemId, data }: { itemId: string, data: any }) => resolveInspectionItem(itemId, data),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['schoolInspections'] });
      if (result.success && result.data) {
        queryClient.invalidateQueries({ queryKey: ['schoolInspections', result.data.inspeccao_id] });
      }
    },
  });
}

export function useUpdateSchoolSapId() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, sapId }: { id: string, sapId: string }) => updateSchoolSapId(id, sapId),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['schoolInspections'] });
      queryClient.invalidateQueries({ queryKey: ['schoolInspections', variables.id] });
    },
  });
}
