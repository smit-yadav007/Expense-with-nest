import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ReportsService } from '../../../core/services/reports.service';

export interface AdminReportData {
  summary: {
    totalUsers: number;
    usersByRole: {
      ADMIN: number;
      MANAGER: number;
      FINANCE: number;
      EMPLOYEE: number;
    };
    totalExpenses: number;
    totalAmount: number;
    reimbursedAmount: number;
    pendingAmount: number;
  };
  expensesByStatus: any[];
  expensesByRole: any[];
  categoryBreakdown: any[];
  userActivityReport: any[];
  auditTrail: any[];
  complianceReports: any[];
  trendAnalysis: any[];
}

@Component({
  selector: 'app-admin-reports',
  imports: [CommonModule, FormsModule],
  templateUrl: './reports.html',
  styleUrl: './reports.css',
})
export class AdminReports implements OnInit {
  reportData: AdminReportData | null = null;
  isLoading = true;
  error: string | null = null;

  // Filters
  filters = {
    startDate: '',
    endDate: '',
    role: '',
    reportType: 'analytics',
  };

  // Chart data
  chartData: any = {};

  constructor(private reportsService: ReportsService) {}

  ngOnInit(): void {
    this.loadReportData();
  }

  loadReportData(): void {
    this.isLoading = true;
    this.error = null;

    this.reportsService.getAdminReport(this.filters).subscribe({
      next: (response: any) => {
        if (response.success) {
          this.reportData = response.data;
          this.prepareChartData();
        } else {
          this.error = response.message || 'Failed to load report data';
        }
        this.isLoading = false;
      },
      error: (err: any) => {
        console.error('Report API error:', err);
        this.error = 'Failed to connect to the server. Please try again.';
        this.isLoading = false;
      },
    });
  }

  prepareChartData(): void {
    if (!this.reportData) return;

    // User role distribution for pie chart
    this.chartData.userRoleDistribution = [
      { name: 'Admin', value: this.reportData.summary.usersByRole.ADMIN },
      { name: 'Manager', value: this.reportData.summary.usersByRole.MANAGER },
      { name: 'Finance', value: this.reportData.summary.usersByRole.FINANCE },
      { name: 'Employee', value: this.reportData.summary.usersByRole.EMPLOYEE },
    ];

    // Expenses by role for bar chart
    this.chartData.expensesByRole = this.reportData.expensesByRole.map((item) => ({
      role: item._id || 'Unknown',
      amount: item.totalAmount,
      count: item.count,
    }));

    // Category breakdown for pie chart
    this.chartData.categoryBreakdown = this.reportData.categoryBreakdown.map((item) => ({
      name: item._id,
      value: item.totalAmount,
      count: item.count,
    }));

    // Trend analysis for line chart
    this.chartData.trendAnalysis = this.reportData.trendAnalysis.map((item) => ({
      month: `${item._id.year}-${item._id.month.toString().padStart(2, '0')}`,
      amount: item.totalAmount,
      count: item.count,
      avgAmount: item.avgAmount,
      uniqueEmployees: item.uniqueEmployeeCount,
    }));

    // Compliance data for area chart
    this.chartData.complianceData = this.reportData.complianceReports.map((item) => ({
      month: `${item._id.year}-${item._id.month.toString().padStart(2, '0')}`,
      complianceRate: item.complianceRate,
      receiptRate: item.receiptRate,
    }));
  }

  applyFilters(): void {
    this.loadReportData();
  }

  resetFilters(): void {
    this.filters = {
      startDate: '',
      endDate: '',
      role: '',
      reportType: 'analytics',
    };
    this.loadReportData();
  }

  getStatusColor(status: string): string {
    switch (status) {
      case 'APPROVED_MANAGER':
      case 'APPROVED':
        return 'text-green-700 bg-green-100 border-green-300';
      case 'REJECTED':
        return 'text-red-700 bg-red-100 border-red-300';
      case 'PENDING_MANAGER':
      case 'PENDING_FINANCE':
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
      case 'APPROVED_MANAGER':
        return 'Manager Approved';
      case 'PENDING_MANAGER':
        return 'Pending Manager';
      case 'PENDING_FINANCE':
        return 'Pending Finance';
      case 'CLARIFICATION_REQUESTED':
        return 'Clarification Needed';
      case 'REIMBURSED':
        return 'Reimbursed';
      default:
        return status.replace(/_/g, ' ');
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

  formatDateTime(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  }

  formatAction(action: string): string {
    return action.replace(/_/g, ' ');
  }

  refreshReport(): void {
    this.loadReportData();
  }

  getComplianceColor(rate: number): string {
    if (rate >= 90) return 'text-green-600';
    if (rate >= 75) return 'text-amber-600';
    return 'text-red-600';
  }

  getRoleBadgeColor(role: string): string {
    switch (role) {
      case 'ADMIN':
        return 'bg-purple-100 text-purple-800';
      case 'MANAGER':
        return 'bg-blue-100 text-blue-800';
      case 'FINANCE':
        return 'bg-green-100 text-green-800';
      case 'EMPLOYEE':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  }
}
