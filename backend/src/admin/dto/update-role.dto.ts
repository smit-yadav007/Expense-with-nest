import { IsString, IsEnum } from 'class-validator';
import { Role } from '../../common/enums/roles.enum';

export class UpdateRoleDto {
  @IsEnum(Role, {
    message: 'Role must be one of: ADMIN, MANAGER, FINANCE, EMPLOYEE',
  })
  role!: Role;
}
