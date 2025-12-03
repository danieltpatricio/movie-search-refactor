"use client";

import { useMemo, useState } from "react";
import MovieCard from "@/components/MovieCard";
import Pagination from "@/components/pagination";

import { Button } from "@/components/ui/button";
import { useFavorites, useRemoveFromFavorites } from "@/hooks/useMovies";
import { Movie } from "@/types/movie";
import Link from "next/link";
import { toast } from "sonner";

const Favorites = () => {
  const [currentPage, setCurrentPage] = useState(1);
  const [loadingToggleFavorite, setLoadingToggleFavorite] = useState(false);
  const { data: favorites, error, isLoading, refetch } = useFavorites(currentPage);
  const removeFromFavorites = useRemoveFromFavorites();
  const totalResults = useMemo(() =>
    favorites?.data?.totalResults && !isNaN(Number(favorites.data.totalResults))
      ? favorites?.data.totalResults
      : 0
    , [favorites?.data.totalResults]);

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-hero">
        <div className="container mx-auto px-4 py-8 text-center">
          <h2 className="text-2xl font-semibold text-white mb-2">Error Loading Favorites</h2>
          <p className="text-muted-foreground">Please try again later</p>
        </div>
      </div>
    );
  }

  const handleToggleFavorite = async (movie: Movie) => {
    if (loadingToggleFavorite) return;
    setLoadingToggleFavorite(true);
    try {
      await removeFromFavorites.mutateAsync(movie.imdbID);
      const favoritesCount = favorites?.data.favorites.length ?? 0;
      if (favoritesCount === 1 && currentPage > 1) {
        setCurrentPage(currentPage - 1);
      }
    } catch {
      toast.error("Failed to remove from favorites. Please try again.");
      refetch();
    } finally {
      setLoadingToggleFavorite(true);
    }
  };

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= (favorites?.data.totalPages || 1)) {
      setCurrentPage(page);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-hero">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-12">
          <div className="flex items-center justify-center gap-3 mb-6">
            <h1 className="text-4xl md:text-5xl text-white font-bold  bg-clip-text ">
              My Favorites
            </h1>
          </div>
          <p className="text-center text-muted-foreground">
            {totalResults} {totalResults === 1 ? "movie" : "movies"} saved
          </p>
        </div>

        {totalResults === 0 ? (
          <div className="text-center py-12">
            <h2 className="text-2xl font-semibold mb-2">No Favorites Yet</h2>
            <p className="text-muted-foreground mb-6">
              Start adding movies to your favorites from the search page
            </p>
            <Link href="/">
              <Button className="bg-gradient-primary">
                Search Movies
              </Button>
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
              {!isLoading && favorites?.data.favorites.map((movie) => (
                <MovieCard
                  key={movie.imdbID}
                  movie={movie}
                  isFavorite={true}
                  loadingToggleFavorite={loadingToggleFavorite}
                  onToggleFavorite={handleToggleFavorite}
                />
              ))}
            </div>

            {!!favorites?.data.totalPages && (
              <Pagination
                currentPage={currentPage}
                totalPages={favorites.data.totalPages}
                onPageChange={handlePageChange}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default Favorites;

