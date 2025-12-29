import { IsString, IsNumber, IsOptional, IsNotEmpty } from 'class-validator';

export class ProcessReimbursementDto {
  @IsString()
  @IsOptional()
  transactionId?: string;

  @IsNumber()
  @IsNotEmpty({ message: 'Paid amount is required' })
  paidAmount!: number;

  @IsString()
  @IsNotEmpty({ message: 'Paid date is required' })
  paidDate!: string;

  @IsString()
  @IsOptional()
  note?: string;
}
