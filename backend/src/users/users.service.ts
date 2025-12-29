import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../database/entities/user.entity';
import { Role } from '../common/enums/roles.enum';
import { CreateUserDto } from './dto/create-user.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>
  ) {}

  async getAllUsers(
    options: {
      search?: string;
      role?: string;
      page?: number;
      limit?: number;
    } = {}
  ) {
    const { search, role, page, limit } = options;

    const queryOptions: any = {
      relations: ['reportingManager'],
    };

    if (role && role !== 'ALL') {
      queryOptions.where = { role };
    }

    const users = await this.userRepository.find(queryOptions);

    // Filter by search if provided
    let filteredUsers = users;
    if (search) {
      filteredUsers = users.filter(
        user =>
          user.fullName.toLowerCase().includes(search.toLowerCase()) ||
          user.email.toLowerCase().includes(search.toLowerCase())
      );
    }

    // Sort by name
    filteredUsers.sort((a, b) => a.fullName.localeCompare(b.fullName));

    // Apply pagination
    const skip = page && limit ? (page - 1) * limit : 0;
    const limitValue = limit || 10;
    const paginatedUsers = filteredUsers.slice(skip, skip + limitValue);

    return {
      data: paginatedUsers.map(user => {
        const transformedUser: any = {
          fullName: user.fullName,
          email: user.email,
          role: user.role,
          isVerified: user.isVerified,
          department: user.department,
          employeeId: user.employeeId,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
          reportingManagerId: user.reportingManagerId,
          reportingManager: user.reportingManager,
          _id: user.id,
        };
        return transformedUser;
      }),
      total: filteredUsers.length,
      page: page || 1,
      limit: limitValue,
      totalPages: Math.ceil(filteredUsers.length / limitValue),
    };
  }

  async getManagers() {
    const managers = await this.userRepository.find({
      where: { role: Role.MANAGER },
      relations: ['reportingManager'],
      order: { fullName: 'ASC' },
    });

    return managers.map(manager => {
      const transformedManager: any = {
        fullName: manager.fullName,
        email: manager.email,
        role: manager.role,
        isVerified: manager.isVerified,
        department: manager.department,
        employeeId: manager.employeeId,
        createdAt: manager.createdAt,
        updatedAt: manager.updatedAt,
        reportingManagerId: manager.reportingManagerId,
        reportingManager: manager.reportingManager,
        _id: manager.id,
      };
      return transformedManager;
    });
  }

  async createUser(data: CreateUserDto) {
    const existingUser = await this.userRepository.findOne({ where: { email: data.email } });
    if (existingUser) {
      throw new BadRequestException('Email already exists');
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);

    const userData: Partial<User> = {
      fullName: data.fullName,
      email: data.email,
      password: hashedPassword,
      role: data.role,
      isVerified: true, // Admin-created users are pre-verified
    };

    if (data.department) {
      userData.department = data.department;
    }
    if (data.employeeId) {
      userData.employeeId = data.employeeId;
    }
    if (data.reportingManager) {
      userData.reportingManagerId = data.reportingManager;
    }

    const user = this.userRepository.create(userData);
    await this.userRepository.save(user);

    const savedUser = await this.userRepository.findOne({
      where: { id: user.id },
      relations: ['reportingManager'],
      select: [
        'id',
        'fullName',
        'email',
        'role',
        'isVerified',
        'department',
        'employeeId',
        'createdAt',
        'updatedAt',
      ],
    });

    if (savedUser) {
      return {
        ...savedUser,
        _id: savedUser.id,
      };
    } else {
      throw new Error('Failed to save user');
    }
  }

  async getUserById(id: string) {
    const user = await this.userRepository.findOne({
      where: { id },
      relations: ['reportingManager'],
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const transformedUser: any = {
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      isVerified: user.isVerified,
      department: user.department,
      employeeId: user.employeeId,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      reportingManagerId: user.reportingManagerId,
      reportingManager: user.reportingManager,
      _id: user.id,
    };
    return transformedUser;
  }

  async updateUser(id: string, updateData: Partial<User>) {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const allowedFields = ['fullName', 'role', 'department', 'reportingManagerId', 'isVerified'];

    const updates: any = {};

    for (const field of allowedFields) {
      if ((updateData as any)[field] !== undefined) {
        updates[field] = (updateData as any)[field];
      }
    }

    await this.userRepository.update(id, updates);

    const updatedUser = await this.userRepository.findOne({
      where: { id },
      relations: ['reportingManager'],
      select: [
        'id',
        'fullName',
        'email',
        'role',
        'isVerified',
        'department',
        'employeeId',
        'createdAt',
        'updatedAt',
      ],
    });

    if (updatedUser) {
      return {
        ...updatedUser,
        _id: updatedUser.id,
      };
    } else {
      throw new NotFoundException('Failed to update user');
    }
  }

  async deleteUser(id: string) {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    await this.userRepository.delete(id);
  }
}
