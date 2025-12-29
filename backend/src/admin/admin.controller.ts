import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { AdminService } from './admin.service';
import { CreateAdminUserDto } from './dto/create-admin-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { QueryUsersDto } from './dto/query-users.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { AssignManagerDto } from './dto/assign-manager.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { Role } from '../common/enums/roles.enum';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AdminController {
  constructor(private adminService: AdminService) {}

  @Get('users')
  @Roles(Role.ADMIN)
  async getAllUsers(@Query() query: QueryUsersDto) {
    const data = await this.adminService.getAllUsers(query);
    return {
      success: true,
      message: 'Users fetched',
      data,
      error: null,
    };
  }

  @Post('users')
  @Roles(Role.ADMIN)
  async createUser(@Body() createUserDto: CreateAdminUserDto) {
    const user = await this.adminService.createUser(createUserDto);
    return {
      success: true,
      message: 'User created',
      data: user,
      error: null,
    };
  }

  @Get('users/:userId')
  @Roles(Role.ADMIN)
  async getUserById(@Param('userId') userId: string) {
    const user = await this.adminService.getUserById(userId);
    return {
      success: true,
      message: 'User fetched',
      data: user,
      error: null,
    };
  }

  @Put('users/:userId')
  @Roles(Role.ADMIN)
  async updateUser(@Param('userId') userId: string, @Body() updateUserDto: UpdateUserDto) {
    const user = await this.adminService.updateUser(userId, updateUserDto);
    return {
      success: true,
      message: 'User updated',
      data: user,
      error: null,
    };
  }

  @Delete('users/:userId')
  @Roles(Role.ADMIN)
  async deleteUser(@Param('userId') userId: string) {
    const result = await this.adminService.deleteUser(userId);
    return {
      success: true,
      message: result.message,
      data: {},
      error: null,
    };
  }

  @Patch('users/:userId/password')
  @Roles(Role.ADMIN)
  async resetPassword(@Param('userId') userId: string, @Body() resetPasswordDto: ResetPasswordDto) {
    const result = await this.adminService.resetPassword(userId, resetPasswordDto.newPassword);
    return {
      success: true,
      message: result.message,
      data: {},
      error: null,
    };
  }

  @Patch('users/:userId/assign-manager')
  @Roles(Role.ADMIN)
  async assignManager(@Param('userId') userId: string, @Body() assignManagerDto: AssignManagerDto) {
    const updatedUser = await this.adminService.assignManager(userId, assignManagerDto.managerId);
    return {
      success: true,
      message: 'Manager assigned',
      data: updatedUser,
      error: null,
    };
  }

  @Patch('users/:userId/verify')
  @Roles(Role.ADMIN)
  async verifyUserEmail(@Param('userId') userId: string) {
    const updatedUser = await this.adminService.verifyUserEmail(userId);
    return {
      success: true,
      message: 'User verified',
      data: updatedUser,
      error: null,
    };
  }

  @Patch('users/:userId/role')
  @Roles(Role.ADMIN)
  async updateUserRole(@Param('userId') userId: string, @Body() updateRoleDto: UpdateRoleDto) {
    const updatedUser = await this.adminService.updateUserRole(userId, updateRoleDto.role);
    return {
      success: true,
      message: 'User role updated',
      data: updatedUser,
      error: null,
    };
  }

  @Get('users/stats')
  @Roles(Role.ADMIN)
  async getUserStats() {
    const stats = await this.adminService.getUserStats();
    return {
      success: true,
      message: 'User statistics retrieved',
      data: stats,
      error: null,
    };
  }
}
