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
  UseInterceptors,
  UploadedFiles,
  Request,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { Request as ExpressRequest } from 'express';
import { ExpensesService } from './expenses.service';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { UpdateExpenseDto } from './dto/update-expense.dto';
import { QueryExpensesDto } from './dto/query-expenses.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { Role } from '../common/enums/roles.enum';

@Controller('expenses')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ExpensesController {
  constructor(private expensesService: ExpensesService) {}

  @Post()
  @UseInterceptors(FilesInterceptor('receipts', 10))
  async createExpense(
    @Body() createExpenseDto: CreateExpenseDto,
    @Request() req: ExpressRequest,
    @UploadedFiles() files?: Express.Multer.File[]
  ) {
    console.log('Controller received DTO:', createExpenseDto);
    console.log('Files received:', files);

    const userId = (req.user as any)?.id;
    if (!userId) {
      throw new Error('User ID not found in request');
    }

    const expense = await this.expensesService.createExpense(createExpenseDto, userId, files);
    return {
      success: true,
      message: 'Expense created',
      data: expense,
      error: null,
    };
  }

  @Get('my')
  @Roles(Role.EMPLOYEE)
  async getMyExpenses(@Request() req: ExpressRequest, @Query() query: QueryExpensesDto) {
    const userId = (req.user as any)?.id;
    if (!userId) {
      throw new Error('User ID not found in request');
    }

    const expenses = await this.expensesService.getMyExpenses(userId, query);
    return {
      success: true,
      message: 'My expenses fetched',
      data: expenses,
      error: null,
    };
  }

  @Get(':id')
  @Roles(Role.EMPLOYEE, Role.MANAGER, Role.FINANCE, Role.ADMIN)
  async getExpenseById(@Param('id') id: string, @Request() req: ExpressRequest) {
    const user = req.user as any;
    const expense = await this.expensesService.getExpenseById(id, user);
    return {
      success: true,
      message: 'Expense fetched',
      data: expense,
      error: null,
    };
  }

  @Patch(':id')
  @Roles(Role.EMPLOYEE)
  @UseInterceptors(FilesInterceptor('receipts', 10))
  async updateDraftExpense(
    @Param('id') id: string,
    @Body() updateExpenseDto: UpdateExpenseDto,
    @Request() req: ExpressRequest,
    @UploadedFiles() files?: Express.Multer.File[]
  ) {
    const userId = (req.user as any)?.id;
    if (!userId) {
      throw new Error('User ID not found in request');
    }

    const expense = await this.expensesService.updateDraftExpense(
      id,
      userId,
      updateExpenseDto,
      files
    );
    return {
      success: true,
      message: 'Draft updated',
      data: expense,
      error: null,
    };
  }

  @Patch(':id/clarification')
  @Roles(Role.EMPLOYEE)
  @UseInterceptors(FilesInterceptor('receipts', 10))
  async updateClarificationExpense(
    @Param('id') id: string,
    @Body() updateExpenseDto: UpdateExpenseDto,
    @Request() req: ExpressRequest,
    @UploadedFiles() files?: Express.Multer.File[]
  ) {
    const userId = (req.user as any)?.id;
    if (!userId) {
      throw new Error('User ID not found in request');
    }

    const expense = await this.expensesService.updateClarificationExpense(
      id,
      userId,
      updateExpenseDto,
      files
    );
    return {
      success: true,
      message: 'Clarification expense updated',
      data: expense,
      error: null,
    };
  }

  @Delete(':id')
  @Roles(Role.EMPLOYEE)
  async deleteDraftExpense(@Param('id') id: string, @Request() req: ExpressRequest) {
    const userId = (req.user as any)?.id;
    if (!userId) {
      throw new Error('User ID not found in request');
    }

    await this.expensesService.deleteDraftExpense(id, userId);
    return {
      success: true,
      message: 'Draft deleted',
      data: {},
      error: null,
    };
  }
}
