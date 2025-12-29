import { Component, computed, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth';
import { NotificationBellComponent } from '../notification-bell/notification-bell'; // Used in template

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [NotificationBellComponent],
  templateUrl: './topbar.html',
  styleUrl: './topbar.css',
})
export class Topbar {
  showLogoutModal = signal(false);

  constructor(
    private authService: AuthService,
    private router: Router,
  ) {}

  get currentUser() {
    return this.authService.currentUser;
  }

  get userInitials() {
    const user = this.currentUser();
    if (!user?.fullName) return 'JD';
    return user.fullName
      .split(' ')
      .map((n: string) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  openLogoutModal(): void {
    this.showLogoutModal.set(true);
  }

  closeLogoutModal(): void {
    this.showLogoutModal.set(false);
  }

  confirmLogout(): void {
    this.closeLogoutModal();
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  navigateToProfile(): void {
    this.router.navigate(['/profile']);
  }
}
