import { IsNotEmpty, IsString, IsOptional, IsDefined } from "class-validator";

export class MovieDto {
  @IsString()
  @IsNotEmpty()
  title: string;

  @IsString()
  @IsNotEmpty()
  imdbID: string;

  @IsDefined()
  @IsString()
  year: string;

  @IsString()
  @IsOptional()
  poster: string;
}
