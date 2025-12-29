import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface ValidationResult {
  isValid: boolean;
  errors: string[]; // Hard blocks that prevent submission
  warnings: string[]; // Soft warnings that allow override
  policyViolations: PolicyViolation[];
  approachingLimits: ApproachingLimit[];
}

export interface PolicyViolation {
  rule: string;
  severity: 'error' | 'warning';
  message: string;
  field?: string;
  currentValue?: any;
  limitValue?: any;
}

export interface ApproachingLimit {
  type: 'amount' | 'count' | 'time';
  message: string;
  currentValue: number;
  limitValue: number;
  percentage: number;
}

export interface PolicySummary {
  maxExpenseAmount: number;
  maxReceiptAgeDays: number;
  autoApprovalThreshold: number;
  categoryLimits: Record<string, number>;
  requiredFieldsByCategory: Record<string, string[]>;
  receiptRequirements: ReceiptRequirements;
  approvalThresholds: ApprovalThresholds;
  timeLimits: TimeLimits;
}

export interface ReceiptRequirements {
  required: boolean;
  allowedFileTypes: string[];
  maxFileSize: number; // in MB
  maxFiles: number;
}

export interface ApprovalThresholds {
  managerApprovalRequired: number;
  financeApprovalRequired: number;
  additionalApprovalCategories: string[];
}

export interface TimeLimits {
  maxSubmissionDelayDays: number;
  maxReceiptAgeDays: number;
  businessDaysOnly: boolean;
}

export interface ComplianceReport {
  summary: {
    totalExpenses: number;
    policyViolations: number;
    complianceRate: number;
  };
  violations: any;
  categoryBreakdown: any;
  monthlyTrends: any;
}

@Injectable({
  providedIn: 'root',
})
export class PoliciesService {
  private readonly apiUrl = 'http://localhost:5000/api/v1/policies';

  constructor(private http: HttpClient) {}

  /**
   * Get all current policies
   */
  getPolicies(): Observable<any> {
    return this.http.get(`${this.apiUrl}`);
  }

  /**
   * Get policy summary for display
   */
  getPolicySummary(): Observable<PolicySummary> {
    return this.http.get<PolicySummary>(`${this.apiUrl}/summary`);
  }

  /**
   * Validate expense against policies (real-time validation)
   */
  validateExpense(expenseData: any): Observable<ValidationResult> {
    return this.http.post<ValidationResult>(`${this.apiUrl}/validate`, { expenseData });
  }

  /**
   * Update policies (admin only)
   */
  updatePolicies(policyData: any): Observable<any> {
    return this.http.put(`${this.apiUrl}`, policyData);
  }

  /**
   * Reset policies to defaults (admin only)
   */
  resetPolicies(): Observable<any> {
    return this.http.post(`${this.apiUrl}/reset`, {});
  }

  /**
   * Get policy compliance report (admin only)
   */
  getComplianceReport(filters?: {
    startDate?: string;
    endDate?: string;
    categoryId?: string;
  }): Observable<ComplianceReport> {
    let params = new HttpParams();

    if (filters?.startDate) {
      params = params.set('startDate', filters.startDate);
    }
    if (filters?.endDate) {
      params = params.set('endDate', filters.endDate);
    }
    if (filters?.categoryId) {
      params = params.set('categoryId', filters.categoryId);
    }

    return this.http.get<ComplianceReport>(`${this.apiUrl}/compliance-report`, { params });
  }

  /**
   * Helper method to check if file type is allowed
   */
  isFileTypeAllowed(fileType: string, allowedTypes: string[]): boolean {
    return allowedTypes.includes(fileType);
  }

  /**
   * Helper method to check file size
   */
  isFileSizeValid(fileSize: number, maxSizeMB: number): boolean {
    const maxSizeBytes = maxSizeMB * 1024 * 1024;
    return fileSize <= maxSizeBytes;
  }

  /**
   * Helper method to format file size
   */
  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';

    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  /**
   * Helper method to get validation severity class
   */
  getSeverityClass(severity: 'error' | 'warning'): string {
    return severity === 'error' ? 'text-red-600' : 'text-yellow-600';
  }

  /**
   * Helper method to check if expense can be submitted
   */
  canSubmitExpense(validationResult: ValidationResult): boolean {
    return validationResult.isValid && validationResult.errors.length === 0;
  }

  /**
   * Helper method to get policy limit for category
   */
  getCategoryLimit(category: string, categoryLimits: Record<string, number>): number {
    return categoryLimits[category] || 0;
  }

  /**
   * Helper method to check if amount exceeds limit
   */
  isAmountOverLimit(amount: number, limit: number): boolean {
    return amount > limit;
  }

  /**
   * Helper method to calculate percentage of limit used
   */
  calculateLimitPercentage(current: number, limit: number): number {
    return limit > 0 ? Math.round((current / limit) * 100) : 0;
  }

  /**
   * Helper method to get approaching limit status
   */
  getApproachingLimitStatus(percentage: number): 'safe' | 'warning' | 'danger' {
    if (percentage >= 100) return 'danger';
    if (percentage >= 80) return 'warning';
    return 'safe';
  }

  /**
   * Helper method to format currency
   */
  formatCurrency(amount: number, currency: string = 'INR'): string {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  }
}
