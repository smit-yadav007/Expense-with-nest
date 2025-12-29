import { IsString, IsOptional, IsEnum, IsNotEmpty } from 'class-validator';
import { NotificationType } from '../../database/entities/notification.entity';

export class CreateNotificationDto {
  @IsString()
  @IsNotEmpty({ message: 'Title is required' })
  title!: string;

  @IsString()
  @IsNotEmpty({ message: 'Message is required' })
  message!: string;

  @IsEnum(['info', 'success', 'error', 'warning'], {
    message: 'Type must be one of: info, success, error, warning',
  })
  @IsOptional()
  type?: NotificationType;

  @IsString()
  @IsOptional()
  actionUrl?: string;
}
