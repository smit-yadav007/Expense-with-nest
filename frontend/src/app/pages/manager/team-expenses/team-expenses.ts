import { Component, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { ExpenseService } from '../../../core/services/expense';
import { AuthService } from '../../../core/services/auth';

interface TeamExpense {
  _id: string;
  expenseId: string;
  title: string;
  category: string;
  amount: number;
  currency: string;
  status: string;
  employeeId: {
    _id: string;
    fullName: string;
    employeeId: string;
    department?: string;
  };
  createdAt: string;
  updatedAt?: string;
  businessPurpose?: string;
  vendor?: string;
}

interface Filters {
  employee: string;
  category: string;
  status: string;
  startDate: string;
  endDate: string;
}

@Component({
  selector: 'app-team-expenses',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './team-expenses.html',
  styleUrl: './team-expenses.css',
})
export class TeamExpensesComponent implements OnInit {
  teamExpenses = signal<TeamExpense[]>([]);
  loading = signal<boolean>(true);
  error = signal<string>('');

  // Filters
  filters = signal<Filters>({
    employee: '',
    category: '',
    status: '',
    startDate: '',
    endDate: '',
  });

  // Pagination
  currentPage = signal<number>(1);
  itemsPerPage = signal<number>(10);
  totalItems = signal<number>(0);

  // Categories for filter dropdown
  categories = signal<string[]>([]);

  // Team members for filter dropdown
  teamMembers = signal<{ _id: string; fullName: string; employeeId: string }[]>([]);

  constructor(
    private expenseService: ExpenseService,
    private authService: AuthService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.loadTeamExpenses();
    this.loadCategories();
    this.loadTeamMembers();
  }

  loadTeamExpenses(): void {
    this.loading.set(true);
    this.error.set('');

    const filterParams = this.buildFilterParams();

    this.expenseService.getTeamExpenses(filterParams).subscribe({
      next: (response) => {
        if (response.success) {
          this.teamExpenses.set(response.data.expenses || []);
          this.totalItems.set(response.data.total || 0);
        } else {
          this.error.set(response.message || 'Failed to load team expenses');
        }
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Error loading team expenses:', err);
        this.error.set('Failed to load team expenses. Please try again.');
        this.loading.set(false);
      },
    });
  }

  loadCategories(): void {
    // Load categories from API
    this.expenseService.getCategories().subscribe({
      next: (response) => {
        if (response.success && response.data) {
          // Extract category names from the API response
          this.categories.set(response.data.data.map((cat: any) => cat.name));
        } else {
          // Fallback to static categories if API fails
          this.categories.set([
            'Travel',
            'Meals',
            'Office Supplies',
            'Training',
            'Software',
            'Hardware',
            'Marketing',
            'Entertainment',
            'Other',
          ]);
        }
      },
      error: (err) => {
        console.error('Error loading categories:', err);
        // Fallback to static categories if API fails
        this.categories.set([
          'Travel',
          'Meals',
          'Office Supplies',
          'Training',
          'Software',
          'Hardware',
          'Marketing',
          'Entertainment',
          'Other',
        ]);
      },
    });
  }

  loadTeamMembers(): void {
    // Load team members for filter dropdown
    const currentUser = this.authService.currentUser();
    if (currentUser) {
      this.expenseService.getTeamMembers().subscribe({
        next: (response) => {
          if (response.success) {
            this.teamMembers.set(response.data || []);
          }
        },
        error: (err) => {
          console.error('Error loading team members:', err);
        },
      });
    }
  }

  buildFilterParams(): any {
    const params: any = {
      page: this.currentPage(),
      limit: this.itemsPerPage(),
    };

    const currentFilters = this.filters();
    if (currentFilters.employee) params.employee = currentFilters.employee;
    if (currentFilters.category) params.category = currentFilters.category;
    if (currentFilters.status) params.status = currentFilters.status;
    if (currentFilters.startDate) params.startDate = currentFilters.startDate;
    if (currentFilters.endDate) params.endDate = currentFilters.endDate;

    return params;
  }

  applyFilters(): void {
    this.currentPage.set(1); // Reset to first page
    this.loadTeamExpenses();
  }

  clearFilters(): void {
    this.filters.set({
      employee: '',
      category: '',
      status: '',
      startDate: '',
      endDate: '',
    });
    this.currentPage.set(1);
    this.loadTeamExpenses();
  }

  onFilterChange(): void {
    this.currentPage.set(1);
    this.loadTeamExpenses();
  }

  onPageChange(page: number): void {
    this.currentPage.set(page);
    this.loadTeamExpenses();
  }

  viewExpenseDetail(expenseId: string): void {
    this.router.navigate(['/manager/review-expense', expenseId]);
  }

  getStatusBadgeClass(status: string): string {
    const statusClasses: { [key: string]: string } = {
      DRAFT: 'bg-gray-100 text-gray-800',
      SUBMIT: 'bg-blue-100 text-blue-800',
      PENDING_MANAGER: 'bg-yellow-100 text-yellow-800',
      APPROVED: 'bg-green-100 text-green-800',
      REJECTED: 'bg-red-100 text-red-800',
      WITHDRAWN: 'bg-gray-100 text-gray-600',
      PROCESSING: 'bg-purple-100 text-purple-800',
      REIMBURSED: 'bg-emerald-100 text-emerald-800',
    };
    return statusClasses[status] || 'bg-gray-100 text-gray-800';
  }

  getStatusText(status: string): string {
    return status.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase());
  }

  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }

  formatAmount(amount: number, currency: string = 'USD'): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  }

  getTotalPages(): number {
    return Math.ceil(this.totalItems() / this.itemsPerPage());
  }

  // Helper method for template Math access
  min(a: number, b: number): number {
    return Math.min(a, b);
  }

  getPageNumbers(): number[] {
    const totalPages = this.getTotalPages();
    const currentPage = this.currentPage();
    const pages: number[] = [];

    const startPage = Math.max(1, currentPage - 2);
    const endPage = Math.min(totalPages, currentPage + 2);

    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }

    return pages;
  }

  exportToCSV(): void {
    // Export functionality
    const expenses = this.teamExpenses();
    const csvContent = this.generateCSV(expenses);
    this.downloadCSV(csvContent, 'team-expenses.csv');
  }

  generateCSV(expenses: TeamExpense[]): string {
    const headers = [
      'Expense ID',
      'Title',
      'Category',
      'Amount',
      'Currency',
      'Status',
      'Employee',
      'Employee ID',
      'Created Date',
    ];

    const rows = expenses.map((expense) => [
      expense.expenseId,
      expense.title,
      expense.category,
      expense.amount.toString(),
      expense.currency,
      expense.status,
      expense.employeeId.fullName,
      expense.employeeId.employeeId,
      this.formatDate(expense.createdAt),
    ]);

    return [headers, ...rows].map((row) => row.join(',')).join('\n');
  }

  downloadCSV(content: string, filename: string): void {
    const blob = new Blob([content], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    window.URL.revokeObjectURL(url);
  }
}
