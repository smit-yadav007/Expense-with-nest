import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, Between } from 'typeorm';
import { User } from '../database/entities/user.entity';
import { Expense, ExpenseStatus } from '../database/entities/expense.entity';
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
    // Get total users
    const totalUsers = await this.userRepository.count();

    // Get total expenses
    const totalExpenses = await this.expenseRepository.count();

    // Get monthly stats for the last 6 months
    const monthlyStats = await this.getMonthlyStats();

    // Get category breakdown
    const categoryBreakdown = await this.getCategoryBreakdown();

    // Get role breakdown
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

    const now = new Date();
    const startOfCurrentMonth = startOfMonth(now);
    const endOfCurrentMonth = endOfMonth(now);

    // Get total expenses
    const totalExpenses = await this.expenseRepository.count({
      where: { user: { id: userId } }
    });

    // Get current month's expenses
    const currentMonthExpenses = await this.expenseRepository.find({
      where: {
        user: { id: userId },
        date: Between(startOfCurrentMonth, endOfCurrentMonth)
      },
      relations: ['category']
    });

    const totalAmount = currentMonthExpenses.reduce((sum, exp) => sum + parseFloat(exp.amount.toString()), 0);
    
    // Get expenses by status
    const expensesByStatus = await this.expenseRepository
      .createQueryBuilder('expense')
      .select('expense.status', 'status')
      .addSelect('COUNT(expense.id)', 'count')
      .where('expense.userId = :userId', { userId })
      .groupBy('expense.status')
      .getRawMany();

    // Get recent expenses
    const recentExpenses = await this.expenseRepository.find({
      where: { user: { id: userId } },
      order: { date: 'DESC' },
      take: 5,
      relations: ['category']
    });

    return {
      totalExpenses,
      currentMonthTotal: totalAmount,
      expensesByStatus: expensesByStatus.reduce((acc, { status, count }) => {
        acc[status] = parseInt(count, 10);
        return acc;
      }, {}),
      recentExpenses,
      monthlyBreakdown: await this.getUserMonthlyBreakdown(userId)
    };
  }

  async getManagerStats(managerId: string) {
    const manager = await this.userRepository.findOne({ 
      where: { id: managerId, role: Role.MANAGER },
      relations: ['teamMembers']
    });

    if (!manager) {
      throw new NotFoundException('Manager not found');
    }

    const teamMemberIds = manager.teamMembers.map(member => member.id);
    const now = new Date();
    const startOfCurrentMonth = startOfMonth(now);
    const endOfCurrentMonth = endOfMonth(now);

    // Get pending approvals
    const pendingApprovals = await this.expenseRepository.count({
      where: {
        user: { id: In(teamMemberIds) },
        status: ExpenseStatus.PENDING
      }
    });

    // Get team expenses for current month
    const teamExpenses = await this.expenseRepository.find({
      where: {
        user: { id: In(teamMemberIds) },
        date: Between(startOfCurrentMonth, endOfCurrentMonth)
      },
      relations: ['user', 'category']
    });

    const totalTeamExpenses = teamExpenses.reduce(
      (sum, exp) => sum + parseFloat(exp.amount.toString()), 0
    );

    // Get expenses by status for the team
    const teamExpensesByStatus = await this.expenseRepository
      .createQueryBuilder('expense')
      .select('expense.status', 'status')
      .addSelect('COUNT(expense.id)', 'count')
      .where('expense.userId IN (:...teamMemberIds)', { teamMemberIds })
      .groupBy('expense.status')
      .getRawMany();

    return {
      teamSize: teamMemberIds.length,
      pendingApprovals,
      totalTeamExpenses,
      teamExpensesByStatus: teamExpensesByStatus.reduce((acc, { status, count }) => {
        acc[status] = parseInt(count, 10);
        return acc;
      }, {}),
      recentTeamExpenses: teamExpenses
        .sort((a, b) => b.date.getTime() - a.date.getTime())
        .slice(0, 5)
    };
  }

  async getFinanceStats() {
    const now = new Date();
    const startOfCurrentMonth = startOfMonth(now);
    const endOfCurrentMonth = endOfMonth(now);

    // Get total expenses for current month
    const currentMonthExpenses = await this.expenseRepository.find({
      where: {
        status: ExpenseStatus.APPROVED,
        date: Between(startOfCurrentMonth, endOfCurrentMonth)
      }
    });

    const totalAmount = currentMonthExpenses.reduce(
      (sum, exp) => sum + parseFloat(exp.amount.toString()), 0
    );

    // Get expenses by category for current month
    const expensesByCategory = await this.expenseRepository
      .createQueryBuilder('expense')
      .select('category.name', 'category')
      .addSelect('SUM(expense.amount)', 'total')
      .innerJoin('expense.category', 'category')
      .where('expense.status = :status', { status: ExpenseStatus.APPROVED })
      .andWhere('expense.date BETWEEN :start AND :end', {
        start: startOfCurrentMonth,
        end: endOfCurrentMonth
      })
      .groupBy('category.name')
      .getRawMany();

    // Get pending reimbursements
    const pendingReimbursements = await this.expenseRepository.count({
      where: { status: ExpenseStatus.APPROVED, isReimbursed: false }
    });

    // Get total pending amount
    const pendingReimbursementAmount = await this.expenseRepository
      .createQueryBuilder('expense')
      .select('SUM(expense.amount)', 'total')
      .where('expense.status = :status', { status: ExpenseStatus.APPROVED })
      .andWhere('expense.isReimbursed = :reimbursed', { reimbursed: false })
      .getRawOne();

    return {
      currentMonthTotal: totalAmount,
      pendingReimbursements,
      pendingReimbursementAmount: parseFloat(pendingReimbursementAmount?.total || '0'),
      expensesByCategory,
      monthlyBreakdown: await this.getMonthlyBreakdown(6, ExpenseStatus.APPROVED)
    };
  }
  }

  private async getMonthlyBreakdown(months: number = 6, status?: ExpenseStatus) {
    const result = [];
    const now = new Date();
    
    for (let i = months - 1; i >= 0; i--) {
      const date = subMonths(now, i);
      const monthStart = startOfMonth(date);
      const monthEnd = endOfMonth(date);
      const monthKey = format(monthStart, 'yyyy-MM');
      
      const query = this.expenseRepository
        .createQueryBuilder('expense')
        .select('SUM(expense.amount)', 'total')
        .where('expense.date BETWEEN :start AND :end', {
          start: monthStart,
          end: monthEnd
        });
      
      if (status) {
        query.andWhere('expense.status = :status', { status });
      }
      
      const { total } = await query.getRawOne();
      
      result.push({
        month: monthKey,
        total: parseFloat(total || '0')
      });
    }
    
    return result;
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
        .where('expense.userId = :userId', { userId })
        .andWhere('expense.date BETWEEN :start AND :end', {
          start: monthStart,
          end: monthEnd
        })
        .getRawOne();
      
      result.push({
        month: monthKey,
        total: parseFloat(total || '0')
      });
    }
    
    return result;
  }

  private async getMonthlyStats() {
    const sixMonthsAgo = subMonths(new Date(), 6);

    const monthlyData = await this.expenseRepository
      .createQueryBuilder('expense')
      .select("TO_CHAR(expense.date, 'YYYY-MM') as month")
      .addSelect('COUNT(expense.id)', 'count')
      .addSelect('SUM(expense.amount)', 'total')
      .where('expense.date >= :sixMonthsAgo', { sixMonthsAgo })
      .groupBy("TO_CHAR(expense.date, 'YYYY-MM')")
      .orderBy("month", "ASC")
      .getRawMany();

    return monthlyData.map((data) => ({
      month: data.month,
      count: parseInt(data.count, 10),
      total: parseFloat(data.total) || 0,
    }));
  }

  private async getCategoryBreakdown() {
    const categoryData = await this.expenseRepository
      .createQueryBuilder('expense')
      .select([
        'expense.category as category',
        'COUNT(*) as count',
        'SUM(expense.amount) as totalAmount',
      ])
      .groupBy('expense.category')
      .orderBy('totalAmount', 'DESC')
      .getRawMany();

    return categoryData.map(item => ({
      category: item.category || 'Uncategorized',
      count: parseInt(item.count) || 0,
      totalAmount: parseFloat(item.totalAmount) || 0,
    }));
  }

  private async getRoleBreakdown() {
    const roleData = await this.userRepository
      .createQueryBuilder('user')
      .select('user.role', 'role')
      .addSelect('COUNT(*)', 'count')
      .groupBy('user.role')
      .getRawMany();

    const roleBreakdown: { [key: string]: number } = {};
    roleData.forEach(item => {
      roleBreakdown[item.role] = parseInt(item.count) || 0;
    });

    return roleBreakdown;
  }
}
