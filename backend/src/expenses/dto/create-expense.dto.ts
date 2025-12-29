import {
  IsString,
  IsNumber,
  IsDate,
  IsOptional,
  IsEnum,
  IsArray,
  Min,
  MinLength,
} from 'class-validator';
import { Type } from 'class-transformer';

export enum ExpenseStatus {
  DRAFT = 'DRAFT',
  SUBMIT = 'SUBMIT',
}

export class CreateExpenseDto {
  @IsString()
  @MinLength(1, { message: 'Title is required' })
  title!: string;

  @IsString()
  @MinLength(1, { message: 'Category is required' })
  category!: string;

  @IsDate()
  @Type(() => Date)
  expenseDate!: Date;

  @IsNumber()
  @Min(0, { message: 'Amount must be positive' })
  @Type(() => Number)
  amount!: number;

  @IsString()
  @IsOptional()
  currency?: string = 'INR';

  @IsString()
  @IsOptional()
  vendor?: string;

  @IsString()
  @MinLength(1, { message: 'Payment method is required' })
  paymentMethod!: string;

  @IsString()
  @IsOptional()
  project?: string;

  @IsString()
  @IsOptional()
  department?: string;

  @IsString()
  @MinLength(50, { message: 'Business purpose must be at least 50 characters' })
  businessPurpose!: string;

  @IsString()
  @IsOptional()
  notes?: string;

  @IsArray()
  @IsOptional()
  attendees?: string[];

  @IsEnum(ExpenseStatus, { message: 'Status must be DRAFT or SUBMIT' })
  status!: ExpenseStatus;
}
