import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ReportsService } from '../../../core/services/reports.service';

export interface EmployeeReportData {
  expenses: any[];
  pagination: any;
  summary: {
    totalExpenses: number;
    totalAmount: number;
    approvedAmount: number;
    pendingAmount: number;
    reimbursedAmount: number;
  };
  statusBreakdown: any[];
  categoryBreakdown: any[];
  monthlySummary: any[];
  yearlySummary: any[];
  reimbursementHistory: any[];
}

@Component({
  selector: 'app-employee-reports',
  imports: [CommonModule, FormsModule],
  templateUrl: './reports.html',
  styleUrl: './reports.css',
})
export class EmployeeReports implements OnInit {
  reportData: EmployeeReportData | null = null;
  isLoading = true;
  error: string | null = null;

  // Filters
  filters = {
    startDate: '',
    endDate: '',
    status: '',
    category: '',
    reportType: 'summary',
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

    this.reportsService.getEmployeeReport(this.filters).subscribe({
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

    // Category breakdown for pie chart
    this.chartData.categoryBreakdown = this.reportData.categoryBreakdown.map((item) => ({
      name: item._id,
      value: item.totalAmount,
      count: item.count,
    }));

    // Monthly trend for line chart
    this.chartData.monthlyTrend = this.reportData.monthlySummary.map((item) => ({
      month: `${item._id.year}-${item._id.month.toString().padStart(2, '0')}`,
      amount: item.totalAmount,
      count: item.count,
    }));

    // Status breakdown for bar chart
    this.chartData.statusBreakdown = this.reportData.statusBreakdown.map((item) => ({
      status: this.getStatusText(item._id),
      amount: item.totalAmount,
      count: item.count,
    }));
  }

  applyFilters(): void {
    this.loadReportData();
  }

  resetFilters(): void {
    this.filters = {
      startDate: '',
      endDate: '',
      status: '',
      category: '',
      reportType: 'summary',
    };
    this.loadReportData();
  }

  exportToCSV(): void {
    this.reportsService.exportEmployeeReportCSV(this.filters).subscribe({
      next: (blob: Blob) => {
        this.reportsService.downloadFile(blob, 'employee-report.csv');
      },
      error: (err: any) => {
        console.error('Export error:', err);
        this.error = 'Failed to export report';
      },
    });
  }

  exportToPDF(): void {
    this.reportsService.exportEmployeeReportPDF(this.filters).subscribe({
      next: (blob: Blob) => {
        this.reportsService.downloadFile(blob, 'employee-report.pdf');
      },
      error: (err: any) => {
        console.error('Export error:', err);
        this.error = 'Failed to export report';
      },
    });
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

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  }

  refreshReport(): void {
    this.loadReportData();
  }
}
