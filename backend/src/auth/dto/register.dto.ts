import { IsString, IsEmail, IsOptional, IsEnum, MinLength } from 'class-validator';
import { Role } from '../../common/enums/roles.enum';

export class RegisterDto {
  @IsString()
  @MinLength(2, { message: 'Full name must be at least 2 characters long' })
  fullName!: string;

  @IsEmail({}, { message: 'Invalid email format' })
  email!: string;

  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters long' })
  password!: string;

  @IsString()
  @IsOptional()
  department?: string;

  @IsString()
  @IsOptional()
  reportingManager?: string;

  @IsString()
  @IsOptional()
  employeeId?: string;

  @IsEnum(Role, { message: 'Role must be one of: EMPLOYEE, MANAGER, ADMIN, FINANCE' })
  @IsOptional()
  role?: Role = Role.EMPLOYEE;
}
