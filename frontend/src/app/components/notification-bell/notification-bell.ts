import { Component, OnInit, signal, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NotificationService, Notification } from '../../core/services/notification.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-notification-bell',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './notification-bell.html',
  styleUrl: './notification-bell.css',
})
export class NotificationBellComponent implements OnInit {
  notifications = signal<Notification[]>([]);
  unreadCount = signal(0);
  showDropdown = signal(false);
  loading = signal(false);
  error = signal<string | null>(null);

  // Computed recent notifications (last 5)
  recentNotifications = computed(() => this.notifications().slice(0, 5));

  constructor(
    private notificationService: NotificationService,
    private router: Router,
  ) {
    // Auto-refresh notifications every 30 seconds
    effect(() => {
      const interval = setInterval(() => this.loadNotifications(), 30000);
      return () => clearInterval(interval);
    });
  }

  ngOnInit() {
    this.loadNotifications();
  }

  loadNotifications() {
    this.loading.set(true);
    this.error.set(null);

    // //console.log('Loading notifications...');

    this.notificationService.getNotifications(1, 20).subscribe({
      next: (response) => {
        // //console.log('Notifications received:', response);
        this.notifications.set(response.notifications);
        this.unreadCount.set(response.unreadCount);
        this.loading.set(false);
        // //console.log(
        //   'Notifications set:',
        //   response.notifications.length,
        //   'Unread count:',
        //   response.unreadCount,
        // );
      },
      error: (err) => {
        console.error('Error loading notifications:', err);
        this.error.set('Failed to load notifications');
        this.loading.set(false);
      },
    });
  }

  toggleDropdown() {
    this.showDropdown.update((val) => !val);
  }

  closeDropdown() {
    this.showDropdown.set(false);
  }

  markAsRead(notification: Notification, event?: Event) {
    if (event) {
      event.stopPropagation();
    }

    if (notification.isRead) return;

    this.notificationService.markAsRead(notification._id).subscribe({
      next: () => {
        // Update local notification
        const updated = this.notifications().map((n) =>
          n._id === notification._id ? { ...n, isRead: true } : n,
        );
        this.notifications.set(updated);
        this.unreadCount.update((count) => Math.max(0, count - 1));
      },
      error: (err) => console.error('Error marking notification as read:', err),
    });
  }

  markAllAsRead(event: Event) {
    event.stopPropagation();

    this.notificationService.markAllAsRead().subscribe({
      next: () => {
        // Mark all as read locally
        const updated = this.notifications().map((n) => ({ ...n, isRead: true }));
        this.notifications.set(updated);
        this.unreadCount.set(0);
      },
      error: (err) => console.error('Error marking all as read:', err),
    });
  }

  navigateToNotification(notification: Notification) {
    if (notification.actionUrl) {
      this.router.navigate([notification.actionUrl]);
      this.closeDropdown();
    }
  }

  getNotificationIcon(type: string): string {
    switch (type) {
      case 'success':
        return '✓';
      case 'error':
        return '✕';
      case 'warning':
        return '⚠';
      case 'info':
      default:
        return 'ⓘ';
    }
  }

  getNotificationColor(type: string): string {
    switch (type) {
      case 'success':
        return 'text-green-600';
      case 'error':
        return 'text-red-600';
      case 'warning':
        return 'text-yellow-600';
      case 'info':
      default:
        return 'text-blue-600';
    }
  }

  formatTime(dateString: string): string {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;

    return date.toLocaleDateString();
  }
}
