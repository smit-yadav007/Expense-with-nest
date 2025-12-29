import { Injectable } from '@nestjs/common';

export interface PolicySummary {
  maxExpenseAmount: number;
  maxReceiptAgeDays: number;
  autoApprovalThreshold: number;
  categoryLimits: Record<string, number>;
  requiredFieldsByCategory: Record<string, string[]>;
  receiptRequirements: {
    required: boolean;
    allowedFileTypes: string[];
    maxFileSize: number;
    maxFiles: number;
  };
  approvalThresholds: {
    managerApprovalRequired: number;
    financeApprovalRequired: number;
    additionalApprovalCategories: string[];
  };
  timeLimits: {
    maxSubmissionDelayDays: number;
    maxReceiptAgeDays: number;
    businessDaysOnly: boolean;
  };
}

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  policyViolations: any[];
  approachingLimits: any[];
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

@Injectable()
export class PoliciesService {
  private defaultPolicies: PolicySummary = {
    maxExpenseAmount: 100000,
    maxReceiptAgeDays: 90,
    autoApprovalThreshold: 5000,
    categoryLimits: {
      'Travel - Flight': 50000,
      'Travel - Train': 20000,
      'Taxi/Cab': 5000,
      Fuel: 10000,
      Hotel: 15000,
      'Food & Beverages': 2000,
      'Office Supplies': 5000,
      'Client Entertainment': 10000,
      Training: 25000,
      Communication: 5000,
      Medical: 15000,
      Other: 5000,
    },
    requiredFieldsByCategory: {
      'Travel - Flight': ['destination', 'vendor', 'project'],
      'Travel - Train': ['destination', 'vendor', 'project'],
      Hotel: ['destination', 'vendor', 'project'],
      'Client Entertainment': ['attendees', 'vendor', 'project'],
    },
    receiptRequirements: {
      required: true,
      allowedFileTypes: ['image/jpeg', 'image/png', 'application/pdf'],
      maxFileSize: 10,
      maxFiles: 5,
    },
    approvalThresholds: {
      managerApprovalRequired: 5000,
      financeApprovalRequired: 25000,
      additionalApprovalCategories: ['Travel - Flight', 'Hotel', 'Client Entertainment'],
    },
    timeLimits: {
      maxSubmissionDelayDays: 30,
      maxReceiptAgeDays: 90,
      businessDaysOnly: false,
    },
  };

  async getCurrentPolicies(): Promise<PolicySummary> {
    // In a real implementation, this would fetch from database
    // For now, return default policies
    return this.defaultPolicies;
  }

  async getPolicySummary(): Promise<PolicySummary> {
    return this.getCurrentPolicies();
  }

  async validateExpense(expenseData: any): Promise<ValidationResult> {
    const result: ValidationResult = {
      isValid: true,
      errors: [],
      warnings: [],
      policyViolations: [],
      approachingLimits: [],
    };

    // Validate amount
    if (expenseData.amount > this.defaultPolicies.maxExpenseAmount) {
      result.isValid = false;
      result.errors.push(
        `Expense amount exceeds maximum limit of ${this.defaultPolicies.maxExpenseAmount}`
      );
    }

    // Validate category limit
    if (expenseData.category && this.defaultPolicies.categoryLimits[expenseData.category]) {
      const categoryLimit = this.defaultPolicies.categoryLimits[expenseData.category];
      if (expenseData.amount > categoryLimit) {
        result.isValid = false;
        result.errors.push(
          `Expense amount exceeds category limit of ${categoryLimit} for ${expenseData.category}`
        );
      }
    }

    // Validate receipt requirements
    if (
      this.defaultPolicies.receiptRequirements.required &&
      (!expenseData.receipts || expenseData.receipts.length === 0)
    ) {
      result.isValid = false;
      result.errors.push('Receipt is required for this expense');
    }

    // Check for approaching limits
    if (expenseData.amount > this.defaultPolicies.autoApprovalThreshold) {
      result.warnings.push(
        'Expense amount exceeds auto-approval threshold and will require manual approval'
      );
    }

    return result;
  }

  async updatePolicies(policyData: Partial<PolicySummary>): Promise<PolicySummary> {
    // In a real implementation, this would update the database
    // For now, merge with default policies
    const updatedPolicies = { ...this.defaultPolicies, ...policyData };

    // Update default policies for future use
    Object.assign(this.defaultPolicies, updatedPolicies);

    return updatedPolicies;
  }

  async resetToDefaults(): Promise<PolicySummary> {
    // Reset to default policies
    return this.defaultPolicies;
  }

  async getComplianceReport(filters?: any): Promise<ComplianceReport> {
    // In a real implementation, this would generate a report from database
    // For now, return mock data
    return {
      summary: {
        totalExpenses: 150,
        policyViolations: 12,
        complianceRate: 92.0,
      },
      violations: [],
      categoryBreakdown: {},
      monthlyTrends: {},
    };
  }
}
