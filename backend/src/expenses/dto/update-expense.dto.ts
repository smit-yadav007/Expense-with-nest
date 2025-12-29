import { IsString, IsNumber, IsDate, IsOptional, IsArray, Min, MinLength } from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateExpenseDto {
  @IsString()
  @IsOptional()
  @MinLength(1, { message: 'Title must be at least 1 character' })
  title?: string;

  @IsString()
  @IsOptional()
  @MinLength(1, { message: 'Category must be at least 1 character' })
  category?: string;

  @IsDate()
  @IsOptional()
  @Type(() => Date)
  expenseDate?: Date;

  @IsNumber()
  @IsOptional()
  @Min(0, { message: 'Amount must be positive' })
  amount?: number;

  @IsString()
  @IsOptional()
  currency?: string;

  @IsString()
  @IsOptional()
  vendor?: string;

  @IsString()
  @IsOptional()
  @MinLength(1, { message: 'Payment method must be at least 1 character' })
  paymentMethod?: string;

  @IsString()
  @IsOptional()
  project?: string;

  @IsString()
  @IsOptional()
  department?: string;

  @IsString()
  @IsOptional()
  @MinLength(50, { message: 'Business purpose must be at least 50 characters' })
  businessPurpose?: string;

  @IsString()
  @IsOptional()
  notes?: string;

  @IsArray()
  @IsOptional()
  attendees?: string[];
}
