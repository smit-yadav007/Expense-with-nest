import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { ExpenseService } from '../../../core/services/expense';
import { AuthService } from '../../../core/services/auth';

@Component({
  selector: 'app-expense-details',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './expense-details.html',
  styleUrl: './expense-details.css',
})
export class ExpenseDetailsComponent implements OnInit {
  expense = signal<any>(null);
  loading = signal<boolean>(true);
  error = signal<string>('');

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
        // Handle the API response structure: { success: true, data: { expense: {...} } }
        const expenseData = response?.data?.expense || response;
        this.expense.set(expenseData);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Failed to load expense details. Please try again.');
        this.loading.set(false);
        console.error('Error loading expense:', err);
      },
    });
  }

  get currentUser() {
    const user = this.authService.currentUser();
    return user;
  }

  get canEditDraft() {
    const exp = this.expense();
    const user = this.currentUser;
    // Normalize possible id shapes from backend or token payload
    const userId = user?._id || user?.id || user?.employeeId || null;
    const employeeId = exp?.employeeId?._id || exp?.employeeId || null;
    const canEdit =
      exp?.status === 'DRAFT' &&
      user?.role === 'EMPLOYEE' &&
      employeeId &&
      userId &&
      employeeId === userId;
    // Helpful debug log when buttons are not showing during development
    // Remove or toggle this in production if verbose logs are not desired
    console.debug('ExpenseDetails.canEditDraft:', {
      status: exp?.status,
      role: user?.role,
      employeeId,
      userId,
      canEdit,
    });
    return canEdit;
  }

  get canDeleteDraft() {
    return this.canEditDraft;
  }

  get canEditClarification() {
    const exp = this.expense();
    const user = this.currentUser;
    // Normalize possible id shapes from backend or token payload
    const userId = user?._id || user?.id || user?.employeeId || null;
    const employeeId = exp?.employeeId?._id || exp?.employeeId || null;
    const canEdit =
      exp?.status === 'CLARIFICATION_REQUESTED' &&
      user?.role === 'EMPLOYEE' &&
      employeeId &&
      userId &&
      employeeId === userId;
    // Helpful debug log when buttons are not showing during development
    // Remove or toggle this in production if verbose logs are not desired
    console.debug('ExpenseDetails.canEditClarification:', {
      status: exp?.status,
      role: user?.role,
      employeeId,
      userId,
      canEdit,
    });
    return canEdit;
  }

  get canWithdraw() {
    const exp = this.expense();
    const user = this.currentUser;
    return (
      exp?.status === 'PENDING_MANAGER' &&
      user?.role === 'EMPLOYEE' &&
      exp?.employeeId?._id === user?.id
    );
  }

  get canApprove() {
    const exp = this.expense();
    const user = this.currentUser;
    return exp?.status === 'PENDING_MANAGER' && user?.role === 'MANAGER';
  }

  get canReject() {
    return this.canApprove;
  }

  get canProcessReimbursement() {
    const exp = this.expense();
    const user = this.currentUser;
    return exp?.status === 'APPROVED' && user?.role === 'FINANCE';
  }

  downloadReceipt(url: string, filename: string): void {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  openFileInNewTab(url: string): void {
    window.open(url, '_blank');
  }

  onWithdraw(): void {
    const exp = this.expense();
    if (!exp) return;

    if (confirm('Are you sure you want to withdraw this expense?')) {
      this.expenseService.withdrawExpense(exp._id).subscribe({
        next: () => {
          // Update local expense status
          this.expense.update((current) => ({
            ...current,
            status: 'WITHDRAWN',
            approvalTimeline: [
              ...(current?.approvalTimeline || []),
              {
                action: 'WITHDRAWN',
                by: this.currentUser?.id || 'unknown',
                comment: 'Expense withdrawn by employee',
                date: new Date().toISOString(),
              },
            ],
          }));
        },
        error: (err) => {
          this.error.set('Failed to withdraw expense. Please try again.');
          console.error('Error withdrawing expense:', err);
        },
      });
    }
  }

  onApprove(): void {
    // Placeholder for future implementation
    //console.log('Approve action - not implemented yet');
  }

  onReject(): void {
    // Placeholder for future implementation
    //console.log('Reject action - not implemented yet');
  }

  onProcessReimbursement(): void {
    // Placeholder for future implementation
    //console.log('Process reimbursement action - not implemented yet');
  }

  onEditDraft(): void {
    const exp = this.expense();
    if (!exp) return;

    // Navigate to the submit expense page with draft data
    this.router.navigate(['/employee/submit'], {
      queryParams: {
        draftId: exp._id,
        mode: 'edit',
      },
    });
  }

  onEditClarification(): void {
    const exp = this.expense();
    if (!exp) return;

    // Navigate to the submit expense page with clarification expense data
    this.router.navigate(['/employee/submit'], {
      queryParams: {
        draftId: exp._id,
        mode: 'clarification',
      },
    });
  }

  onDeleteDraft(): void {
    const exp = this.expense();
    if (!exp) return;

    if (
      confirm('Are you sure you want to delete this draft expense? This action cannot be undone.')
    ) {
      this.expenseService.deleteDraftExpense(exp._id).subscribe({
        next: () => {
          // Navigate back to my expenses page
          this.router.navigate(['/employee/my-expenses']);
        },
        error: (err) => {
          this.error.set('Failed to delete draft. Please try again.');
          console.error('Error deleting draft:', err);
        },
      });
    }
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
      SUBMIT: 'bg-blue-100 text-blue-800',
      PENDING_MANAGER: 'bg-yellow-100 text-yellow-800',
      APPROVED: 'bg-green-100 text-green-800',
      REJECTED: 'bg-red-100 text-red-800',
      WITHDRAWN: 'bg-gray-100 text-gray-600',
      PROCESSING: 'bg-purple-100 text-purple-800',
      REIMBURSED: 'bg-emerald-100 text-emerald-800',
      CLARIFICATION_REQUESTED: 'bg-amber-100 text-amber-800',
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

  getActorName(actorId: string): string {
    const exp = this.expense();
    if (actorId === exp?.employeeId?._id) {
      return exp?.employeeId?.fullName || 'Unknown Employee';
    }
    if (actorId === exp?.managerId?._id) {
      return exp?.managerId?.fullName || 'Unknown Manager';
    }
    return 'Unknown User';
  }

  getActionRole(action: string): string {
    const roleMap: { [key: string]: string } = {
      SUBMITTED: 'Employee',
      APPROVED: 'Manager',
      REJECTED: 'Manager',
      WITHDRAWN: 'Employee',
      PROCESSING: 'Finance',
      REIMBURSED: 'Finance',
    };
    return roleMap[action] || 'System';
  }
}
