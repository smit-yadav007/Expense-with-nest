import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like, Between } from 'typeorm';
import { Expense, Receipt, ApprovalTimeline } from '../database/entities/expense.entity';
import { User } from '../database/entities/user.entity';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { UpdateExpenseDto } from './dto/update-expense.dto';
import { QueryExpensesDto } from './dto/query-expenses.dto';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class ExpensesService {
  constructor(
    @InjectRepository(Expense)
    private expenseRepository: Repository<Expense>,
    @InjectRepository(User)
    private userRepository: Repository<User>
  ) {}

  async createExpense(
    createExpenseDto: CreateExpenseDto,
    userId: string,
    files?: Express.Multer.File[] | { [fieldname: string]: Express.Multer.File[] }
  ) {
    console.log('Creating expense with data:', createExpenseDto);
    console.log('User ID:', userId);

    const { title, category, amount, expenseDate, businessPurpose, status } = createExpenseDto;

    // Validate required fields
    if (!title || !category || !amount || !expenseDate || !businessPurpose) {
      console.log('Missing fields validation failed:', {
        title: !!title,
        category: !!category,
        amount: !!amount,
        expenseDate: !!expenseDate,
        businessPurpose: !!businessPurpose,
      });
      throw new BadRequestException(
        'Missing required fields: title, category, amount, expenseDate, businessPurpose'
      );
    }

    // Prepare expense data
    let finalStatus = status === 'SUBMIT' ? 'PENDING_MANAGER' : 'DRAFT';
    let managerId = null;
    let approvalTimeline: ApprovalTimeline[] = [];

    if (status === 'SUBMIT') {
      // Fetch employee to get reporting manager
      const employee = await this.userRepository.findOne({
        where: { id: userId },
        relations: ['reportingManager'],
      });

      if (!employee) {
        throw new NotFoundException('Employee not found');
      }

      console.log('Employee data:', {
        id: employee.id,
        reportingManagerId: employee.reportingManagerId,
        reportingManager: employee.reportingManager,
      });

      if (!employee.reportingManagerId) {
        throw new BadRequestException(
          'Cannot submit expense: No reporting manager assigned. Please contact your administrator to assign a manager before submitting expenses.'
        );
      }

      managerId = employee.reportingManager.id;

      // Add approval timeline entry
      approvalTimeline.push({
        action: 'SUBMITTED',
        by: userId,
        comment: 'Expense submitted for manager approval',
        date: new Date(),
      });
    }

    // Prepare receipts array if files are provided
    const receipts: Receipt[] = [];
    let filesArray: Express.Multer.File[] = [];

    if (files) {
      if (Array.isArray(files)) {
        filesArray = files;
      } else {
        filesArray = Object.values(files).flat();
      }

      filesArray.forEach((file: Express.Multer.File) => {
        receipts.push({
          fileName: file.originalname,
          url: file.path, // For now using local path, will be replaced with Cloudinary URL
          publicId: file.filename,
          fileSize: file.size,
          fileType: file.mimetype,
        });
      });
    }

    // Generate expense ID
    const expenseId = await this.generateExpenseId();

    // Create expense
    const expense = this.expenseRepository.create({
      expenseId,
      ...createExpenseDto,
      status: finalStatus,
      employeeId: userId,
      managerId,
      receipts,
      approvalTimeline,
    });

    const savedExpense = await this.expenseRepository.save(expense);

    // TODO: Send notification if submitted
    // TODO: Validate against policies if submitted

    return savedExpense;
  }

  async getMyExpenses(userId: string, query: QueryExpensesDto) {
    const {
      status,
      search,
      sortBy = 'date',
      sortOrder = 'desc',
      page = 1,
      limit = 10,
      fromDate,
      toDate,
    } = query;

    const queryBuilder = this.expenseRepository
      .createQueryBuilder('expense')
      .leftJoinAndSelect('expense.employee', 'employee')
      .leftJoinAndSelect('expense.manager', 'manager')
      .where('expense.employeeId = :userId', { userId });

    // Apply filters
    if (status) {
      queryBuilder.andWhere('expense.status = :status', { status });
    }

    if (search) {
      queryBuilder.andWhere(
        '(expense.title ILIKE :search OR expense.vendor ILIKE :search OR expense.expenseId ILIKE :search)',
        { search: `%${search}%` }
      );
    }

    if (fromDate || toDate) {
      const dateFilter: any = {};
      if (fromDate) {
        dateFilter.gte = new Date(fromDate);
      }
      if (toDate) {
        dateFilter.lte = new Date(toDate);
      }
      queryBuilder.andWhere('expense.expenseDate BETWEEN :fromDate AND :toDate', {
        fromDate: fromDate || new Date('1900-01-01'),
        toDate: toDate || new Date('2100-12-31'),
      });
    }

    // Apply sorting
    if (sortBy === 'amount') {
      queryBuilder.orderBy('expense.amount', sortOrder.toUpperCase() as 'ASC' | 'DESC');
    } else {
      queryBuilder.orderBy('expense.expenseDate', sortOrder.toUpperCase() as 'ASC' | 'DESC');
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

  async getExpenseById(expenseId: string, user: { id: string; role: string }) {
    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    let expense = null;

    // Try to find by UUID if the format matches
    if (uuidRegex.test(expenseId)) {
      expense = await this.expenseRepository
        .createQueryBuilder('expense')
        .leftJoinAndSelect('expense.employee', 'employee')
        .leftJoinAndSelect('expense.manager', 'manager')
        .leftJoinAndSelect('expense.finance', 'finance')
        .where('expense.id = :expenseId', { expenseId })
        .getOne();
    }

    // If not found by UUID, try by expenseId
    if (!expense) {
      expense = await this.expenseRepository
        .createQueryBuilder('expense')
        .leftJoinAndSelect('expense.employee', 'employee')
        .leftJoinAndSelect('expense.manager', 'manager')
        .leftJoinAndSelect('expense.finance', 'finance')
        .where('expense.expenseId = :expenseId', { expenseId })
        .getOne();
    }

    if (!expense) {
      throw new NotFoundException('Expense not found');
    }

    // Authorization checks
    if (user.role === 'EMPLOYEE') {
      if (expense.employeeId !== user.id) {
        throw new ForbiddenException('Access denied');
      }
    } else if (user.role === 'MANAGER') {
      if (expense.managerId !== user.id) {
        throw new ForbiddenException('Access denied');
      }
    }
    // FINANCE and ADMIN are allowed

    return {
      expense,
      employee: expense.employee,
      manager: expense.manager,
      finance: expense.finance,
    };
  }

  async updateDraftExpense(
    id: string,
    userId: string,
    updateExpenseDto: UpdateExpenseDto,
    files?: Express.Multer.File[] | { [fieldname: string]: Express.Multer.File[] }
  ) {
    const expense = await this.expenseRepository.findOne({ where: { id } });

    if (!expense) {
      throw new NotFoundException('Expense not found');
    }

    if (expense.employeeId !== userId) {
      throw new ForbiddenException('Access denied');
    }

    if (expense.status !== 'DRAFT') {
      throw new BadRequestException('Only drafts can be edited');
    }

    // Update allowed fields
    Object.assign(expense, updateExpenseDto);

    // Handle new receipts if files are provided
    if (files) {
      let filesArray: Express.Multer.File[] = [];

      if (Array.isArray(files)) {
        filesArray = files;
      } else {
        filesArray = Object.values(files).flat();
      }

      const newReceipts: Receipt[] = filesArray.map((file: Express.Multer.File) => ({
        fileName: file.originalname,
        url: file.path,
        publicId: file.filename,
        fileSize: file.size,
        fileType: file.mimetype,
      }));

      expense.receipts = [...(expense.receipts || []), ...newReceipts];
    }

    return await this.expenseRepository.save(expense);
  }

  async deleteDraftExpense(id: string, userId: string) {
    const expense = await this.expenseRepository.findOne({ where: { id } });

    if (!expense) {
      throw new NotFoundException('Expense not found');
    }

    if (expense.employeeId !== userId) {
      throw new ForbiddenException('Access denied');
    }

    if (expense.status !== 'DRAFT') {
      throw new BadRequestException('Only drafts can be deleted');
    }

    // TODO: Delete receipts from Cloudinary
    await this.expenseRepository.delete(id);
  }

  async updateClarificationExpense(
    id: string,
    userId: string,
    updateExpenseDto: UpdateExpenseDto,
    files?: Express.Multer.File[] | { [fieldname: string]: Express.Multer.File[] }
  ) {
    const expense = await this.expenseRepository.findOne({ where: { id } });

    if (!expense) {
      throw new NotFoundException('Expense not found');
    }

    if (expense.employeeId !== userId) {
      throw new ForbiddenException('Access denied');
    }

    if (expense.status !== 'CLARIFICATION_REQUESTED') {
      throw new BadRequestException(
        'Only expenses with clarification requested status can be updated'
      );
    }

    // Update allowed fields
    Object.assign(expense, updateExpenseDto);

    // Handle new receipts if files are provided
    if (files) {
      let filesArray: Express.Multer.File[] = [];

      if (Array.isArray(files)) {
        filesArray = files;
      } else {
        filesArray = Object.values(files).flat();
      }

      const newReceipts: Receipt[] = filesArray.map((file: Express.Multer.File) => ({
        fileName: file.originalname,
        url: file.path,
        publicId: file.filename,
        fileSize: file.size,
        fileType: file.mimetype,
      }));

      expense.receipts = [...(expense.receipts || []), ...newReceipts];
    }

    // Add approval timeline entry for clarification response
    expense.approvalTimeline = expense.approvalTimeline || [];
    expense.approvalTimeline.push({
      action: 'CLARIFICATION_REQUESTED',
      by: userId,
      comment: 'Employee updated expense and added additional receipts',
      date: new Date(),
    });

    return await this.expenseRepository.save(expense);
  }

  private async generateExpenseId(): Promise<string> {
    const year = new Date().getFullYear();
    const prefix = `EXP-${year}-`;

    // Find the highest existing expenseId for the current year
    const lastExpense = await this.expenseRepository
      .createQueryBuilder('expense')
      .where('expense.expenseId LIKE :prefix', { prefix: `${prefix}%` })
      .orderBy('expense.expenseId', 'DESC')
      .select('expense.expenseId')
      .getOne();

    let sequence = 1;
    if (lastExpense && lastExpense.expenseId) {
      const lastSequence = parseInt(lastExpense.expenseId.split('-')[2]);
      if (!isNaN(lastSequence)) {
        sequence = lastSequence + 1;
      }
    }

    return `${prefix}${String(sequence).padStart(4, '0')}`;
  }
}
