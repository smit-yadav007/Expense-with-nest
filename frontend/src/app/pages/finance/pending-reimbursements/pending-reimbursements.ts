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
  employee?: {
    _id: string;
    fullName: string;
    employeeId: string;
  };
  employeeId?: {
    _id: string;
    fullName: string;
    employeeId: string;
  };
  approvedBy?: {
    _id: string;
    fullName: string;
  };
  approvedOn?: string;
  createdAt: string;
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
  selector: 'app-pending-reimbursements',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './pending-reimbursements.html',
  styleUrls: ['./pending-reimbursements.css'],
})
export class PendingReimbursementsComponent implements OnInit {
  expenses = signal<Expense[]>([]);
  selected = signal<Set<string>>(new Set());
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

  selectedCount = computed(() => this.selected().size);
  hasSelected = computed(() => this.selected().size > 0);
  totalPages = computed(() => Math.ceil(this.totalExpenses() / this.limit()));

  constructor(
    private expenseService: ExpenseService,
    private router: Router,
    private authService: AuthService,
  ) {}

  ngOnInit() {
    this.fetchPending();
  }

  fetchPending() {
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

    this.expenseService.getPendingFinanceExpenses(query).subscribe({
      next: (response) => {
        console.log('Pending finance expenses response:', response);

        // Validate response structure
        if (!response || !response.data) {
          console.error('Invalid response structure:', response);
          this.showToast('Invalid response from server', 'error');
          this.expenses.set([]);
          this.totalExpenses.set(0);
          this.loading.set(false);
          return;
        }

        const expenses = response.data.expenses || [];
        const pagination = response.data.pagination || {};

        // Validate and sanitize expense data
        const sanitizedExpenses = expenses.map((expense: any) => ({
          ...expense,
          title: expense.title || 'Untitled Expense',
          category: expense.category || 'Uncategorized',
          amount: expense.amount || 0,
          currency: expense.currency || 'USD',
          employee: expense.employee || null,
          employeeId: expense.employeeId || null,
          approvedBy: expense.approvedBy || null,
          approvedOn: expense.approvedOn || null,
        }));

        this.expenses.set(sanitizedExpenses);
        this.totalExpenses.set(pagination.total || 0);
        this.loading.set(false);
      },
      error: (error) => {
        console.error('Error fetching pending expenses:', error);
        this.loading.set(false);
        this.expenses.set([]);
        this.totalExpenses.set(0);
        const errorMessage =
          error.error?.message || error.message || 'Error loading pending expenses';
        this.showToast(errorMessage, 'error');
      },
    });
  }

  toggleSelect(expenseId: string) {
    const currentSelected = new Set(this.selected());
    if (currentSelected.has(expenseId)) {
      currentSelected.delete(expenseId);
    } else {
      currentSelected.add(expenseId);
    }
    this.selected.set(currentSelected);
  }

  selectAllOnPage() {
    const currentExpenses = this.expenses();
    const currentSelected = new Set(this.selected());

    if (currentSelected.size === currentExpenses.length) {
      // Deselect all
      this.selected.set(new Set());
    } else {
      // Select all on current page
      const allIds = new Set(currentExpenses.map((e) => e._id));
      this.selected.set(allIds);
    }
  }

  nextPage() {
    if (this.page() < this.totalPages()) {
      this.page.set(this.page() + 1);
      this.fetchPending();
    }
  }

  prevPage() {
    if (this.page() > 1) {
      this.page.set(this.page() - 1);
      this.fetchPending();
    }
  }

  openProcess(expenseId: string) {
    this.router.navigate(['/finance/process', expenseId]);
  }

  openRejectModal(expenseId: string) {
    const reason = prompt('Please enter the reason for rejection:');
    if (reason && reason.trim()) {
      this.rejectReimbursement(expenseId, reason.trim());
    }
  }

  rejectReimbursement(expenseId: string, reason: string) {
    if (
      !confirm('Are you sure you want to reject this reimbursement? This action cannot be undone.')
    ) {
      return;
    }

    this.expenseService.rejectReimbursement(expenseId, { reason }).subscribe({
      next: (response) => {
        //console.log('Reimbursement rejected successfully:', response);
        this.showToast('Reimbursement rejected successfully', 'success');
        this.fetchPending(); // Refresh the list
      },
      error: (error) => {
        console.error('Error rejecting reimbursement:', error);
        const errorMessage = error.error?.message || 'Error rejecting reimbursement';
        this.showToast(errorMessage, 'error');
      },
    });
  }

  processSelectedBatch() {
    const selectedIds = Array.from(this.selected());
    if (selectedIds.length === 0) {
      this.showToast('No expenses selected', 'error');
      return;
    }

    if (
      !confirm(
        `Are you sure you want to process ${selectedIds.length} expense(s) for reimbursement?`,
      )
    ) {
      return;
    }

    // Navigate to batch processing page with IDs as query params
    this.router.navigate(['/finance/process'], {
      queryParams: { ids: selectedIds.join(',') },
    });
  }

  applyFilters() {
    this.page.set(1);
    this.fetchPending();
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
    this.fetchPending();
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

  // Helper methods to safely get employee data
  getEmployeeName(expense: Expense): string {
    return expense.employee?.fullName || expense.employeeId?.fullName || 'Unknown Employee';
  }

  getEmployeeInitials(expense: Expense): string {
    const fullName = this.getEmployeeName(expense);
    if (!fullName || fullName === 'Unknown Employee') {
      return '?';
    }
    return fullName.charAt(0).toUpperCase();
  }
}
