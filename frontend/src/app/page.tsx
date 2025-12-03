'use client';

import { useState, useMemo } from 'react';
import { useSearchMovies, useAddToFavorites, useRemoveFromFavorites } from '@/hooks/useMovies';
import { Movie } from '@/types/movie';
import SearchBar from '@/components/searchBar';
import MovieCard from '@/components/MovieCard';
import Pagination from '@/components/pagination';
import { toast } from "sonner"

export default function SearchPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchEnabled, setSearchEnabled] = useState(false);
  const [toggleFavoriteLoading, setToggleFavoriteLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const { data: searchResults, isLoading, error, refetch } = useSearchMovies({
    query: searchQuery,
    page: currentPage,
    enabled: searchEnabled
  });
  const addToFavorites = useAddToFavorites();
  const removeFromFavorites = useRemoveFromFavorites();

  const totalPages = useMemo(() => {
    const total = searchResults?.data?.totalResults;
    const pageSize = searchResults?.data?.count || 10;
    if (total) {
      return Math.ceil(parseInt(total) / pageSize);
    }
    return 0;
  }, [
    searchResults?.data?.totalResults,
    searchResults?.data?.count
  ]);

  const handleSearch = (query: string) => {
    if (!query || query.trim() === '') return;
    setSearchQuery(query);
    setSearchEnabled(true);
    setCurrentPage(1);
  };

  const handleToggleFavorite = async (movie: Movie) => {
    const { isFavorite, ...rest } = movie;
    if (toggleFavoriteLoading) return;
    setToggleFavoriteLoading(true);
    try {
      if (isFavorite) {
        await removeFromFavorites.mutateAsync(movie.imdbID);
      } else {
        await addToFavorites.mutateAsync(rest);
      }
    } catch (error) {
      console.error('Failed to toggle favorite:', error);
      toast.error('Failed to update favorites. Please try again.');
    } finally {
      refetch();
      setToggleFavoriteLoading(false);
    }
  };

  const handlePageChange = (page: number) => {
    if (typeof page !== 'number' || isNaN(page)) return;
    if (page < 1 || page > (totalPages || 1)) return;
    setCurrentPage(page);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const shouldShowInitialMessage = useMemo(() =>
    !isLoading && searchResults?.data.movies.length === 0 && !searchQuery
    , [isLoading, searchResults?.data.movies.length, searchQuery]);

  const shouldShowEmptyMessage = useMemo(() =>
    !isLoading && searchResults?.data.movies.length === 0 && searchQuery
    , [isLoading, searchResults?.data.movies.length, searchQuery]);

  const shouldShowResults = useMemo(() =>
    Boolean(!isLoading && searchResults?.data?.movies?.length && searchResults.data.movies.length > 0)
    , [isLoading, searchResults?.data.movies.length]);


  return (
    <div className="min-h-screen bg-gradient-hero">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-12">
          <div className="flex items-center justify-center gap-3 mb-6">
            <h1 className="text-4xl md:text-5xl font-bold bg-clip-text">
              Movie Finder
            </h1>
          </div>
          <SearchBar onSearch={handleSearch} />
        </div>

        {isLoading && (
          <div className="text-center py-12">
            <div className="inline-block h-12 w-12 animate-spin rounded-full border-4 border-primary border-r-transparent" />
            <p className="mt-4 text-muted-foreground">Searching for movies...</p>
          </div>
        )}

        {shouldShowInitialMessage && (
          <div className="text-center py-12">
            <h2 className="text-2xl font-semibold mb-2">Start Your Search</h2>
            <p className="text-muted-foreground">
              Search for your favorite movies and add them to your favorites
            </p>
          </div>
        )}

        {shouldShowEmptyMessage && (
          <div className="text-center py-12">
            <p className="text-xl text-muted-foreground">
              No movies found for &quot;{searchQuery}&quot;
            </p>
          </div>
        )}

        {error && (
          <div className="text-center py-12">
            <p className="text-xl text-muted-foreground">
              {error.message || 'An error occurred while searching for movies.'}
            </p>
          </div>
        )}

        {shouldShowResults && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
              {searchResults?.data.movies.map((movie) => (
                <MovieCard
                  key={movie.imdbID}
                  movie={movie}
                  isFavorite={movie.isFavorite ?? false}
                  loadingToggleFavorite={toggleFavoriteLoading}
                  onToggleFavorite={handleToggleFavorite}
                />
              ))}
            </div>

            {totalPages > 1 && (
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={handlePageChange}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}

