import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { Role } from '../common/enums/roles.enum';

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get()
  @Roles(Role.ADMIN, Role.MANAGER)
  async getAllUsers(
    @Query('search') search?: string,
    @Query('role') role?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string
  ) {
    const users = await this.usersService.getAllUsers({
      search,
      role,
      page: page ? parseInt(page, 10) : undefined,
      limit: limit ? parseInt(limit, 10) : undefined,
    });
    return {
      success: true,
      message: 'Users retrieved successfully',
      data: users,
      error: null,
    };
  }

  @Get('managers')
  async getManagers() {
    const managers = await this.usersService.getManagers();
    return {
      success: true,
      message: 'Managers retrieved successfully',
      data: managers,
      error: null,
    };
  }

  @Post()
  @Roles(Role.ADMIN)
  async createUser(@Body() userData: CreateUserDto) {
    const user = await this.usersService.createUser(userData);
    return {
      success: true,
      message: 'User created successfully',
      data: user,
      error: null,
    };
  }

  @Get(':id')
  @Roles(Role.ADMIN)
  async getUserById(@Param('id') id: string) {
    const user = await this.usersService.getUserById(id);
    return {
      success: true,
      message: 'User retrieved successfully',
      data: user,
      error: null,
    };
  }

  @Patch(':id')
  @Roles(Role.ADMIN)
  async updateUser(@Param('id') id: string, @Body() updateData: any) {
    const user = await this.usersService.updateUser(id, updateData);
    return {
      success: true,
      message: 'User updated successfully',
      data: user,
      error: null,
    };
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  async deleteUser(@Param('id') id: string) {
    await this.usersService.deleteUser(id);
    return {
      success: true,
      message: 'User deleted successfully',
      data: null,
      error: null,
    };
  }
}
