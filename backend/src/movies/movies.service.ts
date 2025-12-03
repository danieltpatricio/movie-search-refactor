import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from "@nestjs/common";
import { MovieDto } from "./dto/movie.dto";
import { OmdbSearchResponse } from "./interfaces/omdb.interface";
import axios from "axios";
import * as fs from "fs";
import * as path from "path";

@Injectable()
export class MoviesService {
  private favorites: MovieDto[] = [];
  private readonly favoritesFilePath = path.join(
    process.cwd(),
    "data",
    "favorites.json",
  );

  private get baseUrl(): string {
    const { OMDB_API_KEY } = process.env;
    if (!OMDB_API_KEY) {
      throw new InternalServerErrorException("OMDB_API_KEY is not configured");
    }
    return `http://www.omdbapi.com/?apikey=${OMDB_API_KEY}`;
  }

  constructor() {
    this.loadFavorites();
  }

  private loadFavorites(): void {
    try {
      const dir = path.dirname(this.favoritesFilePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      if (fs.existsSync(this.favoritesFilePath)) {
        const fileContent = fs.readFileSync(this.favoritesFilePath, "utf-8");
        this.favorites = JSON.parse(fileContent) as MovieDto[];
      } else {
        this.favorites = [];
      }
    } catch (error) {
      console.error("Error loading favorites:", error);
      throw new InternalServerErrorException("Failed to load favorites");
    }
  }

  private saveFavorites(): void {
    try {
      const dir = path.dirname(this.favoritesFilePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(
        this.favoritesFilePath,
        JSON.stringify(this.favorites, null, 2),
      );
    } catch {
      throw new InternalServerErrorException("Failed to save favorites");
    }
  }

  async searchMovies(
    title: string,
    page: number = 1,
  ): Promise<OmdbSearchResponse> {
    if (!title || typeof title !== "string" || title.trim().length === 0) {
      throw new BadRequestException(
        "Title is required and must be a non-empty string",
      );
    }

    if (!Number.isInteger(page) || page < 1) {
      throw new BadRequestException("Page must be a positive integer");
    }

    try {
      const encodedTitle = encodeURIComponent(title.trim());
      const response = await axios.get<OmdbSearchResponse>(
        `${this.baseUrl}&s=${encodedTitle}&plot=full&page=${page}`,
      );

      if (response.data.Response === "False" || response.data.Error) {
        return { Response: "False", Search: [], totalResults: "0" };
      }

      return {
        Response: response.data.Response,
        Search: response.data.Search || [],
        totalResults: response.data.totalResults || "0",
      };
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new InternalServerErrorException("Failed to search movies");
    }
  }

  async getMovieByTitle(title: string, page: number = 1) {
    try {
      const response = await this.searchMovies(title, page);

      this.loadFavorites();

      const formattedResponse = (response.Search || []).map((movie) => {
        const isFavorite = this.favorites.some(
          (fav) => fav.imdbID.toLowerCase() === movie.imdbID.toLowerCase(),
        );

        let year: number | string = movie.Year;
        if (movie.Year && !Number.isNaN(Number(movie.Year))) {
          year = parseInt(movie.Year, 10);
        }

        return {
          title: movie.Title,
          imdbID: movie.imdbID,
          year,
          poster: movie.Poster,
          isFavorite,
        };
      });

      return {
        data: {
          movies: formattedResponse,
          count: formattedResponse.length,
          totalResults: response.totalResults || "0",
        },
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new InternalServerErrorException("Failed to fetch movies");
    }
  }

  addToFavorites(movieToAdd: MovieDto) {
    if (
      !movieToAdd ||
      !movieToAdd.imdbID ||
      typeof movieToAdd.imdbID !== "string" ||
      movieToAdd.imdbID.trim().length === 0
    ) {
      throw new BadRequestException("Invalid movie data: imdbID is required");
    }

    this.loadFavorites();

    const alreadyExists = this.favorites.some(
      (fav) => fav.imdbID.toLowerCase() === movieToAdd.imdbID.toLowerCase(),
    );

    if (alreadyExists) {
      throw new BadRequestException("Movie already in favorites");
    }

    this.favorites.push(movieToAdd);
    this.saveFavorites();

    return {
      data: {
        message: "Movie added to favorites",
      },
    };
  }

  removeFromFavorites(movieId: string) {
    if (
      !movieId ||
      typeof movieId !== "string" ||
      movieId.trim().length === 0
    ) {
      throw new BadRequestException("Invalid movie ID");
    }

    this.loadFavorites();

    const foundIndex = this.favorites.findIndex(
      (movie) => movie.imdbID.toLowerCase() === movieId.toLowerCase(),
    );

    if (foundIndex === -1) {
      throw new NotFoundException("Movie not found in favorites");
    }

    this.favorites.splice(foundIndex, 1);
    this.saveFavorites();

    return {
      data: {
        message: "Movie removed from favorites",
      },
    };
  }

  getFavorites(page: number = 1, pageSize: number = 10) {
    this.loadFavorites();

    if (!Number.isInteger(page) || page < 1) {
      throw new BadRequestException("Page must be a positive integer");
    }
    if (!Number.isInteger(pageSize) || pageSize < 1) {
      throw new BadRequestException("Page size must be a positive integer");
    }

    if (this.favorites.length === 0) {
      return {
        data: {
          favorites: [],
          count: 0,
          totalResults: "0",
          currentPage: page,
          totalPages: 0,
        },
      };
    }

    const startIndex = (page - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    const paginatedFavorites = this.favorites.slice(startIndex, endIndex);

    if (paginatedFavorites.length === 0 && page > 1) {
      throw new BadRequestException(`Page ${page} exceeds available pages`);
    }

    return {
      data: {
        favorites: paginatedFavorites,
        count: paginatedFavorites.length,
        totalResults: String(this.favorites.length),
        currentPage: page,
        totalPages: Math.ceil(this.favorites.length / pageSize),
      },
    };
  }
}
