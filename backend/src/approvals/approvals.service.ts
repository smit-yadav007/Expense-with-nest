import {
  Injectable,
  Inject,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Expense } from '../database/entities/expense.entity';
import { User } from '../database/entities/user.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationType } from '../database/entities/notification.entity';
import { MailService } from '../mail/mail.service';

@Injectable()
export class ApprovalsService {
  constructor(
    @InjectRepository(Expense)
    private expenseRepository: Repository<Expense>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private notificationService: NotificationsService,
    private mailService: MailService
  ) {}

  async getPendingApprovals(managerId: string, query: { page?: number; limit?: number }) {
    const { page = 1, limit = 10 } = query;

    const queryBuilder = this.expenseRepository
      .createQueryBuilder('expense')
      .leftJoinAndSelect('expense.employee', 'employee')
      .where('expense.managerId = :managerId', { managerId })
      .andWhere('expense.status IN (:...status)', {
        status: ['PENDING_MANAGER', 'CLARIFICATION_REQUESTED'],
      })
      .orderBy('expense.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [expenses, total] = await queryBuilder.getManyAndCount();

    // Add calculated daysPending field
    const expensesWithDaysPending = expenses.map(expense => {
      const now = new Date();
      const createdAt = new Date(expense.createdAt);
      const daysPending = Math.floor((now.getTime() - createdAt.getTime()) / 86400000);

      return {
        ...expense,
        daysPending,
      };
    });

    return {
      expenses: expensesWithDaysPending,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    };
  }

  async approveExpense(expenseId: string, managerId: string, comment?: string) {
    const expense = await this.findExpenseByIdOrExpenseId(expenseId);

    // Validations
    if (expense.employeeId === managerId) {
      throw new ForbiddenException('Manager cannot approve their own expense');
    }

    if (expense.managerId !== managerId) {
      throw new ForbiddenException('Not your expense to approve');
    }

    if (!['PENDING_MANAGER', 'CLARIFICATION_REQUESTED'].includes(expense.status)) {
      throw new BadRequestException('Expense is not pending manager approval');
    }

    // Update expense
    expense.status = 'PENDING_FINANCE';
    expense.approvalTimeline = expense.approvalTimeline || [];
    expense.approvalTimeline.push({
      action: 'APPROVED_MANAGER',
      by: managerId,
      comment: comment || 'Approved by manager',
      date: new Date(),
    });

    const updatedExpense = await this.expenseRepository.save(expense);

    // Send email to employee
    try {
      const employee = await this.userRepository.findOne({ where: { id: expense.employeeId } });
      if (employee?.email) {
        const approvalMessage = comment
          ? `Your expense (${expense.expenseId}) has been approved by your manager with the following comment:\n\n"${comment}"`
          : `Your expense (${expense.expenseId}) has been approved by your manager and is now pending finance processing.`;

        await this.mailService.send(
          employee.email,
          'Expense Approved',
          `
          <h2>Expense Approval Notification</h2>
          <p>Dear ${employee.fullName},</p>
          <p>${approvalMessage}</p>
          <p><strong>Expense Details:</strong></p>
          <ul>
            <li>ID: ${expense.expenseId}</li>
            <li>Amount: ${expense.amount} ${expense.currency}</li>
            <li>Category: ${expense.category}</li>
          </ul>
          <p>Your expense is now awaiting processing by the Finance team.</p>
          <p>Best regards,<br/>Expense Approval System</p>
          `
        );

        // Create in-app notification
        await this.notificationService.createNotification(
          expense.employeeId,
          'Expense Approved',
          `Your expense ${expense.expenseId} has been approved${comment ? ` with comment: ${comment}` : ''}.`,
          NotificationType.SUCCESS,
          `/employee/expense-details/${expense.id}`
        );
      }
    } catch (emailError) {
      console.error('Failed to send approval email to employee:', emailError);
      // Don't throw error; expense is already approved
    }

    return updatedExpense;
  }

  async rejectExpense(expenseId: string, managerId: string, reason: string) {
    if (!reason) {
      throw new BadRequestException('Rejection reason is required');
    }

    const expense = await this.findExpenseByIdOrExpenseId(expenseId);

    // Validations
    if (expense.employeeId === managerId) {
      throw new ForbiddenException('Manager cannot reject their own expense');
    }

    if (expense.managerId !== managerId) {
      throw new ForbiddenException('Not your expense to reject');
    }

    if (!['PENDING_MANAGER', 'CLARIFICATION_REQUESTED'].includes(expense.status)) {
      throw new BadRequestException('Expense cannot be rejected');
    }

    // Update expense
    expense.status = 'REJECTED';
    expense.approvalTimeline = expense.approvalTimeline || [];
    expense.approvalTimeline.push({
      action: 'REJECTED_MANAGER',
      by: managerId,
      comment: reason,
      date: new Date(),
    });

    const updatedExpense = await this.expenseRepository.save(expense);

    // Send email to employee
    try {
      const employee = await this.userRepository.findOne({ where: { id: expense.employeeId } });
      if (employee?.email) {
        await this.mailService.send(
          employee.email,
          'Expense Rejected - Action Required',
          `
          <h2>Expense Rejection Notification</h2>
          <p>Dear ${employee.fullName},</p>
          <p>Your expense (${expense.expenseId}) has been rejected by your manager.</p>
          <p><strong>Reason for Rejection:</strong></p>
          <p>${reason}</p>
          <p><strong>Expense Details:</strong></p>
          <ul>
            <li>ID: ${expense.expenseId}</li>
            <li>Amount: ${expense.amount} ${expense.currency}</li>
            <li>Category: ${expense.category}</li>
          </ul>
          <p>You can correct the issues mentioned above and resubmit your expense.</p>
          <p>Best regards,<br/>Expense Approval System</p>
          `
        );

        // Create in-app notification
        await this.notificationService.createNotification(
          expense.employeeId,
          'Expense Rejected',
          `Your expense ${expense.expenseId} has been rejected. Reason: ${reason}`,
          NotificationType.ERROR,
          `/employee/expense-details/${expense.id}`
        );
      }
    } catch (emailError) {
      console.error('Failed to send rejection email to employee:', emailError);
      // Don't throw error; expense is already rejected
    }

    return updatedExpense;
  }

  async requestClarification(expenseId: string, managerId: string, message: string) {
    if (!message) {
      throw new BadRequestException('Clarification message is required');
    }

    const expense = await this.findExpenseByIdOrExpenseId(expenseId);

    // Validations
    if (expense.employeeId === managerId) {
      throw new ForbiddenException('Manager cannot act on their own expense');
    }

    if (expense.managerId !== managerId) {
      throw new ForbiddenException('Not your expense to manage');
    }

    if (expense.status !== 'PENDING_MANAGER') {
      throw new BadRequestException('Expense is not pending manager approval');
    }

    // Update expense
    expense.status = 'CLARIFICATION_REQUESTED';
    expense.approvalTimeline = expense.approvalTimeline || [];
    expense.approvalTimeline.push({
      action: 'SUBMITTED',
      by: managerId,
      comment: message,
      date: new Date(),
    });

    const updatedExpense = await this.expenseRepository.save(expense);

    // Send email to employee
    try {
      const employee = await this.userRepository.findOne({ where: { id: expense.employeeId } });
      if (employee?.email) {
        await this.mailService.send(
          employee.email,
          'Clarification Requested - Expense',
          `
          <h2>Clarification Request</h2>
          <p>Dear ${employee.fullName},</p>
          <p>Your manager has requested additional information regarding your expense (${expense.expenseId}).</p>
          <p><strong>Manager's Message:</strong></p>
          <p>${message}</p>
          <p><strong>Expense Details:</strong></p>
          <ul>
            <li>ID: ${expense.expenseId}</li>
            <li>Amount: ${expense.amount} ${expense.currency}</li>
            <li>Category: ${expense.category}</li>
          </ul>
          <p>Please review the request and provide the necessary information or resubmit your expense with corrections.</p>
          <p>Best regards,<br/>Expense Approval System</p>
          `
        );

        // Create in-app notification
        await this.notificationService.createNotification(
          expense.employeeId,
          'Clarification Requested',
          `Your manager has requested clarification on expense ${expense.expenseId}: ${message}`,
          NotificationType.WARNING,
          `/employee/expense-details/${expense.id}`
        );
      }
    } catch (emailError) {
      console.error('Failed to send clarification email to employee:', emailError);
      // Don't throw error; clarification is already requested
    }

    return updatedExpense;
  }

  async getEmployeeExpenseHistory(employeeId: string, limit: number = 10) {
    // Fetch recent expenses for this employee
    const expenses = await this.expenseRepository
      .createQueryBuilder('expense')
      .where('expense.employeeId = :employeeId', { employeeId })
      .orderBy('expense.createdAt', 'DESC')
      .limit(limit)
      .getMany();

    // Compute approval rate
    const totalExpenses = await this.expenseRepository.count({
      where: { employeeId },
    });

    const approvedExpenses = await this.expenseRepository.count({
      where: {
        employeeId,
        status: In(['PENDING_FINANCE', 'REIMBURSED']), // approved by manager
      },
    });

    const rejectedExpenses = await this.expenseRepository.count({
      where: {
        employeeId,
        status: 'REJECTED',
      },
    });

    const approvalRate =
      totalExpenses > 0 ? Math.round((approvedExpenses / totalExpenses) * 100) : 0;

    return {
      recentExpenses: expenses,
      stats: {
        totalExpenses,
        approvedExpenses,
        rejectedExpenses,
        approvalRate,
      },
    };
  }

  async getTeamExpenses(managerId: string, query: any) {
    const { page = 1, limit = 10, employee, category, status, startDate, endDate } = query;

    const queryBuilder = this.expenseRepository
      .createQueryBuilder('expense')
      .leftJoinAndSelect('expense.employee', 'employee')
      .where('expense.managerId = :managerId', { managerId });

    // Apply filters
    if (employee) {
      queryBuilder.andWhere('expense.employeeId = :employee', { employee });
    }
    if (category) {
      queryBuilder.andWhere('expense.category = :category', { category });
    }
    if (status) {
      queryBuilder.andWhere('expense.status = :status', { status });
    }
    if (startDate || endDate) {
      queryBuilder.andWhere('expense.createdAt BETWEEN :startDate AND :endDate', {
        startDate: startDate || new Date('1900-01-01'),
        endDate: endDate || new Date('2100-12-31'),
      });
    }

    queryBuilder
      .orderBy('expense.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [expenses, total] = await queryBuilder.getManyAndCount();

    return {
      expenses,
      total,
      page,
      limit,
    };
  }

  async getTeamMembers(managerId: string) {
    const teamMembers = await this.userRepository
      .createQueryBuilder('user')
      .where('user.reportingManagerId = :managerId', { managerId })
      .andWhere('user.role = :role', { role: 'EMPLOYEE' })
      .select(['user.id', 'user.fullName', 'user.employeeId', 'user.department', 'user.email'])
      .getMany();

    return teamMembers;
  }

  private async findExpenseByIdOrExpenseId(expenseId: string): Promise<Expense> {
    let expense = await this.expenseRepository.findOne({ where: { id: expenseId } });

    if (!expense) {
      expense = await this.expenseRepository.findOne({ where: { expenseId } });
    }

    if (!expense) {
      throw new NotFoundException('Expense not found');
    }

    return expense;
  }
}
