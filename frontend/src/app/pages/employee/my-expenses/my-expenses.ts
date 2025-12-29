import { Component, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ExpenseService } from '../../../core/services/expense';
import { StatusBadge } from '../../../components/status-badge/status-badge';

interface Expense {
  _id: string;
  title: string;
  amount: number;
  currency: string;
  category: string;
  status: string;
  expenseDate: string;
  expenseId: string;
  vendor: string;
  paymentMethod: string;
  project: string;
  businessPurpose: string;
  notes: string;
  receipts: any[];
}

@Component({
  selector: 'app-my-expenses',
  imports: [CommonModule, FormsModule, StatusBadge, RouterLink],
  templateUrl: './my-expenses.html',
  styleUrl: './my-expenses.css',
})
export class MyExpenses {
  expenses = signal<Expense[]>([]);
  loading = signal(false);
  filters = signal({
    search: '',
    status: 'ALL',
    startDate: '',
    endDate: '',
  });
  page = signal(1);
  limit = signal(10);

  constructor(
    private expenseService: ExpenseService,
    private router: Router,
  ) {
    // Ensure services are properly injected
  }

  ngOnInit() {
    this.fetchExpenses();
  }

  fetchExpenses() {
    this.loading.set(true);
    const query: Record<string, any> = {
      ...this.filters(),
      page: this.page(),
      limit: this.limit(),
    };

    // Remove empty values from query
    Object.keys(query).forEach((key: string) => {
      if (query[key] === '' || query[key] === 'ALL') {
        delete query[key];
      }
    });

    this.expenseService.getMyExpenses(query).subscribe({
      next: (response: any) => {
        //console.log('API Response:', response);
        //console.log('Response data:', response.data);
        this.expenses.set(response.data?.expenses || []);
        //console.log('Expenses after setting:', this.expenses());
        this.loading.set(false);
      },
      error: (error: any) => {
        console.error('Error fetching expenses:', error);
        this.loading.set(false);
      },
    });
  }

  onSearchChange() {
    this.page.set(1);
    this.fetchExpenses();
  }

  onFilterChange() {
    this.page.set(1);
    this.fetchExpenses();
  }

  onDateChange() {
    this.page.set(1);
    this.fetchExpenses();
  }

  resetFilters() {
    this.filters.set({
      search: '',
      status: 'ALL',
      startDate: '',
      endDate: '',
    });
    this.page.set(1);
    this.fetchExpenses();
  }

  nextPage() {
    this.page.set(this.page() + 1);
    this.fetchExpenses();
  }

  prevPage() {
    if (this.page() > 1) {
      this.page.set(this.page() - 1);
      this.fetchExpenses();
    }
  }

  viewDetails(expenseId: string) {
    this.router.navigate(['/employee/expense', expenseId]);
  }

  navigateToSubmitExpense() {
    this.router.navigate(['/employee/submit']);
  }
}
