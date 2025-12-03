import { Type } from "class-transformer";
import {
  IsNotEmpty,
  IsString,
  IsOptional,
  Min,
  Max,
  IsInt,
} from "class-validator";

export class SearchMovieDto {
  @IsString()
  @IsNotEmpty()
  q: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000)
  page?: number;
}
