import { Controller, Post, Get, Body, Param, Res, UseGuards, Request } from '@nestjs/common';
import { Response, Request as ExpressRequest } from 'express';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { VerifyEmailDto } from './dto/verify-email.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';

interface AuthenticatedRequest extends ExpressRequest {
  user: {
    id: string;
    email: string;
    role: string;
  };
}

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('register')
  async register(@Body() userData: RegisterDto) {
    const user = await this.authService.register(userData);
    return {
      success: true,
      message: 'User registered successfully',
      data: user,
      error: null,
    };
  }

  @Post('login')
  async login(@Body() loginData: LoginDto) {
    const result = await this.authService.login(loginData);
    return {
      success: true,
      message: 'Login successful',
      data: result,
      error: null,
    };
  }

  @Get('test/verify/:email')
  async testVerifyEmail(@Param('email') email: string) {
    try {
      const user = await this.authService.testVerifyEmail(email);
      return {
        success: true,
        message: 'User verified for testing',
        data: { email, isVerified: true },
        error: null,
      };
    } catch (error: any) {
      return {
        success: false,
        message: error.message || 'User not found',
        error: null,
      };
    }
  }

  @Get('verify-email/:token')
  async verifyEmail(@Param() params: VerifyEmailDto, @Res() res: Response) {
    try {
      await this.authService.verifyEmail(params.token);
      // Redirect to login page with success message
      res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:4200'}/login?verified=true`);
    } catch (error) {
      // Redirect to login page with error message
      res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:4200'}/login?verified=false`);
    }
  }

  @Post('resend-verification')
  async resendVerificationEmail(@Body('email') email: string) {
    const result = await this.authService.resendVerificationEmail(email);
    return {
      success: true,
      message: 'Verification email sent successfully',
      data: result,
      error: null,
    };
  }

  @Get('profile')
  @UseGuards(JwtAuthGuard)
  async getProfile(@Request() req: AuthenticatedRequest) {
    const userId = req.user?.id;
    if (!userId) {
      throw new Error('User ID not found in request');
    }

    const user = await this.authService.getProfile(userId);
    return {
      success: true,
      message: 'Profile retrieved successfully',
      data: user,
      error: null,
    };
  }
}
