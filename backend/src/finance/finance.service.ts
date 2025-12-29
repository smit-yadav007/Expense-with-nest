import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, Like } from 'typeorm';
import { Expense, ApprovalTimeline, Payment } from '../database/entities/expense.entity';
import { User } from '../database/entities/user.entity';

@Injectable()
export class FinanceService {
  constructor(
    @InjectRepository(Expense)
    private expenseRepository: Repository<Expense>,
    @InjectRepository(User)
    private userRepository: Repository<User>
  ) {}

  async getPendingReimbursements({
    page = 1,
    limit = 10,
    search,
    startDate,
    endDate,
    minAmount,
    maxAmount,
  }: {
    page?: number;
    limit?: number;
    search?: string;
    startDate?: string;
    endDate?: string;
    minAmount?: string | number;
    maxAmount?: string | number;
  }) {
    const queryBuilder = this.expenseRepository
      .createQueryBuilder('expense')
      .leftJoinAndSelect('expense.employee', 'employee')
      .where('expense.status = :status', { status: 'PENDING_FINANCE' })
      .orderBy('expense.createdAt', 'DESC');

    // Add search filter (search by expenseId, employee name, or title)
    if (search) {
      queryBuilder.andWhere(
        '(expense.expenseId ILIKE :search OR expense.title ILIKE :search OR employee.fullName ILIKE :search)',
        { search: `%${search}%` }
      );
    }

    // Add date range filter (based on createdAt for pending expenses)
    if (startDate || endDate) {
      queryBuilder.andWhere('expense.createdAt BETWEEN :startDate AND :endDate', {
        startDate: startDate || new Date('1900-01-01'),
        endDate: endDate ? new Date(endDate + 'T23:59:59.999Z') : new Date('2100-12-31'),
      });
    }

    // Add amount range filter
    if (minAmount !== undefined && minAmount !== null) {
      queryBuilder.andWhere('expense.amount >= :minAmount', {
        minAmount: parseFloat(minAmount.toString()),
      });
    }
    if (maxAmount !== undefined && maxAmount !== null) {
      queryBuilder.andWhere('expense.amount <= :maxAmount', {
        maxAmount: parseFloat(maxAmount.toString()),
      });
    }

    // Apply pagination
    const skip = (page - 1) * limit;
    queryBuilder.skip(skip).take(limit);

    const [expenses, total] = await queryBuilder.getManyAndCount();

    return {
      expenses,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    };
  }

  async processReimbursement(
    expenseId: string,
    financeId: string,
    paymentData: {
      transactionId?: string;
      paidAmount: number;
      paidDate: string;
      note?: string;
    }
  ) {
    const expense = await this.findExpenseByIdOrExpenseId(expenseId);

    // Validations
    if (expense.status !== 'PENDING_FINANCE') {
      throw new BadRequestException('Expense is not pending finance');
    }

    if (!paymentData.paidAmount) {
      throw new BadRequestException('Paid amount is required');
    }

    if (!paymentData.paidDate) {
      throw new BadRequestException('Paid date is required');
    }

    // Update expense
    expense.status = 'REIMBURSED';
    expense.financeId = financeId as string | null;
    expense.payment = {
      transactionId: paymentData.transactionId || undefined,
      paidAmount: paymentData.paidAmount,
      paidDate: paymentData.paidDate,
      note: paymentData.note || undefined,
    };

    expense.approvalTimeline = expense.approvalTimeline || [];
    expense.approvalTimeline.push({
      action: 'PROCESSED_FINANCE',
      by: financeId,
      comment: paymentData.note || 'Reimbursement processed',
      date: new Date(),
    });

    return await this.expenseRepository.save(expense);
  }

  async getReimbursementHistory({
    page = 1,
    limit = 10,
    search,
    startDate,
    endDate,
    minAmount,
    maxAmount,
  }: {
    page?: number;
    limit?: number;
    search?: string;
    startDate?: string;
    endDate?: string;
    minAmount?: string | number;
    maxAmount?: string | number;
  }) {
    const queryBuilder = this.expenseRepository
      .createQueryBuilder('expense')
      .leftJoinAndSelect('expense.employee', 'employee')
      .leftJoinAndSelect('expense.finance', 'finance')
      .where('expense.status = :status', { status: 'REIMBURSED' })
      .orderBy('expense.updatedAt', 'DESC');

    // Add search filter (search by expenseId, employee name, or title)
    if (search) {
      queryBuilder.andWhere(
        '(expense.expenseId ILIKE :search OR expense.title ILIKE :search OR employee.fullName ILIKE :search)',
        { search: `%${search}%` }
      );
    }

    // Add date range filter (based on updatedAt for reimbursement history)
    if (startDate || endDate) {
      queryBuilder.andWhere('expense.updatedAt BETWEEN :startDate AND :endDate', {
        startDate: startDate || new Date('1900-01-01'),
        endDate: endDate ? new Date(endDate + 'T23:59:59.999Z') : new Date('2100-12-31'),
      });
    }

    // Add amount range filter
    if (minAmount !== undefined && minAmount !== null) {
      queryBuilder.andWhere('expense.amount >= :minAmount', {
        minAmount: parseFloat(minAmount.toString()),
      });
    }
    if (maxAmount !== undefined && maxAmount !== null) {
      queryBuilder.andWhere('expense.amount <= :maxAmount', {
        maxAmount: parseFloat(maxAmount.toString()),
      });
    }

    // Apply pagination
    const skip = (page - 1) * limit;
    queryBuilder.skip(skip).take(limit);

    const [expenses, total] = await queryBuilder.getManyAndCount();

    return {
      expenses,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    };
  }

  async rejectReimbursement(expenseId: string, financeId: string, reason: string) {
    if (!reason) {
      throw new BadRequestException('Rejection reason is required');
    }

    const expense = await this.findExpenseByIdOrExpenseId(expenseId);

    // Validations
    if (expense.status !== 'PENDING_FINANCE') {
      throw new BadRequestException('Expense is not pending finance');
    }

    // Update expense
    expense.status = 'REJECTED';
    expense.financeId = financeId as string | null;
    expense.approvalTimeline = expense.approvalTimeline || [];
    expense.approvalTimeline.push({
      action: 'REJECTED_FINANCE',
      by: financeId,
      comment: reason,
      date: new Date(),
    });

    return await this.expenseRepository.save(expense);
  }

  private async findExpenseByIdOrExpenseId(expenseId: string): Promise<Expense> {
    let expense = await this.expenseRepository.findOne({
      where: { id: expenseId },
      relations: ['employee'],
    });

    if (!expense) {
      expense = await this.expenseRepository.findOne({
        where: { expenseId },
        relations: ['employee'],
      });
    }

    if (!expense) {
      throw new NotFoundException('Expense not found');
    }

    return expense;
  }
}
