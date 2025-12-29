import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { User } from '../database/entities/user.entity';
import { Role } from '../common/enums/roles.enum';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import { MailService } from '../mail/mail.service';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private jwtService: JwtService,
    private mailService: MailService
  ) {}

  async testVerifyEmail(email: string) {
    const user = await this.userRepository.findOne({ where: { email } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    user.isVerified = true;
    await this.userRepository.save(user);
    return user;
  }

  async register(data: RegisterDto) {
    const existingUser = await this.userRepository.findOne({ where: { email: data.email } });
    if (existingUser) {
      throw new BadRequestException('Email already exists');
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);
    const verificationToken = randomBytes(32).toString('hex');
    const verificationTokenExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    try {
      const user = new User();
      user.fullName = data.fullName;
      user.email = data.email;
      user.password = hashedPassword;
      user.verificationToken = verificationToken;
      user.verificationTokenExpiry = verificationTokenExpiry;
      user.role = data.role || Role.EMPLOYEE;
      if (data.department) user.department = data.department;
      if (data.employeeId) user.employeeId = data.employeeId;
      if (data.reportingManager) user.reportingManagerId = data.reportingManager;

      const savedUser = await this.userRepository.save(user);

      // Send verification email
      try {
        if (savedUser && savedUser.email) {
          await this.mailService.sendVerificationEmail(savedUser.email, verificationToken);
          // //console.log(`Verification email sent to ${savedUser.email}`);
        } else {
          console.error('Saved user or email is undefined:', savedUser);
        }
      } catch (emailError) {
        console.error('Failed to send verification email:', emailError);
        // Continue with registration even if email fails
      }

      // Return user without sensitive data and transform id to _id
      if (savedUser) {
        const {
          password,
          verificationToken: vt,
          verificationTokenExpiry: vte,
          id,
          ...userResponse
        } = savedUser;

        return { ...userResponse, _id: id };
      } else {
        throw new Error('Failed to save user');
      }
    } catch (error) {
      console.error('Error creating user:', error);
      throw new BadRequestException('Failed to create user');
    }
  }

  async login(data: LoginDto) {
    const user = await this.userRepository.findOne({
      where: { email: data.email },
      select: [
        'id',
        'fullName',
        'email',
        'password',
        'role',
        'isVerified',
        'department',
        'employeeId',
      ],
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (!user.isVerified) {
      throw new UnauthorizedException('Email not verified');
    }

    const isPasswordValid = await bcrypt.compare(data.password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const token = this.generateJwt(user);

    const { password, id, ...userResponse } = user;
    return { token, user: { ...userResponse, _id: id } };
  }

  async verifyEmail(token: string) {
    const user = await this.userRepository.findOne({
      where: {
        verificationToken: token,
        verificationTokenExpiry: { $gt: new Date() } as any,
      },
    });

    if (!user) {
      throw new BadRequestException('Invalid or expired verification token');
    }

    user.isVerified = true;
    user.verificationToken = undefined;
    user.verificationTokenExpiry = undefined;

    await this.userRepository.save(user);

    // TODO: Send welcome email

    const { password, verificationToken, verificationTokenExpiry, id, ...userResponse } = user;
    return { ...userResponse, _id: id };
  }

  async resendVerificationEmail(email: string) {
    const user = await this.userRepository.findOne({ where: { email } });

    if (!user) {
      // Generic error for security - don't reveal if email exists
      throw new BadRequestException('If email exists, a verification email has been sent');
    }

    if (user.isVerified) {
      throw new BadRequestException('User already verified');
    }

    const verificationToken = randomBytes(32).toString('hex');
    const verificationTokenExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    user.verificationToken = verificationToken;
    user.verificationTokenExpiry = verificationTokenExpiry;
    await this.userRepository.save(user);

    // TODO: Send verification email

    return { message: 'Verification email sent successfully' };
  }

  async getProfile(userId: string) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: ['reportingManager'],
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const { password, verificationToken, verificationTokenExpiry, id, ...userResponse } = user;
    return {
      ...userResponse,
      _id: id,
      reportingManager: user.reportingManager
        ? {
            id: user.reportingManager.id,
            fullName: user.reportingManager.fullName,
            email: user.reportingManager.email,
            role: user.reportingManager.role,
          }
        : null,
    };
  }

  private generateJwt(user: User) {
    const payload = {
      id: user.id,
      email: user.email,
      role: user.role,
    };

    return this.jwtService.sign(payload);
  }
}
