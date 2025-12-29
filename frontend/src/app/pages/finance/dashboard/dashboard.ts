import { Component, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { DashboardService } from '../../../core/services/dashboard.service';

interface DashboardData {
  pendingReimbursements: number;
  totalToReimburse: number;
  reimbursedThisMonth: number;
  pendingAmount: number;
  monthlyTrends: Array<{
    month: string;
    totalAmount: number;
    count: number;
    reimbursed: number;
  }>;
}

@Component({
  selector: 'app-finance-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './dashboard.html',
  styleUrls: ['./dashboard.css'],
})
export class FinanceDashboardComponent implements OnInit {
  dashboardData = signal<DashboardData | null>(null);
  loading = signal(false);

  // Computed properties for easier template access
  pendingReimbursements = computed(() => this.dashboardData()?.pendingReimbursements || 0);
  totalToReimburse = computed(() => this.dashboardData()?.totalToReimburse || 0);
  reimbursedThisMonth = computed(() => this.dashboardData()?.reimbursedThisMonth || 0);
  pendingAmount = computed(() => this.dashboardData()?.pendingAmount || 0);
  monthlyTrends = computed(() => this.dashboardData()?.monthlyTrends || []);

  constructor(
    private dashboardService: DashboardService,
    private router: Router,
  ) {}

  ngOnInit() {
    this.fetchDashboardData();
  }

  fetchDashboardData() {
    this.loading.set(true);
    this.dashboardService.getFinanceDashboard().subscribe({
      next: (response) => {
        //console.log('Finance dashboard data:', response);
        this.dashboardData.set(response.data);
        this.loading.set(false);
      },
      error: (error) => {
        console.error('Error fetching finance dashboard data:', error);
        this.loading.set(false);
        this.showToast('Error loading dashboard data', 'error');
      },
    });
  }

  navigateToPendingReimbursements() {
    this.router.navigate(['/finance/pending']);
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
}
