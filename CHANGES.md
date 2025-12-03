# CHANGES.md

## Backend
- Refactored `movies.service.ts` for robust validation, error handling, and best practices.
- Added `omdb.interface.ts` for type safety in OMDB API responses.
- Improved DTO validation in `search-movie.dto.ts`.
- Ensured RESTful endpoint conventions in `movies.controller.ts`.
- Implemented comprehensive e2e tests in `test/app.e2e-spec.ts` (32 passing tests).

### New Libraries Added (Backend)

- `class-transformer`, `class-validator`: For DTO transformation and validation, ensuring type safety and input validation.

## Frontend

- Fixed pagination logic in `components/pagination.tsx` for correct page range display and simplified code.
- Enhanced error handling, retry logic, and query invalidation in `hooks/useMovies.ts`.
- Updated API integration in `lib/api.ts` to use environment variable for base URL and robust error handling.
- Improved UI feedback and loading/disabled states in `components/MovieCard.tsx`.
- Fixed query invalidation, page validation, and loading state propagation in `app/page.tsx`.
- Ensured correct API endpoint usage for favorites (`/movies/favorites`).

### New Libraries Added (Frontend)

- `sonner`[from shadcnui]: Additional notification/toast library.

## General

- Applied best practices for defensive error handling and UI feedback.
- Ensured robust integration between backend and frontend.
- Removed all major bugs and improved maintainability across the codebase.
- Added and configured new libraries for improved developer experience, code quality, and UI/UX.
