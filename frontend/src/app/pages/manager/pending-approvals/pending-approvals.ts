import { Component, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { ExpenseService } from '../../../core/services/expense';
import { AuthService } from '../../../core/services/auth';

interface Expense {
  _id: string;
  expenseId: string;
  title: string;
  category: string;
  amount: number;
  currency: string;
  employeeId: {
    _id: string;
    fullName: string;
    employeeId: string;
  };
  createdAt: string;
  status: string;
}

interface Filters {
  employee: string;
  category: string;
  startDate: string;
  endDate: string;
}

@Component({
  selector: 'app-pending-approvals',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './pending-approvals.html',
  styleUrl: './pending-approvals.css',
})
export class PendingApprovalsComponent implements OnInit {
  expenses = signal<Expense[]>([]);
  filters = signal<Filters>({
    employee: '',
    category: '',
    startDate: '',
    endDate: '',
  });
  page = signal(1);
  limit = signal(10);
  loading = signal(false);
  pagination = signal({
    total: 0,
    pages: 0,
    currentPage: 1,
  });
  Math = Math;

  categories = [
    'Travel - Flight',
    'Travel - Train',
    'Taxi/Cab',
    'Fuel',
    'Hotel',
    'Food & Beverages',
    'Office Supplies',
    'Client Entertainment',
    'Training',
    'Communication',
    'Medical',
    'Other',
  ];

  constructor(
    private expenseService: ExpenseService,
    private router: Router,
    private authService: AuthService,
  ) {}

  ngOnInit(): void {
    this.fetchPending();
  }

  fetchPending(): void {
    this.loading.set(true);
    const currentFilters = this.filters();
    const query: any = {
      page: this.page(),
      limit: this.limit(),
    };

    if (currentFilters.employee) {
      query.employee = currentFilters.employee;
    }
    if (currentFilters.category) {
      query.category = currentFilters.category;
    }
    if (currentFilters.startDate) {
      query.startDate = currentFilters.startDate;
    }
    if (currentFilters.endDate) {
      query.endDate = currentFilters.endDate;
    }

    this.expenseService.getPendingManagerExpenses(query).subscribe({
      next: (response) => {
        this.expenses.set(response.data?.expenses || []);
        this.pagination.set({
          total: response.data?.pagination?.total || 0,
          pages: response.data?.pagination?.pages || 0,
          currentPage: response.data?.pagination?.page || 1,
        });
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Error fetching pending expenses:', err);
        this.loading.set(false);
      },
    });
  }

  onFilterChange(): void {
    this.page.set(1);
    this.fetchPending();
  }

  resetFilters(): void {
    this.filters.set({
      employee: '',
      category: '',
      startDate: '',
      endDate: '',
    });
    this.page.set(1);
    this.fetchPending();
  }

  nextPage(): void {
    const currentPage = this.page();
    const totalPages = this.pagination().pages;
    if (currentPage < totalPages) {
      this.page.set(currentPage + 1);
      this.fetchPending();
    }
  }

  prevPage(): void {
    const currentPage = this.page();
    if (currentPage > 1) {
      this.page.set(currentPage - 1);
      this.fetchPending();
    }
  }

  review(expenseId: string): void {
    this.router.navigate(['/manager/review', expenseId]);
  }

  getDaysPending(submittedDate: string): number {
    const submitted = new Date(submittedDate);
    const today = new Date();
    const diffTime = Math.abs(today.getTime() - submitted.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  isOverdue(days: number): boolean {
    return days > 3;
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
}
