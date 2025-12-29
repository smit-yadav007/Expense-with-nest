import { IsString, IsOptional, IsEnum, IsNumber, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

export enum SortBy {
  DATE = 'date',
  AMOUNT = 'amount',
}

export enum SortOrder {
  ASC = 'asc',
  DESC = 'desc',
}

export class QueryExpensesDto {
  @IsString()
  @IsOptional()
  status?: string;

  @IsString()
  @IsOptional()
  search?: string;

  @IsEnum(SortBy, { message: 'Sort by must be date or amount' })
  @IsOptional()
  sortBy?: SortBy = SortBy.DATE;

  @IsEnum(SortOrder, { message: 'Sort order must be asc or desc' })
  @IsOptional()
  sortOrder?: SortOrder = SortOrder.DESC;

  @IsNumber()
  @IsOptional()
  @Min(1, { message: 'Page must be at least 1' })
  @Type(() => Number)
  page?: number = 1;

  @IsNumber()
  @IsOptional()
  @Min(1, { message: 'Limit must be at least 1' })
  @Max(100, { message: 'Limit cannot exceed 100' })
  @Type(() => Number)
  limit?: number = 10;

  @IsString()
  @IsOptional()
  fromDate?: string;

  @IsString()
  @IsOptional()
  toDate?: string;
}
