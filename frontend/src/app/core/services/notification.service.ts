import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';

export interface Notification {
  _id: string;
  userId: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'error' | 'warning';
  isRead: boolean;
  actionUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationResponse {
  notifications: Notification[];
  pagination: {
    total: number;
    limit: number;
    skip: number;
  };
  unreadCount: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  error: null;
}

@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  private apiUrl = 'http://localhost:5000/api/v1/notifications';

  constructor(private http: HttpClient) {}

  /**
   * Fetch paginated notifications for current user
   */
  getNotifications(page: number = 1, limit: number = 20): Observable<NotificationResponse> {
    //console.log('Fetching notifications from:', `${this.apiUrl}?page=${page}&limit=${limit}`);
    return this.http
      .get<ApiResponse<NotificationResponse>>(`${this.apiUrl}?page=${page}&limit=${limit}`)
      .pipe(
        map((response) => {
          //console.log('Raw notification response:', response);
          //console.log('Extracted notification data:', response.data);
          return response.data;
        }),
      );
  }

  /**
   * Mark a single notification as read
   */
  markAsRead(notificationId: string): Observable<Notification> {
    return this.http
      .patch<ApiResponse<Notification>>(`${this.apiUrl}/${notificationId}/read`, {})
      .pipe(map((response) => response.data));
  }

  /**
   * Mark all unread notifications as read
   */
  markAllAsRead(): Observable<{ modifiedCount: number }> {
    return this.http
      .patch<ApiResponse<{ modifiedCount: number }>>(`${this.apiUrl}/mark-all-read`, {})
      .pipe(map((response) => response.data));
  }
}
