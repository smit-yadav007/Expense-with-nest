import { IsString, MinLength } from 'class-validator';

export class ClarifyExpenseDto {
  @IsString()
  @MinLength(1, { message: 'Clarification message is required' })
  message: string;
}
