import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DashboardService } from '../../../core/services/dashboard.service';

export interface DashboardData {
  totalExpenses: number;
  pendingApproval: number;
  approved: number;
  rejected: number;
  totalClaimed: number;
  totalReimbursed: number;
  recentExpenses: RecentExpense[];
}

export interface RecentExpense {
  _id: string;
  title: string;
  category: string;
  expenseDate: string;
  amount: number;
  status: string;
  expenseId: string;
}

@Component({
  selector: 'app-dashboard',
  imports: [CommonModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard implements OnInit {
  dashboardData: DashboardData | null = null;
  isLoading = true;
  error: string | null = null;

  constructor(private dashboardService: DashboardService) {}

  ngOnInit(): void {
    this.loadDashboardData();
  }

  loadDashboardData(): void {
    this.isLoading = true;
    this.error = null;

    this.dashboardService.getEmployeeDashboard().subscribe({
      next: (response: any) => {
        if (response.success) {
          this.dashboardData = response.data;
        } else {
          this.error = response.message || 'Failed to load dashboard data';
        }
        this.isLoading = false;
      },
      error: (err: any) => {
        console.error('Dashboard API error:', err);
        this.error = 'Failed to connect to the server. Please try again.';
        this.isLoading = false;
      },
    });
  }

  getStatusColor(status: string): string {
    switch (status) {
      case 'APPROVED':
        return 'text-green-700 bg-green-100 border-green-300';
      case 'REJECTED':
        return 'text-red-700 bg-red-100 border-red-300';
      case 'PENDING_MANAGER':
        return 'text-amber-700 bg-amber-100 border-amber-300';
      case 'CLARIFICATION_REQUESTED':
        return 'text-orange-700 bg-orange-100 border-orange-300';
      case 'REIMBURSED':
        return 'text-emerald-700 bg-emerald-100 border-emerald-300';
      default:
        return 'text-gray-700 bg-gray-100 border-gray-300';
    }
  }

  getStatusText(status: string): string {
    switch (status) {
      case 'APPROVED':
        return 'Approved';
      case 'REJECTED':
        return 'Rejected';
      case 'PENDING':
        return 'Pending';
      case 'CLARIFICATION_REQUESTED':
        return 'Clarification Needed';
      default:
        return status;
    }
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  }

  refreshDashboard(): void {
    this.loadDashboardData();
  }
}
