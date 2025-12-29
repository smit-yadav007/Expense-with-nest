import { Component, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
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
  financeId?: {
    _id: string;
    fullName: string;
    employeeId: string;
  };
  payment?: {
    transactionId?: string;
    paidAmount: number;
    paidDate: string;
    note?: string;
  };
  updatedAt: string;
  status: string;
}

interface Filters {
  search: string;
  startDate: string;
  endDate: string;
  minAmount: number | null;
  maxAmount: number | null;
}

@Component({
  selector: 'app-reimbursement-history',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './reimbursement-history.html',
  styleUrls: ['./reimbursement-history.css'],
})
export class ReimbursementHistoryComponent implements OnInit {
  expenses = signal<Expense[]>([]);
  filters = signal<Filters>({
    search: '',
    startDate: '',
    endDate: '',
    minAmount: null,
    maxAmount: null,
  });
  page = signal(1);
  limit = signal(10);
  loading = signal(false);
  totalExpenses = signal(0);

  totalPages = computed(() => Math.ceil(this.totalExpenses() / this.limit()));

  constructor(
    private expenseService: ExpenseService,
    private authService: AuthService,
  ) {}

  ngOnInit() {
    this.fetchReimbursementHistory();
  }

  fetchReimbursementHistory() {
    this.loading.set(true);
    const query: any = {
      page: this.page(),
      limit: this.limit(),
    };

    const currentFilters = this.filters();
    if (currentFilters.search) query.search = currentFilters.search;
    if (currentFilters.startDate) query.startDate = currentFilters.startDate;
    if (currentFilters.endDate) query.endDate = currentFilters.endDate;
    if (currentFilters.minAmount !== null) query.minAmount = currentFilters.minAmount;
    if (currentFilters.maxAmount !== null) query.maxAmount = currentFilters.maxAmount;

    this.expenseService.getReimbursementHistory(query).subscribe({
      next: (response) => {
        //console.log('Reimbursement history response:', response);
        this.expenses.set(response.data.expenses || []);
        this.totalExpenses.set(response.pagination?.total || 0);
        this.loading.set(false);
      },
      error: (error) => {
        console.error('Error fetching reimbursement history:', error);
        this.loading.set(false);
        this.showToast('Error loading reimbursement history', 'error');
      },
    });
  }

  nextPage() {
    if (this.page() < this.totalPages()) {
      this.page.set(this.page() + 1);
      this.fetchReimbursementHistory();
    }
  }

  prevPage() {
    if (this.page() > 1) {
      this.page.set(this.page() - 1);
      this.fetchReimbursementHistory();
    }
  }

  applyFilters() {
    this.page.set(1);
    this.fetchReimbursementHistory();
  }

  resetFilters() {
    this.filters.set({
      search: '',
      startDate: '',
      endDate: '',
      minAmount: null,
      maxAmount: null,
    });
    this.page.set(1);
    this.fetchReimbursementHistory();
  }

  updateFilter(key: keyof Filters, value: any) {
    this.filters.update((current) => ({ ...current, [key]: value }));
  }

  showToast(message: string, type: 'success' | 'error' = 'success') {
    // Simple toast implementation - can be enhanced later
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

  formatDate(dateString: string): string {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString();
  }

  formatAmount(amount: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  }

  // Helper method for Math.min in template
  min(a: number, b: number): number {
    return Math.min(a, b);
  }

  // Helper method for parseInt in template
  parseInt(value: string): number | null {
    const parsed = parseInt(value, 10);
    return isNaN(parsed) ? null : parsed;
  }
}
