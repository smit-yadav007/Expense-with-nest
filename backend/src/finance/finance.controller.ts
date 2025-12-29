import { Controller, Get, Patch, Param, Body, Query, UseGuards, Request } from '@nestjs/common';
import { Request as ExpressRequest } from 'express';
import { FinanceService } from './finance.service';
import { ProcessReimbursementDto } from './dto/process-reimbursement.dto';
import { RejectReimbursementDto } from './dto/reject-reimbursement.dto';
import { QueryReimbursementsDto } from './dto/query-reimbursements.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { Role } from '../common/enums/roles.enum';

@Controller('finance')
@UseGuards(JwtAuthGuard, RolesGuard)
export class FinanceController {
  constructor(private financeService: FinanceService) {}

  @Get('pending')
  @Roles(Role.FINANCE)
  async getPendingReimbursements(@Query() query: QueryReimbursementsDto) {
    const data = await this.financeService.getPendingReimbursements(query);
    return {
      success: true,
      message: 'Pending reimbursements fetched',
      data,
      error: null,
    };
  }

  @Patch('process/:expenseId')
  @Roles(Role.FINANCE)
  async processReimbursement(
    @Param('expenseId') expenseId: string,
    @Body() processReimbursementDto: ProcessReimbursementDto,
    @Request() req: ExpressRequest
  ) {
    const financeId = (req.user as any)?.id;
    if (!financeId) {
      throw new Error('Finance ID not found in request');
    }

    const updatedExpense = await this.financeService.processReimbursement(
      expenseId,
      financeId,
      processReimbursementDto
    );
    return {
      success: true,
      message: 'Reimbursement processed',
      data: updatedExpense,
      error: null,
    };
  }

  @Get('history')
  @Roles(Role.FINANCE)
  async getReimbursementHistory(@Query() query: QueryReimbursementsDto) {
    const data = await this.financeService.getReimbursementHistory(query);
    return {
      success: true,
      message: 'Reimbursement history fetched',
      data,
      error: null,
    };
  }

  @Patch('reject/:expenseId')
  @Roles(Role.FINANCE)
  async rejectReimbursement(
    @Param('expenseId') expenseId: string,
    @Body() rejectReimbursementDto: RejectReimbursementDto,
    @Request() req: ExpressRequest
  ) {
    const financeId = (req.user as any)?.id;
    if (!financeId) {
      throw new Error('Finance ID not found in request');
    }

    const data = await this.financeService.rejectReimbursement(
      expenseId,
      financeId,
      rejectReimbursementDto.reason
    );
    return {
      success: true,
      message: 'Reimbursement rejected',
      data,
      error: null,
    };
  }
}
