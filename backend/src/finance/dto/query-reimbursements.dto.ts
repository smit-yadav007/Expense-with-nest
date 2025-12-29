import { IsString, IsOptional, IsNumber, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

export class QueryReimbursementsDto {
  @IsString()
  @IsOptional()
  search?: string;

  @IsString()
  @IsOptional()
  startDate?: string;

  @IsString()
  @IsOptional()
  endDate?: string;

  @IsNumber()
  @IsOptional()
  @Min(0, { message: 'Minimum amount must be positive' })
  @Type(() => Number)
  minAmount?: number;

  @IsNumber()
  @IsOptional()
  @Min(0, { message: 'Maximum amount must be positive' })
  @Type(() => Number)
  maxAmount?: number;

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
}
