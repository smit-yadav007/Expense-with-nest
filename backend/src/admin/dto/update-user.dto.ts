import { IsString, IsEmail, IsOptional, IsEnum, MinLength } from 'class-validator';
import { Role } from '../../common/enums/roles.enum';

export class UpdateUserDto {
  @IsString()
  @IsOptional()
  @MinLength(1, { message: 'Full name cannot be empty' })
  fullName?: string;

  @IsEmail({}, { message: 'Please provide a valid email address' })
  @IsOptional()
  email?: string;

  @IsString()
  @IsOptional()
  @MinLength(6, { message: 'Password must be at least 6 characters long' })
  password?: string;

  @IsEnum(Role, {
    message: 'Role must be one of: ADMIN, MANAGER, FINANCE, EMPLOYEE',
  })
  @IsOptional()
  role?: Role;

  @IsString()
  @IsOptional()
  department?: string;

  @IsString()
  @IsOptional()
  employeeId?: string;

  @IsString()
  @IsOptional()
  reportingManagerId?: string;

  @IsOptional()
  isActive?: boolean;
}
