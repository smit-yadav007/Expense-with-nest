import { Controller, Get, UseGuards, Request, NotFoundException } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { Role } from '../common/enums/roles.enum';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

@ApiTags('dashboard')
@ApiBearerAuth()
@Controller('dashboard')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DashboardController {
  constructor(private dashboardService: DashboardService) {}

  @Get('admin')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Get admin dashboard statistics' })
  @ApiResponse({ status: 200, description: 'Admin statistics retrieved successfully' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  async getAdminStats() {
    const stats = await this.dashboardService.getAdminStats();
    return {
      success: true,
      message: 'Admin statistics retrieved',
      data: stats,
      error: null,
    };
  }

  @Get('employee')
  @Roles(Role.EMPLOYEE, Role.MANAGER, Role.FINANCE, Role.ADMIN)
  @ApiOperation({ summary: 'Get employee dashboard statistics' })
  @ApiResponse({ status: 200, description: 'Employee statistics retrieved successfully' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async getEmployeeStats(@Request() req: any) {
    const stats = await this.dashboardService.getEmployeeStats(req.user.id);
    return {
      success: true,
      message: 'Employee statistics retrieved',
      data: stats,
      error: null,
    };
  }

  @Get('manager')
  @Roles(Role.MANAGER, Role.ADMIN)
  @ApiOperation({ summary: 'Get manager dashboard statistics' })
  @ApiResponse({ status: 200, description: 'Manager statistics retrieved successfully' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({ status: 404, description: 'Manager not found' })
  async getManagerStats(@Request() req: any) {
    const stats = await this.dashboardService.getManagerStats(req.user.id);
    return {
      success: true,
      message: 'Manager statistics retrieved',
      data: stats,
      error: null,
    };
  }

  @Get('finance')
  @Roles(Role.FINANCE, Role.ADMIN)
  @ApiOperation({ summary: 'Get finance dashboard statistics' })
  @ApiResponse({ status: 200, description: 'Finance statistics retrieved successfully' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  async getFinanceStats() {
    const stats = await this.dashboardService.getFinanceStats();
    return {
      success: true,
      message: 'Finance statistics retrieved',
      data: stats,
      error: null,
    };
  }
}
