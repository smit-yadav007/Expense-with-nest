import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../database/entities/user.entity';
import { Expense } from '../database/entities/expense.entity';
import { Category } from '../database/entities/category.entity';
import { Role } from '../common/enums/roles.enum';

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

  private async getMonthlyStats() {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const monthlyData = await this.expenseRepository
      .createQueryBuilder('expense')
      .select([
        "DATE_TRUNC('month', expense.createdAt) as month",
        'COUNT(*) as count',
        'SUM(expense.amount) as totalAmount',
        "SUM(CASE WHEN expense.status = 'APPROVED_MANAGER' THEN 1 ELSE 0 END) as approved",
        "SUM(CASE WHEN expense.status = 'REJECTED' THEN 1 ELSE 0 END) as rejected",
      ])
      .where('expense.createdAt >= :sixMonthsAgo', { sixMonthsAgo })
      .groupBy("DATE_TRUNC('month', expense.createdAt)")
      .orderBy('month', 'ASC')
      .getRawMany();

    return monthlyData.map(item => ({
      month: item.month,
      totalAmount: parseFloat(item.totalAmount) || 0,
      count: parseInt(item.count) || 0,
      approved: parseInt(item.approved) || 0,
      rejected: parseInt(item.rejected) || 0,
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
