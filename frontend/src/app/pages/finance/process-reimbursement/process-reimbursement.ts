import { Component, signal, computed, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { ExpenseService } from '../../../core/services/expense';
import { AuthService } from '../../../core/services/auth';
import { Subscription } from 'rxjs';
import { v4 as uuidv4 } from 'uuid';

interface Expense {
  _id: string;
  expenseId: string;
  title: string;
  category: string;
  amount: number | string;
  currency: string;
  expenseDate: string;
  vendor?: string;
  paymentMethod?: string;
  project?: string;
  department?: string;
  businessPurpose?: string;
  notes?: string;
  employee?: {
    _id: string;
    fullName: string;
    email: string;
    role: string;
    isVerified: boolean;
    department: string;
    employeeId: string;
    reportingManagerId?: string;
    createdAt?: any;
    updatedAt?: any;
  };
  manager?: {
    _id: string;
    fullName: string;
    email: string;
    role: string;
    isVerified: boolean;
    department?: string;
    employeeId: string;
    reportingManagerId?: string;
    createdAt?: any;
    updatedAt?: any;
  };
  finance?: {
    _id: string;
    fullName: string;
    email: string;
    role: string;
    isVerified: boolean;
    department: string;
    employeeId: string;
    reportingManagerId?: string;
    createdAt?: any;
    updatedAt?: any;
  };
  receipts?: Array<{
    fileName: string;
    fileSize: number;
    fileType: string;
  }>;
  approvalTimeline?: Array<{
    action: string;
    by: string;
    comment: string;
    date: string;
  }>;
  createdAt: string;
  status: string;
}

interface ProcessForm {
  transactionId: string;
  paidAmount: number;
  paidDate: string;
  note: string;
}

@Component({
  selector: 'app-process-reimbursement',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './process-reimbursement.html',
  styleUrls: ['./process-reimbursement.css'],
})
export class ProcessReimbursementComponent implements OnInit, OnDestroy {
  expenseId = signal<string | null>(null);
  batchIds = signal<string[]>([]);
  expenses = signal<Expense[]>([]);
  loading = signal(false);
  submitting = signal(false);

  form = signal<ProcessForm>({
    transactionId: '',
    paidAmount: 0,
    paidDate: new Date().toISOString().split('T')[0],
    note: '',
  });

  isBatchProcess = computed(() => this.batchIds().length > 0);
  title = computed(() =>
    this.isBatchProcess() ? 'Batch Process Reimbursements' : 'Process Reimbursement',
  );
  totalAmount = computed(() =>
    this.expenses().reduce(
      (sum, exp) => sum + (typeof exp.amount === 'string' ? parseFloat(exp.amount) : exp.amount),
      0,
    ),
  );

  private routeSub: Subscription | null = null;

  constructor(
    private expenseService: ExpenseService,
    private router: Router,
    private route: ActivatedRoute,
  ) {
    // Generate transaction ID on component initialization
    this.generateTransactionId();
  }

  ngOnInit() {
    this.routeSub = this.route.params.subscribe((params) => {
      const id = params['id'];

      if (id) {
        // Single expense processing
        this.expenseId.set(id);
        this.loadSingleExpense(id);
      } else {
        // Batch processing
        const ids = this.route.snapshot.queryParamMap.get('ids');
        if (ids) {
          const idArray = ids.split(',').filter((id) => id.trim());
          this.batchIds.set(idArray);
          this.loadBatchExpenses(idArray);
        } else {
          this.showToast('No expense IDs provided', 'error');
          this.goBack();
        }
      }
    });
  }

  ngOnDestroy() {
    if (this.routeSub) {
      this.routeSub.unsubscribe();
    }
  }

  loadSingleExpense(id: string) {
    this.loading.set(true);
    this.expenseService.getExpenseById(id).subscribe({
      next: (response) => {
        //console.log('Single expense loaded:', response);
        this.expenses.set([response.data.expense]);
        this.autoFillPaidAmount();
        this.loading.set(false);
      },
      error: (error) => {
        console.error('Error loading expense:', error);
        this.loading.set(false);
        this.showToast('Error loading expense details', 'error');
        this.goBack();
      },
    });
  }

  loadBatchExpenses(ids: string[]) {
    this.loading.set(true);

    // Load each expense individually since we don't have a batch details endpoint
    const expenseRequests = ids.map((id) => this.expenseService.getExpenseById(id));

    // Use Promise.all to wait for all requests
    Promise.all(
      expenseRequests.map(
        (req) =>
          new Promise((resolve, reject) => {
            const sub = req.subscribe({
              next: resolve,
              error: reject,
            });
            // Store subscription for cleanup if needed
            return sub;
          }),
      ),
    )
      .then((responses: any[]) => {
        const expenses = responses.map((response) => response.data.expense);
        //console.log('Batch expenses loaded:', expenses);
        this.expenses.set(expenses);
        this.loading.set(false);
      })
      .catch((error) => {
        console.error('Error loading batch expenses:', error);
        this.loading.set(false);
        this.showToast('Error loading expense details', 'error');
        this.goBack();
      });
  }

  updateForm(field: keyof ProcessForm, value: string | number) {
    this.form.update((current) => ({ ...current, [field]: value }));
  }

  validateForm(): boolean {
    const currentForm = this.form();
    return !!(currentForm.transactionId && currentForm.paidAmount > 0 && currentForm.paidDate);
  }

  submitForm() {
    if (!this.validateForm()) {
      this.showToast('Please fill in all required fields', 'error');
      return;
    }

    if (
      !confirm('Are you sure you want to process this reimbursement? This action cannot be undone.')
    ) {
      return;
    }

    this.submitting.set(true);
    const payload = this.form();

    if (this.isBatchProcess()) {
      this.processBatch(payload);
    } else {
      this.processSingle(payload);
    }
  }

  processSingle(payload: ProcessForm) {
    const id = this.expenseId()!;
    // Set paidAmount to the expense amount if not provided
    const finalPayload = {
      ...payload,
      paidAmount: Number(payload.paidAmount || this.expenses()[0].amount),
    };
    this.expenseService.processReimbursementWithDetails(id, finalPayload).subscribe({
      next: (response) => {
        //console.log('Reimbursement processed successfully:', response);
        this.submitting.set(false);
        this.showToast('Reimbursement processed successfully', 'success');
        this.goBack();
      },
      error: (error) => {
        console.error('Error processing reimbursement:', error);
        this.submitting.set(false);
        const errorMessage = error.error?.message || 'Error processing reimbursement';
        this.showToast(errorMessage, 'error');
      },
    });
  }

  processBatch(payload: ProcessForm) {
    const ids = this.batchIds();
    this.expenseService.batchProcess(ids, payload).subscribe({
      next: (response) => {
        //console.log('Batch reimbursement processed successfully:', response);
        this.submitting.set(false);
        const processedCount = response.processedCount || ids.length;
        this.showToast(`Successfully processed ${processedCount} reimbursement(s)`, 'success');
        this.goBack();
      },
      error: (error) => {
        console.error('Error processing batch reimbursement:', error);
        this.submitting.set(false);
        const errorMessage = error.error?.message || 'Error processing batch reimbursement';
        this.showToast(errorMessage, 'error');
      },
    });
  }

  goBack() {
    this.router.navigate(['/finance/pending']);
  }

  showToast(message: string, type: 'success' | 'error' = 'success') {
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

  formatAmount(amount: number | string, currency: string = 'USD'): string {
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency === 'INR' ? 'INR' : 'USD',
    }).format(numAmount);
  }

  getPaymentMethods(): Array<'Bank Transfer' | 'Cheque' | 'Cash'> {
    return ['Bank Transfer', 'Cheque', 'Cash'];
  }

  // Helper method for parseFloat in template
  parseFloat(value: string): number {
    return parseFloat(value) || 0;
  }

  // Generate transaction ID using UUID
  generateTransactionId(): void {
    const uuid = uuidv4();
    // Take first 8 characters and format as TXN-XXXXXXXX
    const shortId = uuid.substring(0, 8).toUpperCase();
    const transactionId = `TXN-${shortId}`;
    this.form.update((current) => ({
      ...current,
      transactionId,
    }));
  }

  // Auto-fill paid amount when expense loads
  private autoFillPaidAmount() {
    if (!this.isBatchProcess() && this.expenses().length > 0) {
      const expense = this.expenses()[0];
      const amount =
        typeof expense.amount === 'string' ? parseFloat(expense.amount) : expense.amount;
      this.form.update((current) => ({
        ...current,
        paidAmount: amount,
      }));
    }
  }
}
