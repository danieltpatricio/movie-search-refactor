
import { Movie, SearchMoviesResponse, FavoritesResponse } from '@/types/movie';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3001/movies';

export const movieApi = {
  searchMovies: async (query: string, page: number = 1): Promise<SearchMoviesResponse> => {
    if (!query) throw new Error('Query parameter is required');

    const response = await fetch(`${API_BASE_URL}/search?q=${encodeURIComponent(query)}&page=${page}`).catch((error) => {
      throw new Error(`Network error: ${error.message}`);
    });

    if (!response.ok) throw new Error(`Failed to search movies: ${response.statusText}`);

    const data = await response.json();
    // If backend returns HttpException object, it will have 'message' or 'error'
    if (data && (data.error || data.message)) {
      throw new Error(data.message || data.error || 'Failed to search movies');
    }
    return data;
  },

  getFavorites: async (page: number = 1): Promise<FavoritesResponse> => {
    try {
      const response = await fetch(`${API_BASE_URL}/favorites?page=${page}`);
  
      if (!response.ok || response.status !== 200) {
        throw new Error('Failed to get favorites');
      }
  
      return response.json();
    } catch (error) {
      throw new Error(`Network error: ${error instanceof Error ? error.message : String(error)}`);
    }
  },

  addToFavorites: async (movie: Movie): Promise<void> => {
    // Validate required fields
    if (!movie || !movie.imdbID || !movie.title) {
      throw new Error('Movie must have imdbID and title');
    }

    try {
      const response = await fetch(`${API_BASE_URL}/favorites`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(movie),
      });
  
      if (!response.ok) throw new Error(`Failed to add movie to favorites: ${response.statusText}`);
  
      const data = await response.json().catch(() => { 
        throw new Error('Failed to parse response')
      });
      if (data && (data.error || data.message)) {
        throw new Error(data.message || data.error || 'Failed to add movie to favorites');
      }
    } catch (error) {
      console.error('Network error:', error);
      throw new Error(`Network error: ${error instanceof Error ? error.message : String(error)}`);
    }
  },

  removeFromFavorites: async (imdbID: string): Promise<void> => {
    if (!imdbID) {
      throw new Error('Invalid IMDb ID');
    }

    const response = await fetch(`${API_BASE_URL}/favorites/${imdbID}`, {
      method: 'DELETE',
    });

    if (!response.ok || response.status !== 200) {
      throw new Error('Failed to remove movie from favorites');
    }
  },
};

