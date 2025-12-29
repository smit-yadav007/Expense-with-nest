import { Component, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DashboardService } from '../../../core/services/dashboard.service';
import { AuthService } from '../../../core/services/auth';

interface DashboardStats {
  pendingApprovals: number;
  approvedThisMonth: number;
  rejectedThisMonth: number;
  totalPendingAmount: number;
  teamSummary: TeamMember[];
}

interface TeamMember {
  _id: string;
  fullName: string;
  email: string;
  department: string;
  employeeId: string;
  totalExpenses: number;
  pendingExpenses: number;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard implements OnInit {
  stats = signal<DashboardStats>({
    pendingApprovals: 0,
    approvedThisMonth: 0,
    rejectedThisMonth: 0,
    totalPendingAmount: 0,
    teamSummary: [],
  });
  loading = signal(true);
  error = signal('');
  currentDate = '';

  constructor(
    private dashboardService: DashboardService,
    private authService: AuthService,
  ) {}

  ngOnInit(): void {
    this.updateCurrentDate();
    this.loadDashboardData();
  }

  loadDashboardData(): void {
    this.loading.set(true);
    this.error.set('');

    this.dashboardService.getManagerDashboard().subscribe({
      next: (response) => {
        //console.log('Dashboard API response:', response);
        if (response.success && response.data) {
          this.stats.set(response.data);
          //console.log('Dashboard stats set:', this.stats());
        } else {
          console.error('Invalid response format or no data:', response);
          this.error.set('Invalid response format or no data');
        }
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Failed to load dashboard data');
        this.loading.set(false);
        console.error('Error loading dashboard:', err);
      },
    });
  }

  get currentUser() {
    return this.authService.currentUser;
  }

  formatAmount(amount: number, currency: string = 'USD'): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  }

  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString();
  }

  updateCurrentDate(): void {
    this.currentDate = new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  }
}
