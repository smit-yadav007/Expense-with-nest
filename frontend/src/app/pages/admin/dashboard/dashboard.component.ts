import { Component, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { AdminService, AdminStats } from '../../../core/services/admin.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css'],
})
export class AdminDashboardComponent implements OnInit {
  adminStats = signal<AdminStats | null>(null);
  loading = signal(false);

  // Computed properties for easier template access
  totalUsers = computed(() => this.adminStats()?.totalUsers || 0);
  totalExpenses = computed(() => this.adminStats()?.totalExpenses || 0);
  monthlyStats = computed(() => this.adminStats()?.monthlyStats || []);
  categoryBreakdown = computed(() => this.adminStats()?.categoryBreakdown || []);
  roleBreakdown = computed(() => this.adminStats()?.roleBreakdown || {});

  constructor(
    private adminService: AdminService,
    private router: Router,
    private toastService: ToastService,
  ) {}

  ngOnInit() {
    this.fetchAdminStats();
  }

  fetchAdminStats() {
    this.loading.set(true);
    this.adminService.getAdminStats().subscribe({
      next: (response) => {
        //console.log('Admin stats:', response);
        this.adminStats.set(response.data);
        this.loading.set(false);
      },
      error: (error) => {
        console.error('Error fetching admin stats:', error);
        this.loading.set(false);
        this.toastService.showToast('Error loading dashboard data', 'error');
      },
    });
  }

  navigateToUsers() {
    this.router.navigate(['/admin/users']);
  }

  navigateToCategories() {
    this.router.navigate(['/admin/categories']);
  }

  showToast(message: string, type: 'success' | 'error' = 'success') {
    const toast = document.createElement('div');
    toast.className = `fixed top-4 right-4 px-6 py-3 rounded-lg text-white z-50 ${
      type === 'success' ? 'bg-green-500' : 'bg-red-500'
    }`;
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(() => {
      toast.remove();
    }, 3000);
  }

  formatAmount(amount: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  }

  formatTrendMonth(month: string): string {
    const date = new Date(month);
    return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  }

  getMaxCategoryCount(): number {
    const counts = this.categoryBreakdown().map((cat) => cat.count);
    return Math.max(...counts, 1);
  }

  getMaxMonthlyExpense(): number {
    const amounts = this.monthlyStats().map((stat) => stat.totalAmount);
    return Math.max(...amounts, 1);
  }

  getCategoryKeys(): string[] {
    return this.categoryBreakdown().map((cat) => cat.category);
  }

  getCategoryCount(category: string): number {
    const cat = this.categoryBreakdown().find((c) => c.category === category);
    return cat ? cat.count : 0;
  }

  getRoleKeys(): string[] {
    return Object.keys(this.roleBreakdown());
  }

  getPaginationStart(page: number, pageSize: number): number {
    return (page - 1) * pageSize;
  }

  getPaginationEnd(page: number, pageSize: number): number {
    return page * pageSize;
  }
}
