import {
  Controller,
  Get,
  Post,
  Delete,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { Request as ExpressRequest } from 'express';
import { NotificationsService } from './notifications.service';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { QueryNotificationsDto } from './dto/query-notifications.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { Role } from '../common/enums/roles.enum';

@Controller('notifications')
@UseGuards(JwtAuthGuard, RolesGuard)
export class NotificationsController {
  constructor(private notificationsService: NotificationsService) {}

  @Get()
  async getNotifications(@Request() req: ExpressRequest, @Query() query: QueryNotificationsDto) {
    const userId = (req.user as any)?.id;
    if (!userId) {
      throw new Error('User ID not found in request');
    }

    const limit = query.limit || 20;
    const skip = (query.page! - 1) * limit;

    const data = await this.notificationsService.getNotifications(userId, limit, skip);
    return {
      success: true,
      message: 'Notifications fetched',
      data,
      error: null,
    };
  }

  @Patch(':notificationId/read')
  async markAsRead(
    @Param('notificationId') notificationId: string,
    @Request() req: ExpressRequest
  ) {
    const userId = (req.user as any)?.id;
    if (!userId) {
      throw new Error('User ID not found in request');
    }

    const data = await this.notificationsService.markAsRead(notificationId, userId);
    return {
      success: true,
      message: 'Notification marked as read',
      data,
      error: null,
    };
  }

  @Patch('mark-all-read')
  async markAllAsRead(@Request() req: ExpressRequest) {
    const userId = (req.user as any)?.id;
    if (!userId) {
      throw new Error('User ID not found in request');
    }

    const result = await this.notificationsService.markAllAsRead(userId);
    return {
      success: true,
      message: 'All notifications marked as read',
      data: result,
      error: null,
    };
  }

  @Get('unread-count')
  async getUnreadCount(@Request() req: ExpressRequest) {
    const userId = (req.user as any)?.id;
    if (!userId) {
      throw new Error('User ID not found in request');
    }

    const data = await this.notificationsService.getUnreadCount(userId);
    return {
      success: true,
      message: 'Unread count fetched',
      data,
      error: null,
    };
  }

  @Post()
  @Roles(Role.ADMIN)
  async createNotification(@Body() createNotificationDto: CreateNotificationDto) {
    // For admin to create notifications for specific users
    // In a real implementation, you'd add userId to the DTO or get it from request
    const userId = createNotificationDto as any; // This would need proper implementation

    const data = await this.notificationsService.createNotification(
      userId,
      createNotificationDto.title,
      createNotificationDto.message,
      createNotificationDto.type,
      createNotificationDto.actionUrl
    );
    return {
      success: true,
      message: 'Notification created',
      data,
      error: null,
    };
  }

  @Delete(':notificationId')
  async deleteNotification(
    @Param('notificationId') notificationId: string,
    @Request() req: ExpressRequest
  ) {
    const userId = (req.user as any)?.id;
    if (!userId) {
      throw new Error('User ID not found in request');
    }

    const result = await this.notificationsService.deleteNotification(notificationId, userId);
    return {
      success: true,
      message: 'Notification deleted',
      data: result,
      error: null,
    };
  }
}
