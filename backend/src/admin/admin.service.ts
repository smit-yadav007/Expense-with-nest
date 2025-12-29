import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, CreateUserData, UpdateUserData } from '../database/entities/user.entity';
import { CreateAdminUserDto } from './dto/create-admin-user.dto';
import { Role } from '../common/enums/roles.enum';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>
  ) {}

  async getAllUsers(query: { role?: string; page?: number; limit?: number; search?: string }) {
    const { role, page = 1, limit = 10, search } = query;

    const queryBuilder = this.userRepository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.reportingManager', 'reportingManager');

    if (role) {
      queryBuilder.andWhere('user.role = :role', { role });
    }

    if (search) {
      queryBuilder.andWhere(
        '(user.fullName ILIKE :search OR user.email ILIKE :search OR user.employeeId ILIKE :search)',
        { search: `%${search}%` }
      );
    }

    queryBuilder.orderBy('user.createdAt', 'DESC');

    const skip = (page - 1) * limit;
    queryBuilder.skip(skip).take(limit);

    const [users, total] = await queryBuilder.getManyAndCount();

    return {
      users,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    };
  }

  async createUser(createUserDto: CreateAdminUserDto) {
    const { email, password, role, reportingManagerId, ...userData } = createUserDto;

    // Check if user already exists
    const existingUser = await this.userRepository.findOne({ where: { email } });
    if (existingUser) {
      throw new BadRequestException('User with this email already exists');
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Handle reporting manager assignment
    if (reportingManagerId) {
      const manager = await this.userRepository.findOne({
        where: { id: reportingManagerId, role: Role.MANAGER },
      });
      if (!manager) {
        throw new BadRequestException('Invalid reporting manager ID');
      }
    }

    // Generate employee ID if not provided
    const employeeId = userData.employeeId || (await this.generateEmployeeId());

    const user = this.userRepository.create({
      ...userData,
      email,
      password: hashedPassword,
      role: role || Role.EMPLOYEE,
      employeeId,
      reportingManagerId,
      isVerified: true, // Admin-created users are pre-verified
    } as CreateUserData);

    return await this.userRepository.save(user);
  }

  async getUserById(userId: string) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: ['reportingManager'],
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async updateUser(userId: string, updateData: UpdateUserData) {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Hash password if provided
    if (updateData.password) {
      (updateData as any).password = await bcrypt.hash(updateData.password, 10);
    }

    Object.assign(user, updateData);
    return await this.userRepository.save(user);
  }

  async deleteUser(userId: string) {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Check if user has expenses or other dependencies
    // For now, we'll allow deletion, but in production you might want to soft delete
    await this.userRepository.delete(userId);

    return { message: 'User deleted successfully' };
  }

  async resetPassword(userId: string, newPassword: string) {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    await this.userRepository.save(user);

    return { message: 'Password reset successfully' };
  }

  async assignManager(userId: string, managerId: string) {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    console.log(userId, managerId);

    const manager = await this.userRepository.findOne({
      where: { id: managerId, role: Role.MANAGER },
    });
    if (!manager) {
      throw new BadRequestException('Invalid manager ID');
    }

    // Update the reporting manager ID
    await this.userRepository.update({ id: userId }, { reportingManagerId: manager.id });

    // Fetch and return the updated user with relations
    return await this.userRepository.findOne({
      where: { id: userId },
      relations: ['reportingManager'],
    });
  }

  async verifyUserEmail(userId: string) {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    user.isVerified = true;
    user.verificationToken = undefined;
    user.verificationTokenExpiry = undefined;
    return await this.userRepository.save(user);
  }

  async updateUserRole(userId: string, role: string) {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const validRoles = [Role.ADMIN, Role.MANAGER, Role.FINANCE, Role.EMPLOYEE];
    if (!validRoles.includes(role as Role)) {
      throw new BadRequestException('Invalid role');
    }

    user.role = role as Role;
    return await this.userRepository.save(user);
  }

  async getUserStats() {
    const totalUsers = await this.userRepository.count();
    const adminUsers = await this.userRepository.count({ where: { role: Role.ADMIN } });
    const managerUsers = await this.userRepository.count({ where: { role: Role.MANAGER } });
    const financeUsers = await this.userRepository.count({ where: { role: Role.FINANCE } });
    const employeeUsers = await this.userRepository.count({ where: { role: Role.EMPLOYEE } });
    const verifiedUsers = await this.userRepository.count({ where: { isVerified: true } });

    return {
      totalUsers,
      adminUsers,
      managerUsers,
      financeUsers,
      employeeUsers,
      verifiedUsers,
      unverifiedUsers: totalUsers - verifiedUsers,
    };
  }

  private async generateEmployeeId(): Promise<string> {
    const year = new Date().getFullYear();
    const prefix = `EMP-${year}-`;

    // Find the highest existing employeeId for the current year
    const lastUser = await this.userRepository
      .createQueryBuilder('user')
      .where('user.employeeId LIKE :prefix', { prefix: `${prefix}%` })
      .orderBy('user.employeeId', 'DESC')
      .select('user.employeeId')
      .getOne();

    let sequence = 1;
    if (lastUser && lastUser.employeeId) {
      const lastSequence = parseInt(lastUser.employeeId.split('-')[2]);
      if (!isNaN(lastSequence)) {
        sequence = lastSequence + 1;
      }
    }

    return `${prefix}${String(sequence).padStart(4, '0')}`;
  }
}
