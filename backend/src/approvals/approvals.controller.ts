import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Query,
  Param,
  Body,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApprovalsService } from './approvals.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { Role } from '../common/enums/roles.enum';
import { Request as ExpressRequest } from 'express';

interface AuthenticatedRequest extends ExpressRequest {
  user: {
    id: string;
    email: string;
    role: string;
  };
}

@Controller('manager')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ApprovalsController {
  constructor(private approvalsService: ApprovalsService) {}

  @Get('pending')
  @Roles(Role.MANAGER)
  async getPendingApprovals(
    @Request() req: AuthenticatedRequest,
    @Query() query: { page?: number; limit?: number }
  ) {
    const managerId = req.user?.id;
    if (!managerId) {
      throw new Error('Manager ID not found in request');
    }

    const data = await this.approvalsService.getPendingApprovals(managerId, query);
    return {
      success: true,
      message: 'Pending approvals fetched',
      data,
      error: null,
    };
  }

  @Patch('approve/:expenseId')
  @Roles(Role.MANAGER)
  async approveExpense(
    @Param('expenseId') expenseId: string,
    @Body() body: { comment?: string },
    @Request() req: AuthenticatedRequest
  ) {
    const managerId = req.user?.id;
    if (!managerId) {
      throw new Error('Manager ID not found in request');
    }

    const data = await this.approvalsService.approveExpense(expenseId, managerId, body.comment);
    return {
      success: true,
      message: 'Expense approved',
      data,
      error: null,
    };
  }

  @Patch('reject/:expenseId')
  @Roles(Role.MANAGER)
  async rejectExpense(
    @Param('expenseId') expenseId: string,
    @Body() body: { reason: string },
    @Request() req: AuthenticatedRequest
  ) {
    const managerId = req.user?.id;
    if (!managerId) {
      throw new Error('Manager ID not found in request');
    }

    const data = await this.approvalsService.rejectExpense(expenseId, managerId, body.reason);
    return {
      success: true,
      message: 'Expense rejected',
      data,
      error: null,
    };
  }

  @Patch('clarify/:expenseId')
  @Roles(Role.MANAGER)
  async requestClarification(
    @Param('expenseId') expenseId: string,
    @Body() body: { message: string },
    @Request() req: AuthenticatedRequest
  ) {
    const managerId = req.user?.id;
    if (!managerId) {
      throw new Error('Manager ID not found in request');
    }

    const data = await this.approvalsService.requestClarification(
      expenseId,
      managerId,
      body.message
    );
    return {
      success: true,
      message: 'Clarification requested',
      data,
      error: null,
    };
  }

  @Get('employee-history/:employeeId')
  @Roles(Role.MANAGER)
  async getEmployeeExpenses(
    @Param('employeeId') employeeId: string,
    @Query() query: any,
    @Request() req: AuthenticatedRequest
  ) {
    const limitValue = query.limit ? parseInt(query.limit, 10) : 10;
    const data = await this.approvalsService.getEmployeeExpenseHistory(employeeId, limitValue);
    return {
      success: true,
      message: 'Employee expense history fetched',
      data,
      error: null,
    };
  }

  @Get('team-expenses')
  @Roles(Role.MANAGER)
  async getTeamExpenses(@Request() req: AuthenticatedRequest, @Query() query: any) {
    const managerId = req.user?.id;
    if (!managerId) {
      throw new Error('Manager ID not found in request');
    }

    const data = await this.approvalsService.getTeamExpenses(managerId, query);
    return {
      success: true,
      message: 'Team expenses fetched',
      data,
      error: null,
    };
  }

  @Get('team-members')
  @Roles(Role.MANAGER)
  async getTeamMembers(@Request() req: AuthenticatedRequest) {
    const managerId = req.user?.id;
    if (!managerId) {
      throw new Error('Manager ID not found in request');
    }

    const data = await this.approvalsService.getTeamMembers(managerId);
    return {
      success: true,
      message: 'Team members fetched',
      data,
      error: null,
    };
  }
}
