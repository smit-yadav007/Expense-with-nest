import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './profile.html',
  styleUrl: './profile.css',
})
export class ProfileComponent implements OnInit {
  profile = signal<any>(null);
  isLoading = signal(true);
  error = signal<string | null>(null);

  constructor(
    private authService: AuthService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.loadProfile();
  }

  loadProfile(): void {
    this.isLoading.set(true);
    this.error.set(null);

    this.authService.getProfile().subscribe({
      next: (response: any) => {
        if (response.success && response.data) {
          this.profile.set(response.data);
          // Update the current user in auth service
          this.authService.currentUser.set(response.data);
        } else {
          this.error.set('Failed to load profile data');
        }
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Profile loading error:', err);
        this.error.set('Failed to load profile. Please try again.');
        this.isLoading.set(false);
      },
    });
  }

  goBack(): void {
    this.router.navigate(['../']);
  }

  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  }

  getRoleDisplay(role: string): string {
    return role.charAt(0) + role.slice(1).toLowerCase();
  }

  getUserInitials(): string {
    const fullName = this.profile()?.fullName;
    if (!fullName) return 'JD';
    return fullName
      .split(' ')
      .map((n: string) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }
}
