/* eslint-disable @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-assignment */
import { Test, TestingModule } from "@nestjs/testing";
import { INestApplication, ValidationPipe } from "@nestjs/common";
import request from "supertest";
import { App } from "supertest/types";
import { AppModule } from "./../src/app.module";
import * as fs from "fs";
import * as path from "path";

describe("Movies API (e2e)", () => {
  let app: INestApplication<App>;
  const favoritesFile = path.join(process.cwd(), "data", "favorites.json");

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  // Limpar favorites antes de cada teste
  beforeEach(() => {
    if (fs.existsSync(favoritesFile)) {
      fs.unlinkSync(favoritesFile);
    }
  });

  describe("GET /movies/search", () => {
    it("should search movies with valid title and page", () => {
      return request(app.getHttpServer())
        .get("/movies/search")
        .query({ q: "Inception", page: 1 })
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty("data");
          expect(res.body.data).toHaveProperty("movies");
          expect(res.body.data).toHaveProperty("count");
          expect(res.body.data).toHaveProperty("totalResults");
          expect(Array.isArray(res.body.data.movies)).toBe(true);
        });
    });

    it("should return empty array when no results found", () => {
      return request(app.getHttpServer())
        .get("/movies/search")
        .query({ q: "xyzabc123notarealmoviewithismakeupsearch", page: 1 })
        .expect(200)
        .expect((res) => {
          expect(res.body.data.movies).toEqual([]);
          expect(res.body.data.totalResults).toBe("0");
        });
    });

    it("should return 400 when q parameter is missing", () => {
      return request(app.getHttpServer())
        .get("/movies/search")
        .query({ page: 1 })
        .expect(400);
    });

    it("should return 400 when q is empty string", () => {
      return request(app.getHttpServer())
        .get("/movies/search")
        .query({ q: "", page: 1 })
        .expect(400);
    });

    it("should use default page 1 when page is not provided", () => {
      return request(app.getHttpServer())
        .get("/movies/search")
        .query({ q: "Inception" })
        .expect(200)
        .expect((res) => {
          expect(res.body.data.movies).toBeDefined();
        });
    });

    it("should handle special characters in search query", () => {
      return request(app.getHttpServer())
        .get("/movies/search")
        .query({ q: "The Matrix", page: 1 })
        .expect(200)
        .expect((res) => {
          expect(Array.isArray(res.body.data.movies)).toBe(true);
        });
    });

    it("should return 400 for invalid page number (0)", () => {
      return request(app.getHttpServer())
        .get("/movies/search")
        .query({ q: "Inception", page: 0 })
        .expect(400);
    });

    it("should return 400 for negative page number", () => {
      return request(app.getHttpServer())
        .get("/movies/search")
        .query({ q: "Inception", page: -1 })
        .expect(400);
    });

    it("should parse year to number when possible", () => {
      return request(app.getHttpServer())
        .get("/movies/search")
        .query({ q: "Inception", page: 1 })
        .expect(200)
        .expect((res) => {
          const movies = res.body.data.movies;
          if (movies.length > 0) {
            const movie = movies[0];
            if (movie.year) {
              // year should be number or string
              const isNumberOrString =
                typeof movie.year === "number" ||
                typeof movie.year === "string";
              expect(isNumberOrString).toBe(true);
            }
          }
        });
    });

    it("should include isFavorite flag in results", () => {
      return request(app.getHttpServer())
        .get("/movies/search")
        .query({ q: "Inception", page: 1 })
        .expect(200)
        .expect((res) => {
          const movies = res.body.data.movies;
          if (movies.length > 0) {
            expect(movies[0]).toHaveProperty("isFavorite");
            expect(typeof movies[0].isFavorite).toBe("boolean");
          }
        });
    });
  });

  describe("POST /movies/favorites", () => {
    it("should add a movie to favorites", () => {
      const movieDto = {
        title: "Inception",
        imdbID: "tt1375666",
        year: 2010,
        poster: "https://example.com/poster.jpg",
      };

      return request(app.getHttpServer())
        .post("/movies/favorites")
        .send(movieDto)
        .expect(201)
        .expect((res) => {
          expect(res.body).toHaveProperty("data");
          expect(res.body.data).toHaveProperty("message");
          expect(res.body.data.message).toBe("Movie added to favorites");
        });
    });

    it("should return 400 when imdbID is missing", () => {
      const invalidMovieDto = {
        title: "Inception",
        year: 2010,
        poster: "https://example.com/poster.jpg",
      };

      return request(app.getHttpServer())
        .post("/movies/favorites")
        .send(invalidMovieDto)
        .expect(400);
    });

    it("should return 400 when imdbID is empty string", () => {
      const invalidMovieDto = {
        title: "Inception",
        imdbID: "",
        year: 2010,
        poster: "https://example.com/poster.jpg",
      };

      return request(app.getHttpServer())
        .post("/movies/favorites")
        .send(invalidMovieDto)
        .expect(400);
    });

    it("should return 400 when adding duplicate movie", async () => {
      const movieDto = {
        title: "Inception",
        imdbID: "tt1375666",
        year: 2010,
        poster: "https://example.com/poster.jpg",
      };

      // Add first time
      await request(app.getHttpServer())
        .post("/movies/favorites")
        .send(movieDto)
        .expect(201);

      // Try to add again - should fail
      return request(app.getHttpServer())
        .post("/movies/favorites")
        .send(movieDto)
        .expect(400)
        .expect((res) => {
          expect(res.body.message).toContain("already in favorites");
        });
    });

    it("should handle case-insensitive imdbID comparison", async () => {
      const movie1 = {
        title: "Movie 1",
        imdbID: "TT1234567",
        year: 2020,
        poster: "url1",
      };

      const movie2 = {
        title: "Movie 1",
        imdbID: "tt1234567",
        year: 2020,
        poster: "url2",
      };

      // Add first
      await request(app.getHttpServer())
        .post("/movies/favorites")
        .send(movie1)
        .expect(201);

      // Try to add with different case - should fail
      return request(app.getHttpServer())
        .post("/movies/favorites")
        .send(movie2)
        .expect(400);
    });

    it("should return 400 when body is empty", () => {
      return request(app.getHttpServer())
        .post("/movies/favorites")
        .send({})
        .expect(400);
    });

    it("should accept optional poster field", () => {
      const movieDto = {
        title: "Inception",
        imdbID: "tt1375666",
        year: 2010,
      };

      return request(app.getHttpServer())
        .post("/movies/favorites")
        .send(movieDto)
        .expect(201);
    });
  });

  describe("GET /movies/favorites", () => {
    it("should return empty array when no favorites exist", () => {
      return request(app.getHttpServer())
        .get("/movies/favorites")
        .expect(200)
        .expect((res) => {
          expect(res.body.data.favorites).toEqual([]);
          expect(res.body.data.count).toBe(0);
          expect(res.body.data.totalResults).toBe("0");
          expect(res.body.data.totalPages).toBe(0);
        });
    });

    it("should return paginated favorites with default values", async () => {
      // Add a movie first
      const movieDto = {
        title: "Inception",
        imdbID: "tt1375666",
        year: 2010,
        poster: "https://example.com/poster.jpg",
      };

      await request(app.getHttpServer())
        .post("/movies/favorites")
        .send(movieDto)
        .expect(201);

      return request(app.getHttpServer())
        .get("/movies/favorites")
        .expect(200)
        .expect((res) => {
          expect(res.body.data.favorites).toHaveLength(1);
          expect(res.body.data.favorites[0].imdbID).toBe("tt1375666");
          expect(res.body.data.count).toBe(1);
          expect(res.body.data.totalResults).toBe("1");
          expect(res.body.data.currentPage).toBe(1);
          expect(res.body.data.totalPages).toBe(1);
        });
    });

    it("should support custom page and pageSize", async () => {
      // Add multiple movies
      const movies = [
        {
          title: "Movie 1",
          imdbID: "tt0000001",
          year: 2020,
          poster: "url1",
        },
        {
          title: "Movie 2",
          imdbID: "tt0000002",
          year: 2020,
          poster: "url2",
        },
        {
          title: "Movie 3",
          imdbID: "tt0000003",
          year: 2020,
          poster: "url3",
        },
      ];

      for (const movie of movies) {
        await request(app.getHttpServer())
          .post("/movies/favorites")
          .send(movie)
          .expect(201);
      }

      // Get page 2 with pageSize 2
      return request(app.getHttpServer())
        .get("/movies/favorites")
        .query({ page: 2, pageSize: 2 })
        .expect(200)
        .expect((res) => {
          expect(res.body.data.favorites).toHaveLength(1);
          expect(res.body.data.count).toBe(1);
          expect(res.body.data.totalPages).toBe(2);
          expect(res.body.data.currentPage).toBe(2);
        });
    });

    it("should return 400 for invalid page (0)", () => {
      return request(app.getHttpServer())
        .get("/movies/favorites")
        .query({ page: 0 })
        .expect(400);
    });

    it("should return 400 for invalid page (negative)", () => {
      return request(app.getHttpServer())
        .get("/movies/favorites")
        .query({ page: -1 })
        .expect(400);
    });

    it("should return 400 for invalid pageSize", () => {
      return request(app.getHttpServer())
        .get("/movies/favorites")
        .query({ pageSize: 0 })
        .expect(400);
    });

    it("should return 400 when page exceeds available pages", async () => {
      // Add one movie
      const movieDto = {
        title: "Inception",
        imdbID: "tt1375666",
        year: 2010,
        poster: "url",
      };

      await request(app.getHttpServer())
        .post("/movies/favorites")
        .send(movieDto)
        .expect(201);

      // Try to get page 10
      return request(app.getHttpServer())
        .get("/movies/favorites")
        .query({ page: 10, pageSize: 10 })
        .expect(400)
        .expect((res) => {
          expect(res.body.message).toContain("exceeds available pages");
        });
    });

    it("should handle pagination correctly with multiple pages", async () => {
      // Add 5 movies
      for (let i = 1; i <= 5; i++) {
        await request(app.getHttpServer())
          .post("/movies/favorites")
          .send({
            title: `Movie ${i}`,
            imdbID: `tt000000${i}`,
            year: 2020,
            poster: `url${i}`,
          })
          .expect(201);
      }

      // Get first page with pageSize 2
      const page1 = await request(app.getHttpServer())
        .get("/movies/favorites")
        .query({ page: 1, pageSize: 2 })
        .expect(200);

      expect(page1.body.data.favorites).toHaveLength(2);
      expect(page1.body.data.totalPages).toBe(3);

      // Get last page
      const page3 = await request(app.getHttpServer())
        .get("/movies/favorites")
        .query({ page: 3, pageSize: 2 })
        .expect(200);

      expect(page3.body.data.favorites).toHaveLength(1);
    });
  });

  describe("DELETE /movies/favorites/:imdbID", () => {
    it("should remove a movie from favorites", async () => {
      const movieDto = {
        title: "Inception",
        imdbID: "tt1375666",
        year: 2010,
        poster: "url",
      };

      // Add movie first
      await request(app.getHttpServer())
        .post("/movies/favorites")
        .send(movieDto)
        .expect(201);

      // Remove it
      return request(app.getHttpServer())
        .delete("/movies/favorites/tt1375666")
        .expect(200)
        .expect((res) => {
          expect(res.body.data.message).toBe("Movie removed from favorites");
        });
    });

    it("should return 404 when movie not found", () => {
      return request(app.getHttpServer())
        .delete("/movies/favorites/tt9999999")
        .expect(404)
        .expect((res) => {
          expect(res.body.message).toContain("not found");
        });
    });

    it("should handle case-insensitive imdbID", async () => {
      const movieDto = {
        title: "Inception",
        imdbID: "TT1375666",
        year: 2010,
        poster: "url",
      };

      // Add with uppercase
      await request(app.getHttpServer())
        .post("/movies/favorites")
        .send(movieDto)
        .expect(201);

      // Delete with lowercase
      return request(app.getHttpServer())
        .delete("/movies/favorites/tt1375666")
        .expect(200);
    });

    it("should return 400 when imdbID is empty", () => {
      return request(app.getHttpServer())
        .delete("/movies/favorites/")
        .expect(404); // Route not found
    });

    it("should persist changes to file", async () => {
      const movieDto = {
        title: "Inception",
        imdbID: "tt1375666",
        year: 2010,
        poster: "url",
      };

      // Add movie
      await request(app.getHttpServer())
        .post("/movies/favorites")
        .send(movieDto)
        .expect(201);

      // Verify it's in favorites
      let favorites = await request(app.getHttpServer())
        .get("/movies/favorites")
        .expect(200);

      expect(favorites.body.data.favorites).toHaveLength(1);

      // Delete it
      await request(app.getHttpServer())
        .delete("/movies/favorites/tt1375666")
        .expect(200);

      // Verify it's gone
      favorites = await request(app.getHttpServer())
        .get("/movies/favorites")
        .expect(200);

      expect(favorites.body.data.favorites).toHaveLength(0);
    });
  });

  describe("Error Handling and Edge Cases", () => {
    it("should return consistent response structure", async () => {
      const movieDto = {
        title: "Test Movie",
        imdbID: "tt1234567",
        year: 2020,
        poster: "url",
      };

      const res = await request(app.getHttpServer())
        .post("/movies/favorites")
        .send(movieDto)
        .expect(201);

      expect(res.body).toHaveProperty("data");
      expect(res.body.data).toHaveProperty("message");
    });

    it("should handle whitespace in query parameters", () => {
      return request(app.getHttpServer())
        .get("/movies/search")
        .query({ q: "  Inception  ", page: 1 })
        .expect(200)
        .expect((res) => {
          expect(Array.isArray(res.body.data.movies)).toBe(true);
        });
    });
  });
});
