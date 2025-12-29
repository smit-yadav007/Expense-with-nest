import { Component, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute, RouterModule } from '@angular/router';
import { ExpenseService } from '../../../core/services/expense';
import { AuthService } from '../../../core/services/auth';

interface Expense {
  _id: string;
  expenseId: string;
  title: string;
  category: string;
  expenseDate: string;
  amount: number;
  currency: string;
  vendor: string;
  paymentMethod: string;
  project: string;
  department: string;
  businessPurpose: string;
  notes: string;
  employeeId: {
    _id: string;
    fullName: string;
    employeeId: string;
  };
  managerId?: {
    fullName: string;
    email: string;
  };
  status: string;
  receipts: Array<{
    fileName: string;
    url: string;
    fileSize: number;
    fileType: string;
  }>;
  approvalTimeline: Array<{
    action: string;
    by: string;
    comment: string;
    date: string;
  }>;
  createdAt: string;
}

@Component({
  selector: 'app-review-expense',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './review-expense.html',
  styleUrl: './review-expense.css',
})
export class ReviewExpenseComponent implements OnInit {
  expense = signal<Expense | null>(null);
  loading = signal(true);
  error = signal('');
  submitting = signal(false);
  approveComment = '';
  rejectReason = '';
  clarifyMessage = '';
  showApproveForm = signal(false);
  showRejectForm = signal(false);
  showClarifyForm = signal(false);
  window = window;
  employeeHistory = signal<any>(null);
  employeeHistoryLoading = signal(false);

  constructor(
    private route: ActivatedRoute,
    private expenseService: ExpenseService,
    private authService: AuthService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.loadExpenseDetails(id);
    } else {
      this.error.set('Expense ID not found');
      this.loading.set(false);
    }
  }

  loadExpenseDetails(id: string): void {
    this.loading.set(true);
    this.error.set('');

    this.expenseService.getExpenseById(id).subscribe({
      next: (response) => {
        const expenseData = response?.data?.expense || response;
        this.expense.set(expenseData);
        this.loading.set(false);
        // Load employee history after expense is loaded
        if (expenseData?.employeeId?._id) {
          this.loadEmployeeHistory(expenseData.employeeId._id);
        }
      },
      error: (err) => {
        this.error.set('Failed to load expense details. Please try again.');
        this.loading.set(false);
        console.error('Error loading expense:', err);
      },
    });
  }

  loadEmployeeHistory(employeeId: string): void {
    this.employeeHistoryLoading.set(true);
    this.expenseService.getEmployeeExpenseHistory(employeeId, 5).subscribe({
      next: (response) => {
        this.employeeHistory.set(response?.data || response);
        this.employeeHistoryLoading.set(false);
      },
      error: (err) => {
        console.error('Error loading employee history:', err);
        this.employeeHistoryLoading.set(false);
      },
    });
  }

  get currentUser() {
    return this.authService.currentUser();
  }

  get canApproveOrReject() {
    const exp = this.expense();
    const user = this.currentUser;
    return (
      ['PENDING_MANAGER', 'CLARIFICATION_REQUESTED'].includes(exp?.status || '') &&
      user?.role === 'MANAGER'
    );
  }

  get canRequestClarification() {
    const exp = this.expense();
    const user = this.currentUser;
    return exp?.status === 'PENDING_MANAGER' && user?.role === 'MANAGER';
  }

  get currentExpense() {
    return this.expense() || ({} as Expense);
  }

  onApprove(): void {
    this.submitting.set(true);
    const exp = this.expense();
    if (!exp) return;

    const payload = {
      comment: this.approveComment.trim() || undefined,
    };

    this.expenseService.approveExpense(exp._id, payload).subscribe({
      next: (response) => {
        // Update timeline if response includes updated data
        if (response?.data?.expense?.approvalTimeline) {
          this.expense.update((current) =>
            current
              ? {
                  ...current,
                  approvalTimeline: response.data.expense.approvalTimeline,
                  status: response.data.expense.status,
                }
              : null,
          );
        }
        this.showSuccessToast('Expense approved successfully!');
        setTimeout(() => {
          this.router.navigate(['/manager/pending-approvals']);
        }, 1500);
      },
      error: (err) => {
        this.error.set('Failed to approve expense. Please try again.');
        this.submitting.set(false);
        console.error('Error approving expense:', err);
      },
    });
  }

  onReject(): void {
    if (!this.rejectReason.trim()) {
      alert('Please provide a reason for rejection');
      return;
    }

    this.submitting.set(true);
    const exp = this.expense();
    if (!exp) return;

    const payload = {
      reason: this.rejectReason.trim(),
    };

    this.expenseService.rejectExpense(exp._id, payload).subscribe({
      next: (response) => {
        // Update timeline if response includes updated data
        if (response?.data?.expense?.approvalTimeline) {
          this.expense.update((current) =>
            current
              ? {
                  ...current,
                  approvalTimeline: response.data.expense.approvalTimeline,
                  status: response.data.expense.status,
                }
              : null,
          );
        }
        this.showSuccessToast('Expense rejected successfully!');
        setTimeout(() => {
          this.router.navigate(['/manager/pending-approvals']);
        }, 1500);
      },
      error: (err) => {
        this.error.set('Failed to reject expense. Please try again.');
        this.submitting.set(false);
        console.error('Error rejecting expense:', err);
      },
    });
  }

  onClarify(): void {
    if (!this.clarifyMessage.trim()) {
      alert('Please provide a clarification message');
      return;
    }

    this.submitting.set(true);
    const exp = this.expense();
    if (!exp) return;

    const payload = {
      message: this.clarifyMessage.trim(),
    };

    this.expenseService.askClarification(exp._id, payload).subscribe({
      next: (response) => {
        // Update timeline if response includes updated data
        if (response?.data?.expense?.approvalTimeline) {
          this.expense.update((current) =>
            current
              ? {
                  ...current,
                  approvalTimeline: response.data.expense.approvalTimeline,
                  status: response.data.expense.status,
                }
              : null,
          );
        }
        this.showSuccessToast('Clarification request sent successfully!');
        this.showClarifyForm.set(false);
        this.clarifyMessage = '';
        this.submitting.set(false);
      },
      error: (err) => {
        this.error.set('Failed to send clarification request. Please try again.');
        this.submitting.set(false);
        console.error('Error requesting clarification:', err);
      },
    });
  }

  showSuccessToast(message: string): void {
    // Simple toast notification
    const toast = document.createElement('div');
    toast.className =
      'fixed top-4 right-4 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg z-50';
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(() => {
      document.body.removeChild(toast);
    }, 3000);
  }

  isImageFile(filename: string): boolean {
    const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'];
    const ext = filename.split('.').pop()?.toLowerCase();
    return imageExtensions.includes(ext || '');
  }

  isPdfFile(filename: string): boolean {
    return filename.toLowerCase().endsWith('.pdf');
  }

  getStatusBadgeClass(status: string): string {
    const statusClasses: { [key: string]: string } = {
      DRAFT: 'bg-gray-100 text-gray-800',
      PENDING_MANAGER: 'bg-yellow-100 text-yellow-800',
      CLARIFICATION_REQUESTED: 'bg-orange-100 text-orange-800',
      APPROVED_MANAGER: 'bg-green-100 text-green-800',
      REJECTED: 'bg-red-100 text-red-800',
      REIMBURSED: 'bg-emerald-100 text-emerald-800',
    };
    return statusClasses[status] || 'bg-gray-100 text-gray-800';
  }

  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleString();
  }

  formatAmount(amount: number, currency: string = 'USD'): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  }

  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
}
