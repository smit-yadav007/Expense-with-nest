import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, Between } from 'typeorm';
import { User } from '../database/entities/user.entity';
import { Expense } from '../database/entities/expense.entity';
import { Category } from '../database/entities/category.entity';
import { Role } from '../common/enums/roles.enum';
import { subMonths, startOfMonth, endOfMonth, format } from 'date-fns';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Expense)
    private expenseRepository: Repository<Expense>,
    @InjectRepository(Category)
    private categoryRepository: Repository<Category>
  ) {}

  async getAdminStats() {
    const totalUsers = await this.userRepository.count();
    const totalExpenses = await this.expenseRepository.count();
    const currentMonth = new Date();
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);

    const monthlyStats = await this.getMonthlyStats();
    const categoryBreakdown = await this.getCategoryBreakdown();
    const roleBreakdown = await this.getRoleBreakdown();

    return {
      totalUsers,
      totalExpenses,
      monthlyStats,
      categoryBreakdown,
      roleBreakdown,
    };
  }

  async getEmployeeStats(userId: string) {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const totalExpenses = await this.expenseRepository.count({
      where: { employeeId: userId },
    });

    const pendingApproval = await this.expenseRepository.count({
      where: {
        employeeId: userId,
        status: In(['PENDING_MANAGER', 'PENDING_FINANCE']),
      },
    });

    const approved = await this.expenseRepository.count({
      where: {
        employeeId: userId,
        status: 'APPROVED_MANAGER',
      },
    });

    const rejected = await this.expenseRepository.count({
      where: {
        employeeId: userId,
        status: 'REJECTED',
      },
    });

    const totalClaimed = await this.expenseRepository
      .createQueryBuilder('expense')
      .select('SUM(expense.amount)', 'total')
      .where('expense.employeeId = :userId', { userId })
      .getRawOne();

    const totalReimbursed = await this.expenseRepository
      .createQueryBuilder('expense')
      .select('SUM(expense.amount)', 'total')
      .where('expense.employeeId = :userId', { userId })
      .andWhere('expense.status = :status', { status: 'REIMBURSED' })
      .getRawOne();

    const recentExpenses = await this.expenseRepository.find({
      where: { employeeId: userId },
      order: { createdAt: 'DESC' },
      take: 5,
      relations: ['employee'],
    });

    const recentExpensesFormatted = recentExpenses.map(expense => ({
      _id: expense.id,
      title: expense.title,
      category: expense.category,
      expenseDate:
        expense.expenseDate instanceof Date
          ? expense.expenseDate.toISOString().split('T')[0]
          : new Date(expense.expenseDate).toISOString().split('T')[0],
      amount: expense.amount,
      status: expense.status,
      expenseId: expense.expenseId || `EXP-${expense.id.slice(-8)}`,
    }));

    return {
      totalExpenses,
      pendingApproval,
      approved,
      rejected,
      totalClaimed: parseFloat(totalClaimed?.total || '0'),
      totalReimbursed: parseFloat(totalReimbursed?.total || '0'),
      recentExpenses: recentExpensesFormatted,
    };
  }

  async getManagerStats(managerId: string) {
    const manager = await this.userRepository.findOne({ where: { id: managerId } });
    if (!manager) {
      throw new NotFoundException('Manager not found');
    }

    const currentMonth = new Date();
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);

    const teamMembers = await this.userRepository.find({
      where: { reportingManagerId: managerId },
    });

    const teamMemberIds = teamMembers.map(member => member.id);

    const pendingApprovals = await this.expenseRepository.count({
      where: {
        managerId: managerId,
        status: 'PENDING_MANAGER',
      },
    });

    const approvedThisMonth = await this.expenseRepository.count({
      where: {
        managerId: managerId,
        status: 'APPROVED_MANAGER',
        updatedAt: Between(monthStart, monthEnd),
      },
    });

    const rejectedThisMonth = await this.expenseRepository.count({
      where: {
        managerId: managerId,
        status: 'REJECTED',
        updatedAt: Between(monthStart, monthEnd),
      },
    });

    const totalPendingAmount = await this.expenseRepository
      .createQueryBuilder('expense')
      .select('SUM(expense.amount)', 'total')
      .where('expense.managerId = :managerId', { managerId })
      .andWhere('expense.status = :status', { status: 'PENDING_MANAGER' })
      .getRawOne();

    const teamSummary = await Promise.all(
      teamMembers.map(async member => {
        const totalExpenses = await this.expenseRepository.count({
          where: { employeeId: member.id },
        });

        const pendingExpenses = await this.expenseRepository.count({
          where: {
            employeeId: member.id,
            status: 'PENDING_MANAGER',
          },
        });

        return {
          _id: member.id,
          fullName: member.fullName,
          email: member.email,
          department: member.department || 'N/A',
          employeeId: member.employeeId || 'N/A',
          totalExpenses,
          pendingExpenses,
        };
      })
    );

    return {
      pendingApprovals,
      approvedThisMonth,
      rejectedThisMonth,
      totalPendingAmount: parseFloat(totalPendingAmount?.total || '0'),
      teamSummary,
    };
  }

  async getFinanceStats() {
    const currentMonth = new Date();
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);

    const pendingReimbursements = await this.expenseRepository.count({
      where: { status: 'PENDING_FINANCE' },
    });

    const totalToReimburse = await this.expenseRepository
      .createQueryBuilder('expense')
      .select('SUM(expense.amount)', 'total')
      .where('expense.status = :status', { status: 'PENDING_FINANCE' })
      .getRawOne();

    const reimbursedThisMonth = await this.expenseRepository
      .createQueryBuilder('expense')
      .select('SUM(expense.amount)', 'total')
      .where('expense.status = :status', { status: 'REIMBURSED' })
      .andWhere('expense.updatedAt BETWEEN :start AND :end', {
        start: monthStart,
        end: monthEnd,
      })
      .getRawOne();

    const pendingAmount = await this.expenseRepository
      .createQueryBuilder('expense')
      .select('SUM(expense.amount)', 'total')
      .where('expense.status = :status', { status: 'PENDING_FINANCE' })
      .getRawOne();

    const monthlyTrends = await this.getMonthlyTrends();

    return {
      pendingReimbursements,
      totalToReimburse: parseFloat(totalToReimburse?.total || '0'),
      reimbursedThisMonth: parseFloat(reimbursedThisMonth?.total || '0'),
      pendingAmount: parseFloat(pendingAmount?.total || '0'),
      monthlyTrends,
    };
  }

  private async getMonthlyTrends() {
    const result = [];
    const now = new Date();

    for (let i = 5; i >= 0; i--) {
      const date = subMonths(now, i);
      const monthStart = startOfMonth(date);
      const monthEnd = endOfMonth(date);
      const monthKey = format(monthStart, 'yyyy-MM');

      const totalAmountQuery = this.expenseRepository
        .createQueryBuilder('expense')
        .select('SUM(expense.amount)', 'totalAmount')
        .addSelect('COUNT(expense.id)', 'count')
        .where('expense.expenseDate BETWEEN :start AND :end', {
          start: monthStart,
          end: monthEnd,
        });

      const monthlyData = await totalAmountQuery.getRawOne();

      const reimbursedQuery = this.expenseRepository
        .createQueryBuilder('expense')
        .select('SUM(expense.amount)', 'reimbursed')
        .where('expense.expenseDate BETWEEN :start AND :end', {
          start: monthStart,
          end: monthEnd,
        })
        .andWhere('expense.status = :status', { status: 'REIMBURSED' });

      const reimbursedData = await reimbursedQuery.getRawOne();

      result.push({
        month: monthKey,
        totalAmount: parseFloat(monthlyData?.totalAmount || '0'),
        count: parseInt(monthlyData?.count || '0'),
        reimbursed: parseFloat(reimbursedData?.reimbursed || '0'),
      });
    }

    return result;
  }

  private async getMonthlyStats() {
    const result = [];
    const now = new Date();

    for (let i = 5; i >= 0; i--) {
      const date = subMonths(now, i);
      const monthStart = startOfMonth(date);
      const monthEnd = endOfMonth(date);
      const monthKey = format(monthStart, 'yyyy-MM');

      const query = this.expenseRepository
        .createQueryBuilder('expense')
        .select('COUNT(expense.id)', 'count')
        .addSelect('SUM(expense.amount)', 'total')
        .where('expense.expenseDate BETWEEN :start AND :end', {
          start: monthStart,
          end: monthEnd,
        });

      const data = await query.getRawOne();

      result.push({
        month: monthKey,
        count: parseInt(data?.count || '0'),
        total: parseFloat(data?.total || '0'),
      });
    }

    return result;
  }

  private async getCategoryBreakdown() {
    const categoryData = await this.expenseRepository
      .createQueryBuilder('expense')
      .select('expense.category', 'category')
      .addSelect('COUNT(expense.id)', 'count')
      .addSelect('SUM(expense.amount)', 'total')
      .groupBy('expense.category')
      .getRawMany();

    return categoryData.map((item: any) => ({
      category: item.category,
      count: parseInt(item.count),
      total: parseFloat(item.total),
    }));
  }

  private async getRoleBreakdown() {
    const roleData = await this.userRepository
      .createQueryBuilder('user')
      .select('user.role', 'role')
      .addSelect('COUNT(user.id)', 'count')
      .groupBy('user.role')
      .getRawMany();

    const roleBreakdown: { [key: string]: number } = {};
    roleData.forEach((item: any) => {
      roleBreakdown[item.role] = parseInt(item.count) || 0;
    });

    return roleBreakdown;
  }

  private async getUserMonthlyBreakdown(userId: string, months: number = 6) {
    const result = [];
    const now = new Date();

    for (let i = months - 1; i >= 0; i--) {
      const date = subMonths(now, i);
      const monthStart = startOfMonth(date);
      const monthEnd = endOfMonth(date);
      const monthKey = format(monthStart, 'yyyy-MM');

      const { total } = await this.expenseRepository
        .createQueryBuilder('expense')
        .select('SUM(expense.amount)', 'total')
        .where('expense.employeeId = :userId', { userId })
        .andWhere('expense.expenseDate BETWEEN :start AND :end', {
          start: monthStart,
          end: monthEnd,
        })
        .getRawOne();

      result.push({
        month: monthKey,
        total: parseFloat(total || '0'),
      });
    }

    return result;
  }
}
