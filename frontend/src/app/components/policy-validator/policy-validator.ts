import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnInit,
  OnChanges,
  SimpleChanges,
  ChangeDetectorRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  PoliciesService,
  ValidationResult,
  PolicyViolation,
  ApproachingLimit,
} from '../../core/services/policies.service';

@Component({
  selector: 'app-policy-validator',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './policy-validator.html',
  styleUrls: ['./policy-validator.css'],
})
export class PolicyValidatorComponent implements OnInit, OnChanges {
  @Input() expenseData: any = {};
  @Input() showWarnings: boolean = true;
  @Input() showErrors: boolean = true;
  @Input() showApproachingLimits: boolean = true;
  @Input() realTimeValidation: boolean = true;
  @Input() validationDelay: number = 1000; // Increased from 500ms to 1000ms

  @Output() validationChange = new EventEmitter<ValidationResult>();
  @Output() isValidChange = new EventEmitter<boolean>();

  validationResult: ValidationResult = {
    isValid: true,
    errors: [],
    warnings: [],
    policyViolations: [],
    approachingLimits: [],
  };

  isLoading: boolean = false;
  hasValidated: boolean = false;

  private validationTimeout: any;
  private lastExpenseData: any = {};
  private isValidationInProgress: boolean = false;

  constructor(
    private policiesService: PoliciesService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    if (this.realTimeValidation && this.expenseData) {
      this.validateExpense();
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (this.realTimeValidation && changes['expenseData']) {
      const currentData = changes['expenseData'].currentValue;
      const previousData = changes['expenseData'].previousValue;

      // Only validate if data has actually changed
      if (this.hasExpenseDataChanged(currentData, previousData)) {
        this.debouncedValidation();
      }
    }
  }

  /**
   * Check if expense data has meaningfully changed
   */
  private hasExpenseDataChanged(current: any, previous: any): boolean {
    if (!current && !previous) return false;
    if (!current || !previous) return true;

    // Compare key fields that affect validation
    const keyFields = [
      'title',
      'category',
      'amount',
      'expenseDate',
      'businessPurpose',
      'vendor',
      'paymentMethod',
    ];

    for (const field of keyFields) {
      if (current[field] !== previous[field]) {
        return true;
      }
    }

    // Compare receipts
    const currentReceipts = current.receipts || [];
    const previousReceipts = previous.receipts || [];

    if (currentReceipts.length !== previousReceipts.length) {
      return true;
    }

    for (let i = 0; i < currentReceipts.length; i++) {
      const curr = currentReceipts[i];
      const prev = previousReceipts[i];
      if (curr.fileName !== prev.fileName || curr.fileSize !== prev.fileSize) {
        return true;
      }
    }

    return false;
  }

  /**
   * Validate expense with debouncing for real-time validation
   */
  private debouncedValidation(): void {
    if (this.validationTimeout) {
      clearTimeout(this.validationTimeout);
    }

    this.validationTimeout = setTimeout(() => {
      this.validateExpense();
    }, this.validationDelay);
  }

  /**
   * Perform expense validation
   */
  validateExpense(): void {
    if (!this.expenseData || !this.expenseData.amount) {
      return;
    }

    // Prevent concurrent validation calls
    if (this.isValidationInProgress) {
      return;
    }

    this.isValidationInProgress = true;
    this.isLoading = true;

    this.policiesService.validateExpense(this.expenseData).subscribe({
      next: (result: ValidationResult) => {
        this.validationResult = result;
        this.hasValidated = true;
        this.isLoading = false;
        this.isValidationInProgress = false;

        this.validationChange.emit(result);
        this.isValidChange.emit(result.isValid);
      },
      error: (error) => {
        console.error('Policy validation failed:', error);
        this.isLoading = false;
        this.isValidationInProgress = false;
        // Set default validation result on error
        this.validationResult = {
          isValid: true,
          errors: ['Validation service unavailable'],
          warnings: [],
          policyViolations: [],
          approachingLimits: [],
        };
      },
    });
  }

  /**
   * Get severity class for styling
   */
  getSeverityClass(severity: 'error' | 'warning'): string {
    return severity === 'error'
      ? 'text-red-600 border-red-200 bg-red-50'
      : 'text-yellow-600 border-yellow-200 bg-yellow-50';
  }

  /**
   * Get icon for violation type
   */
  getViolationIcon(rule: string): string {
    const iconMap: { [key: string]: string } = {
      maxExpenseAmount: '💰',
      categoryLimit: '📊',
      receiptRequired: '📎',
      receiptFileType: '📄',
      receiptFileSize: '📏',
      receiptMaxFiles: '📁',
      futureDate: '📅',
      submissionDelay: '⏰',
      receiptAge: '🗓️',
      requiredField: '✏️',
      duplicateExpense: '🔄',
      travelDestination: '✈️',
      // receiptAge: '🧾',
    };

    return iconMap[rule] || '⚠️';
  }

  /**
   * Get icon for approaching limit type
   */
  getApproachingLimitIcon(type: string): string {
    const iconMap: { [key: string]: string } = {
      amount: '💰',
      count: '📈',
      time: '⏰',
    };

    return iconMap[type] || '⚠️';
  }

  /**
   * Get progress bar class based on percentage
   */
  getProgressClass(percentage: number): string {
    if (percentage >= 100) return 'bg-red-500';
    if (percentage >= 80) return 'bg-yellow-500';
    return 'bg-green-500';
  }

  /**
   * Format percentage for display
   */
  formatPercentage(value: number): string {
    return `${Math.round(value)}%`;
  }

  /**
   * Check if there are any violations to display
   */
  hasViolations(): boolean {
    return this.validationResult.policyViolations.length > 0;
  }

  /**
   * Check if there are any approaching limits
   */
  hasApproachingLimits(): boolean {
    return this.validationResult.approachingLimits.length > 0;
  }

  /**
   * Get error violations only
   */
  getErrorViolations(): PolicyViolation[] {
    return this.validationResult.policyViolations.filter((v) => v.severity === 'error');
  }

  /**
   * Get warning violations only
   */
  getWarningViolations(): PolicyViolation[] {
    return this.validationResult.policyViolations.filter((v) => v.severity === 'warning');
  }

  /**
   * Get validation summary text
   */
  getValidationSummary(): string {
    const { errors, warnings } = this.validationResult;

    if (errors.length > 0) {
      return `${errors.length} error(s) prevent submission`;
    }

    if (warnings.length > 0) {
      return `${warnings.length} warning(s) - can be submitted`;
    }

    return 'All policies satisfied';
  }

  /**
   * Get validation status icon
   */
  getValidationStatusIcon(): string {
    if (!this.hasValidated) return '⏳';
    if (!this.validationResult.isValid) return '❌';
    if (this.validationResult.warnings.length > 0) return '⚠️';
    return '✅';
  }

  /**
   * Get validation status class
   */
  getValidationStatusClass(): string {
    if (!this.hasValidated) return 'text-gray-500';
    if (!this.validationResult.isValid) return 'text-red-600';
    if (this.validationResult.warnings.length > 0) return 'text-yellow-600';
    return 'text-green-600';
  }
}
