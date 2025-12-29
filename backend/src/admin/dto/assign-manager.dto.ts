import { IsString, IsNotEmpty } from 'class-validator';

export class AssignManagerDto {
  @IsString()
  @IsNotEmpty({ message: 'Manager ID is required' })
  managerId!: string;
}
