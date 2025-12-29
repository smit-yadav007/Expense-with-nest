import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { Expense } from '../database/entities/expense.entity';
import { User } from '../database/entities/user.entity';
import { Category } from '../database/entities/category.entity';

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(Expense)
    private expenseRepository: Repository<Expense>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Category)
    private categoryRepository: Repository<Category>
  ) {}

  /**
   * Get employee reports (their own expenses)
   */
  async getEmployeeReport(
    employeeId: string,
    filters: {
      startDate?: Date;
      endDate?: Date;
      status?: string;
      category?: string;
      page?: number;
      limit?: number;
      reportType?: 'summary' | 'detailed' | 'monthly' | 'yearly';
    }
  ) {
    const queryBuilder = this.expenseRepository
      .createQueryBuilder('expense')
      .leftJoinAndSelect('expense.employee', 'employee')
      .where('expense.employeeId = :employeeId', { employeeId });

    if (filters.startDate || filters.endDate) {
      queryBuilder.andWhere('expense.createdAt BETWEEN :startDate AND :endDate', {
        startDate: filters.startDate || new Date('1900-01-01'),
        endDate: filters.endDate || new Date('2100-12-31'),
      });
    }

    if (filters.status) {
      queryBuilder.andWhere('expense.status = :status', { status: filters.status });
    }

    if (filters.category) {
      queryBuilder.andWhere('expense.category = :category', { category: filters.category });
    }

    const page = filters.page || 1;
    const limit = filters.limit || 10;
    const skip = (page - 1) * limit;

    queryBuilder.orderBy('expense.createdAt', 'DESC').skip(skip).take(limit);

    const [expenses, total] = await queryBuilder.getManyAndCount();

    // Calculate summary stats
    const summaryQuery = this.expenseRepository
      .createQueryBuilder('expense')
      .where('expense.employeeId = :employeeId', { employeeId });

    if (filters.startDate || filters.endDate) {
      summaryQuery.andWhere('expense.createdAt BETWEEN :startDate AND :endDate', {
        startDate: filters.startDate || new Date('1900-01-01'),
        endDate: filters.endDate || new Date('2100-12-31'),
      });
    }

    if (filters.status) {
      summaryQuery.andWhere('expense.status = :status', { status: filters.status });
    }

    if (filters.category) {
      summaryQuery.andWhere('expense.category = :category', { category: filters.category });
    }

    const allExpenses = await summaryQuery.getMany();
    const totalAmount = allExpenses.reduce((sum, exp) => sum + Number(exp.amount), 0);
    const approvedAmount = allExpenses
      .filter(exp => ['PENDING_FINANCE', 'REIMBURSED'].includes(exp.status))
      .reduce((sum, exp) => sum + Number(exp.amount), 0);

    // Status breakdown - simplified to avoid column aliasing issues
    const statusBreakdown = await summaryQuery
      .select('expense.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .addSelect('SUM(expense.amount)', 'totalamount')
      .groupBy('expense.status')
      .getRawMany();

    // Map results to proper format
    const mappedStatusBreakdown = statusBreakdown.map(item => ({
      status: item.status,
      count: parseInt(item.count, 10),
      totalAmount: parseFloat(item.totalamount || 0),
    }));

    // Category breakdown
    const categoryBreakdown = await summaryQuery
      .select('expense.category', 'category')
      .addSelect('COUNT(*)', 'count')
      .addSelect('SUM(expense.amount)', 'totalamount')
      .addSelect('AVG(expense.amount)', 'avgamount')
      .groupBy('expense.category')
      .orderBy('totalamount', 'DESC')
      .getRawMany();

    // Map results to proper format
    const mappedCategoryBreakdown = categoryBreakdown.map(item => ({
      category: item.category,
      count: parseInt(item.count, 10),
      totalAmount: parseFloat(item.totalamount || 0),
      avgAmount: parseFloat(item.avgamount || 0),
    }));

    // Monthly summary
    const monthlySummary = await this.expenseRepository
      .createQueryBuilder('expense')
      .select('EXTRACT(YEAR FROM expense.createdAt)', 'year')
      .addSelect('EXTRACT(MONTH FROM expense.createdAt)', 'month')
      .addSelect('COUNT(*)', 'count')
      .addSelect('SUM(expense.amount)', 'totalamount')
      .addSelect('AVG(expense.amount)', 'avgamount')
      .where('expense.employeeId = :employeeId', { employeeId })
      .groupBy('EXTRACT(YEAR FROM expense.createdAt), EXTRACT(MONTH FROM expense.createdAt)')
      .orderBy('year', 'DESC')
      .addOrderBy('month', 'DESC')
      .limit(12)
      .getRawMany();

    // Map results to proper format
    const mappedMonthlySummary = monthlySummary.map(item => ({
      year: parseInt(item.year, 10),
      month: parseInt(item.month, 10),
      count: parseInt(item.count, 10),
      totalAmount: parseFloat(item.totalamount || 0),
      avgAmount: parseFloat(item.avgamount || 0),
    }));

    // Yearly summary
    const yearlySummary = await this.expenseRepository
      .createQueryBuilder('expense')
      .select('EXTRACT(YEAR FROM expense.createdAt)', 'year')
      .addSelect('COUNT(*)', 'count')
      .addSelect('SUM(expense.amount)', 'totalamount')
      .addSelect('AVG(expense.amount)', 'avgamount')
      .where('expense.employeeId = :employeeId', { employeeId })
      .groupBy('EXTRACT(YEAR FROM expense.createdAt)')
      .orderBy('year', 'DESC')
      .limit(5)
      .getRawMany();

    // Map results to proper format
    const mappedYearlySummary = yearlySummary.map(item => ({
      year: parseInt(item.year, 10),
      count: parseInt(item.count, 10),
      totalAmount: parseFloat(item.totalamount || 0),
      avgAmount: parseFloat(item.avgamount || 0),
    }));

    return {
      expenses,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
      summary: {
        totalAmount,
        approvedAmount,
        pendingAmount: totalAmount - approvedAmount,
        totalExpenses: allExpenses.length,
      },
      breakdowns: {
        status: mappedStatusBreakdown,
        category: mappedCategoryBreakdown,
        monthly: mappedMonthlySummary,
        yearly: mappedYearlySummary,
      },
    };
  }

  /**
   * Get manager reports (team's expenses)
   */
  async getManagerReport(
    managerId: string,
    filters: {
      startDate?: Date;
      endDate?: Date;
      status?: string;
      category?: string;
      page?: number;
      limit?: number;
    }
  ) {
    const queryBuilder = this.expenseRepository
      .createQueryBuilder('expense')
      .leftJoinAndSelect('expense.employee', 'employee')
      .where('expense.managerId = :managerId', { managerId });

    if (filters.startDate || filters.endDate) {
      queryBuilder.andWhere('expense.createdAt BETWEEN :startDate AND :endDate', {
        startDate: filters.startDate || new Date('1900-01-01'),
        endDate: filters.endDate || new Date('2100-12-31'),
      });
    }

    if (filters.status) {
      queryBuilder.andWhere('expense.status = :status', { status: filters.status });
    }

    if (filters.category) {
      queryBuilder.andWhere('expense.category = :category', { category: filters.category });
    }

    const page = filters.page || 1;
    const limit = filters.limit || 10;
    const skip = (page - 1) * limit;

    queryBuilder.orderBy('expense.createdAt', 'DESC').skip(skip).take(limit);

    const [expenses, total] = await queryBuilder.getManyAndCount();

    // Team member breakdown
    const teamBreakdown = await this.expenseRepository
      .createQueryBuilder('expense')
      .leftJoin('expense.employee', 'employee')
      .select('employee.fullName', 'employeeName')
      .addSelect('COUNT(*)', 'count')
      .addSelect('SUM(expense.amount)', 'totalamount')
      .addSelect('AVG(expense.amount)', 'avgamount')
      .where('expense.managerId = :managerId', { managerId })
      .groupBy('employee.id')
      .orderBy('totalamount', 'DESC')
      .getRawMany();

    // Map results to proper format
    const mappedTeamBreakdown = teamBreakdown.map(item => ({
      employeeName: item.employeeName,
      count: parseInt(item.count, 10),
      totalAmount: parseFloat(item.totalamount || 0),
      avgAmount: parseFloat(item.avgamount || 0),
    }));

    // Status breakdown
    const statusBreakdown = await this.expenseRepository
      .createQueryBuilder('expense')
      .select('expense.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .addSelect('SUM(expense.amount)', 'totalamount')
      .where('expense.managerId = :managerId', { managerId })
      .groupBy('expense.status')
      .getRawMany();

    // Map results to proper format
    const mappedStatusBreakdown = statusBreakdown.map(item => ({
      status: item.status,
      count: parseInt(item.count, 10),
      totalAmount: parseFloat(item.totalamount || 0),
    }));

    return {
      expenses,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
      breakdowns: {
        team: mappedTeamBreakdown,
        status: mappedStatusBreakdown,
      },
    };
  }

  /**
   * Get finance reports (all expenses)
   */
  async getFinanceReport(filters: {
    startDate?: Date;
    endDate?: Date;
    status?: string;
    category?: string;
    department?: string;
    page?: number;
    limit?: number;
  }) {
    const queryBuilder = this.expenseRepository
      .createQueryBuilder('expense')
      .leftJoinAndSelect('expense.employee', 'employee')
      .leftJoinAndSelect('expense.finance', 'finance');

    if (filters.startDate || filters.endDate) {
      queryBuilder.andWhere('expense.createdAt BETWEEN :startDate AND :endDate', {
        startDate: filters.startDate || new Date('1900-01-01'),
        endDate: filters.endDate || new Date('2100-12-31'),
      });
    }

    if (filters.status) {
      queryBuilder.andWhere('expense.status = :status', { status: filters.status });
    }

    if (filters.category) {
      queryBuilder.andWhere('expense.category = :category', { category: filters.category });
    }

    if (filters.department) {
      queryBuilder.andWhere('employee.department = :department', {
        department: filters.department,
      });
    }

    const page = filters.page || 1;
    const limit = filters.limit || 10;
    const skip = (page - 1) * limit;

    queryBuilder.orderBy('expense.createdAt', 'DESC').skip(skip).take(limit);

    const [expenses, total] = await queryBuilder.getManyAndCount();

    // Department breakdown
    const departmentBreakdown = await this.expenseRepository
      .createQueryBuilder('expense')
      .leftJoin('expense.employee', 'employee')
      .select('employee.department', 'department')
      .addSelect('COUNT(*)', 'count')
      .addSelect('SUM(expense.amount)', 'totalamount')
      .addSelect('AVG(expense.amount)', 'avgamount')
      .groupBy('employee.department')
      .orderBy('totalamount', 'DESC')
      .getRawMany();

    // Map results to proper format
    const mappedDepartmentBreakdown = departmentBreakdown.map(item => ({
      department: item.department,
      count: parseInt(item.count, 10),
      totalAmount: parseFloat(item.totalamount || 0),
      avgAmount: parseFloat(item.avgamount || 0),
    }));

    // Status breakdown
    const statusBreakdown = await this.expenseRepository
      .createQueryBuilder('expense')
      .select('expense.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .addSelect('SUM(expense.amount)', 'totalamount')
      .groupBy('expense.status')
      .getRawMany();

    // Map results to proper format
    const mappedStatusBreakdown = statusBreakdown.map(item => ({
      status: item.status,
      count: parseInt(item.count, 10),
      totalAmount: parseFloat(item.totalamount || 0),
    }));

    return {
      expenses,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
      breakdowns: {
        department: mappedDepartmentBreakdown,
        status: mappedStatusBreakdown,
      },
    };
  }

  /**
   * Get admin reports (system-wide)
   */
  async getAdminReport(filters: {
    startDate?: Date;
    endDate?: Date;
    role?: string;
    page?: number;
    limit?: number;
  }) {
    const userQuery = this.userRepository.createQueryBuilder('user');

    if (filters.startDate || filters.endDate) {
      userQuery.andWhere('user.createdAt BETWEEN :startDate AND :endDate', {
        startDate: filters.startDate || new Date('1900-01-01'),
        endDate: filters.endDate || new Date('2100-12-31'),
      });
    }

    if (filters.role) {
      userQuery.andWhere('user.role = :role', { role: filters.role });
    }

    const page = filters.page || 1;
    const limit = filters.limit || 10;
    const skip = (page - 1) * limit;

    userQuery.orderBy('user.createdAt', 'DESC').skip(skip).take(limit);

    const [users, total] = await userQuery.getManyAndCount();

    // Role breakdown
    const roleBreakdown = await this.userRepository
      .createQueryBuilder('user')
      .select('user.role', 'role')
      .addSelect('COUNT(*)', 'count')
      .groupBy('user.role')
      .getRawMany();

    // Department breakdown
    const departmentBreakdown = await this.userRepository
      .createQueryBuilder('user')
      .select('user.department', 'department')
      .addSelect('COUNT(*)', 'count')
      .groupBy('user.department')
      .orderBy('count', 'DESC')
      .getRawMany();

    return {
      users,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
      breakdowns: {
        role: roleBreakdown,
        department: departmentBreakdown,
      },
    };
  }

  /**
   * Export employee report to CSV
   */
  async generateEmployeeCSV(report: any): Promise<string> {
    const headers = [
      'Expense ID',
      'Title',
      'Amount',
      'Currency',
      'Category',
      'Status',
      'Created Date',
      'Updated Date',
    ];

    const rows = report.expenses.map((expense: any) => [
      expense.expenseId,
      expense.title,
      expense.amount,
      expense.currency,
      expense.category,
      expense.status,
      expense.createdAt,
      expense.updatedAt,
    ]);

    const csvContent = [headers, ...rows]
      .map((row: any[]) => row.map((field: any) => `"${field}"`).join(','))
      .join('\n');

    return csvContent;
  }

  /**
   * Export employee report to PDF
   */
  async generateEmployeePDF(report: any): Promise<Buffer> {
    // This is a simplified PDF generation
    // In a real implementation, you'd use a proper PDF library
    const pdfContent = `
      Employee Expense Report
      =======================
      
      Summary:
      - Total Expenses: ${report.summary.totalExpenses}
      - Total Amount: $${report.summary.totalAmount}
      - Approved Amount: $${report.summary.approvedAmount}
      
      Expense Details:
      ${report.expenses
        .map((exp: any) => `${exp.expenseId} - ${exp.title} - $${exp.amount} - ${exp.status}`)
        .join('\n')}
    `;

    return Buffer.from(pdfContent);
  }

  /**
   * Export manager report to Excel
   */
  async generateManagerExcel(report: any): Promise<Buffer> {
    // This is a simplified Excel generation
    // In a real implementation, you'd use a proper Excel library
    const excelContent = `
      Manager Team Report tard
      =======================
      
      Team Breakdown:
      ${report.breakdowns.team
        .map((team: any) => `${team.employeeName}: ${team.count} expenses, $${team.totalAmount}`)
        .join('\n')}
      
      Status Breakdown:
      ${report.breakdowns.status
        .map((status: any) => `${status.status}: ${status.count} expenses, $${status.totalAmount}`)
        .join('\n')}
    `;

    return Buffer.from(excelContent);
  }

  /**
   * Export finance report to Excel
   */
  async generateFinanceExcel(report: any): Promise<Buffer> {
    // This is a simplified Excel generation
    // In a real implementation, you'd use a proper Excel library
    const excelContent = `
      Finance Report
      ==============
      
      Department Breakdown:
      ${report.breakdowns.department
        .map((dept: any) => `${dept.department}: ${dept.count} expenses, $${dept.totalAmount}`)
        .join('\n')}
      
      Status Breakdown:
      ${report.breakdowns.status
        .map((status: any) => `${status.status}: ${status.count} expenses, $${status.totalAmount}`)
        .join('\n')}
    `;

    return Buffer.from(excelContent);
  }
}
