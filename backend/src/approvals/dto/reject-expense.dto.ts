import { IsString, MinLength } from 'class-validator';

export class RejectExpenseDto {
  @IsString()
  @MinLength(1, { message: 'Rejection reason is required' })
  reason: string;
}
