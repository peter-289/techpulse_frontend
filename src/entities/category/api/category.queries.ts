import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { httpClient as api } from '@/shared/api/http-client';

export type AdminCategory = {
  id: string;
  name: string;
  slug: string | null;
  description: string | null;
  parent_id: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type CategoryPage = {
  items: AdminCategory[];
  total: number;
  limit: number;
  offset: number;
  has_next: boolean;
  has_prev: boolean;
};

export function useAdminCategories(params: { limit?: number; offset?: number; includeDeleted?: boolean } = {}) {
  return useQuery({
    queryKey: ['admin', 'categories', params],
    queryFn: async (): Promise<CategoryPage> => {
      const response = await api.get('/api/v1/categories', { params: { limit: params.limit ?? 25, offset: params.offset ?? 0, include_deleted: params.includeDeleted ?? false } });
      return response.data;
    },
  });
}

export function useUpdateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, name, description }: { id: string; name: string; description: string }) => {
      const response = await api.patch(`/api/v1/categories/${encodeURIComponent(id)}`, { name, description });
      return response.data as AdminCategory;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'categories'] }),
  });
}

export function useDeleteCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/api/v1/categories/${encodeURIComponent(id)}`);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'categories'] }),
  });
}

export function useBulkCreateCategories() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (categories: Array<{ name: string; slug?: string; description?: string }>) => {
      const response = await api.post('/api/v1/categories/bulk', { categories });
      return response.data as AdminCategory[];
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'categories'] }),
  });
}

export function useCreateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { name: string; description?: string }) => {
      const response = await api.post('/api/v1/categories', payload);
      return response.data as AdminCategory;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'categories'] }),
  });
}
