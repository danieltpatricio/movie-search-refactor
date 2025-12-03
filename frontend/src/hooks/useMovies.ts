import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { movieApi } from '@/lib/api';

type UseSearchMoviesParams = {
  query: string;
  page?: number;
  enabled?: boolean;
};

export const useSearchMovies = (params: UseSearchMoviesParams) => {
  const { query = '', page = 1, enabled = false } = params;
  return useQuery({
    queryKey: ['movies', 'search', query, page],
    queryFn: () => movieApi.searchMovies(query, page),
    enabled: enabled && query.length > 0,
    retry: 1,
    throwOnError(error,) {
      throw error;
    },
  });
};

export const useFavorites = (page: number = 1) => {
  return useQuery({
    queryKey: ['movies', 'favorites', page],
    queryFn: async () => {
      try {
        return await movieApi.getFavorites(page);
      } catch (error) {
        console.error("Failed to fetch favorites:", error);
        // If 404 or empty, return empty favorites structure
        return { data: { favorites: [], totalResults: 0, totalPages: 1 } };
      }
    },
    retry: 2,
  });
};

export const useAddToFavorites = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: movieApi.addToFavorites,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['movies', 'search'], exact: false, type: 'all' });
      queryClient.invalidateQueries({ queryKey: ['movies', 'favorites'], exact: false, type: 'active' });
    },
    onError: (error) => {
      console.error("Failed to add to favorites: ", error);
      throw error;
    }
  });
};

export const useRemoveFromFavorites = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: movieApi.removeFromFavorites,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['movies'], exact: false, type: 'all'  });
    },
    onError(error) {
      console.error("Failed to remove from favorites:", error);
      throw error;
    }
  });
};

