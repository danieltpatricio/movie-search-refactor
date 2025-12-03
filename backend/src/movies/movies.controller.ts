import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Query,
  Body,
  ParseIntPipe,
} from "@nestjs/common";
import { MoviesService } from "./movies.service";
import { MovieDto } from "./dto/movie.dto";
import { SearchMovieDto } from "./dto/search-movie.dto";

@Controller("movies")
export class MoviesController {
  constructor(private readonly moviesService: MoviesService) {}

  @Get("search")
  async searchMovies(@Query() params: SearchMovieDto) {
    const { q: query, page = 1 } = params;
    return this.moviesService.getMovieByTitle(query, page);
  }

  @Post("favorites")
  addToFavorites(@Body() movieToAdd: MovieDto) {
    return this.moviesService.addToFavorites(movieToAdd);
  }

  @Delete("favorites/:imdbID")
  removeFromFavorites(@Param("imdbID") imdbID: string) {
    return this.moviesService.removeFromFavorites(imdbID);
  }

  @Get("favorites")
  getFavorites(
    @Query("page", new ParseIntPipe({ optional: true })) page?: number,
    @Query("pageSize", new ParseIntPipe({ optional: true })) pageSize?: number,
  ) {
    return this.moviesService.getFavorites(page ?? 1, pageSize ?? 10);
  }
}
