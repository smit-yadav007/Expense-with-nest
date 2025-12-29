import { IsString, IsEmail, IsOptional, IsEnum, MinLength } from 'class-validator';
import { Role } from '../../common/enums/roles.enum';

export class CreateAdminUserDto {
  @IsString()
  @MinLength(2, { message: 'Full name must be at least 2 characters' })
  fullName!: string;

  @IsEmail({}, { message: 'Please provide a valid email address' })
  email!: string;

  @IsString()
  @MinLength(6, { message: 'Password must be at least 6 characters long' })
  password!: string;

  @IsEnum(Role, {
    message: 'Role must be one of: ADMIN, MANAGER, FINANCE, EMPLOYEE',
  })
  @IsOptional()
  role?: Role = Role.EMPLOYEE;

  @IsString()
  @IsOptional()
  department?: string;

  @IsString()
  @IsOptional()
  employeeId?: string;

  @IsString()
  @IsOptional()
  reportingManagerId?: string;
}
