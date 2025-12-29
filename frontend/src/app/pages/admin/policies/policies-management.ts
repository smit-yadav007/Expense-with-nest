import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { PoliciesService, PolicySummary } from '../../../core/services/policies.service';
import { AdminService } from '../../../core/services/admin.service';

@Component({
  selector: 'app-policies-management',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './policies-management.html',
  styleUrls: ['./policies-management.css'],
})
export class PoliciesManagementComponent implements OnInit {
  isLoading = false;
  isSaving = false;
  errorMessage = '';
  successMessage = '';

  // Policy data
  policySummary: PolicySummary | null = null;
  originalPolicySummary: PolicySummary | null = null;

  // Form data
  maxExpenseAmount: number = 100000;
  maxReceiptAgeDays: number = 90;
  autoApprovalThreshold: number = 5000;
  categoryLimits: { [key: string]: number } = {};
  requiredFieldsByCategory: { [key: string]: string[] } = {};
  receiptRequirements = {
    required: true,
    allowedFileTypes: ['image/jpeg', 'image/png', 'application/pdf'],
    maxFileSize: 10,
    maxFiles: 5,
  };
  approvalThresholds = {
    managerApprovalRequired: 5000,
    financeApprovalRequired: 25000,
    additionalApprovalCategories: [] as string[],
  };
  timeLimits = {
    maxSubmissionDelayDays: 30,
    maxReceiptAgeDays: 90,
    businessDaysOnly: false,
  };

  // Categories for dropdowns
  availableCategories: string[] = [];
  availableFields: string[] = [
    'destination',
    'vendor',
    'attendees',
    'project',
    'department',
    'notes',
  ];

  // UI state
  activeTab = 'general';
  hasChanges = false;

  constructor(
    private policiesService: PoliciesService,
    private adminService: AdminService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.loadPolicies();
    this.loadCategories();
  }

  loadPolicies(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.policiesService.getPolicies().subscribe({
      next: (data) => {
        const policies = data.data || data;
        this.populateFormData(policies);
        this.originalPolicySummary = JSON.parse(JSON.stringify(policies));
        this.isLoading = false;
      },
      error: (error) => {
        this.errorMessage = 'Failed to load policies';
        this.isLoading = false;
        console.error('Error loading policies:', error);
      },
    });
  }

  loadCategories(): void {
    this.adminService.getCategories().subscribe({
      next: (response: any) => {
        // Handle response structure: { success: true, data: { data: [{ name: "..." }, ...] } }
        const categoriesData = response.data?.data || response.data || [];
        this.availableCategories = Array.isArray(categoriesData)
          ? categoriesData.map((cat: any) => cat.name || cat)
          : [];
      },
      error: (error) => {
        console.error('Error loading categories:', error);
        this.availableCategories = [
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
      },
    });
  }

  populateFormData(policies: any): void {
    this.maxExpenseAmount = policies.maxExpenseAmount || 100000;
    this.maxReceiptAgeDays = policies.maxReceiptAgeDays || 90;
    this.autoApprovalThreshold = policies.autoApprovalThreshold || 5000;
    this.categoryLimits = policies.categoryLimits || {};
    this.requiredFieldsByCategory = policies.requiredFieldsByCategory || {};

    if (policies.receiptRequirements) {
      this.receiptRequirements = { ...this.receiptRequirements, ...policies.receiptRequirements };
    }

    if (policies.approvalThresholds) {
      this.approvalThresholds = { ...this.approvalThresholds, ...policies.approvalThresholds };
    }

    if (policies.timeLimits) {
      this.timeLimits = { ...this.timeLimits, ...policies.timeLimits };
    }
  }

  onFieldChange(): void {
    this.hasChanges = this.checkForChanges();
  }

  checkForChanges(): boolean {
    if (!this.originalPolicySummary) return false;

    const currentData = this.getPolicyData();
    return JSON.stringify(currentData) !== JSON.stringify(this.originalPolicySummary);
  }

  getPolicyData(): any {
    return {
      maxExpenseAmount: this.maxExpenseAmount,
      maxReceiptAgeDays: this.maxReceiptAgeDays,
      autoApprovalThreshold: this.autoApprovalThreshold,
      categoryLimits: this.categoryLimits,
      requiredFieldsByCategory: this.requiredFieldsByCategory,
      receiptRequirements: this.receiptRequirements,
      approvalThresholds: this.approvalThresholds,
      timeLimits: this.timeLimits,
    };
  }

  savePolicies(): void {
    this.isSaving = true;
    this.errorMessage = '';
    this.successMessage = '';

    const policyData = this.getPolicyData();

    this.policiesService.updatePolicies(policyData).subscribe({
      next: (response) => {
        this.successMessage = 'Policies updated successfully!';
        this.originalPolicySummary = JSON.parse(JSON.stringify(policyData));
        this.hasChanges = false;
        this.isSaving = false;

        setTimeout(() => {
          this.successMessage = '';
        }, 3000);
      },
      error: (error) => {
        this.errorMessage = 'Failed to update policies';
        this.isSaving = false;
        console.error('Error updating policies:', error);
      },
    });
  }

  resetToDefaults(): void {
    if (
      confirm(
        'Are you sure you want to reset all policies to default values? This action cannot be undone.',
      )
    ) {
      this.isSaving = true;

      this.policiesService.resetPolicies().subscribe({
        next: (response) => {
          const defaultPolicies = response.data || response;
          this.populateFormData(defaultPolicies);
          this.originalPolicySummary = JSON.parse(JSON.stringify(defaultPolicies));
          this.hasChanges = false;
          this.isSaving = false;
          this.successMessage = 'Policies reset to defaults successfully!';

          setTimeout(() => {
            this.successMessage = '';
          }, 3000);
        },
        error: (error) => {
          this.errorMessage = 'Failed to reset policies';
          this.isSaving = false;
          console.error('Error resetting policies:', error);
        },
      });
    }
  }

  // Category limit management
  addCategoryLimit(category: string, limit: number): void {
    if (category && limit > 0) {
      this.categoryLimits[category] = limit;
      this.onFieldChange();
    }
  }

  removeCategoryLimit(category: string): void {
    delete this.categoryLimits[category];
    this.onFieldChange();
  }

  // Required fields management
  addRequiredField(category: string, field: string): void {
    if (!this.requiredFieldsByCategory[category]) {
      this.requiredFieldsByCategory[category] = [];
    }
    if (!this.requiredFieldsByCategory[category].includes(field)) {
      this.requiredFieldsByCategory[category].push(field);
      this.onFieldChange();
    }
  }

  removeRequiredField(category: string, field: string): void {
    if (this.requiredFieldsByCategory[category]) {
      const index = this.requiredFieldsByCategory[category].indexOf(field);
      if (index > -1) {
        this.requiredFieldsByCategory[category].splice(index, 1);
        if (this.requiredFieldsByCategory[category].length === 0) {
          delete this.requiredFieldsByCategory[category];
        }
        this.onFieldChange();
      }
    }
  }

  // Additional approval categories management
  addApprovalCategory(category: string): void {
    if (!this.approvalThresholds.additionalApprovalCategories.includes(category)) {
      this.approvalThresholds.additionalApprovalCategories.push(category);
      this.onFieldChange();
    }
  }

  removeApprovalCategory(category: string): void {
    const index = this.approvalThresholds.additionalApprovalCategories.indexOf(category);
    if (index > -1) {
      this.approvalThresholds.additionalApprovalCategories.splice(index, 1);
      this.onFieldChange();
    }
  }

  // File type management
  addFileType(fileType: string): void {
    if (!this.receiptRequirements.allowedFileTypes.includes(fileType)) {
      this.receiptRequirements.allowedFileTypes.push(fileType);
      this.onFieldChange();
    }
  }

  removeFileType(fileType: string): void {
    const index = this.receiptRequirements.allowedFileTypes.indexOf(fileType);
    if (index > -1) {
      this.receiptRequirements.allowedFileTypes.splice(index, 1);
      this.onFieldChange();
    }
  }

  // Tab navigation
  setActiveTab(tab: string): void {
    this.activeTab = tab;
  }

  // Helper methods
  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
    }).format(amount);
  }

  getCategoryLimit(category: string): number {
    return this.categoryLimits[category] || 0;
  }

  getRequiredFields(category: string): string[] {
    return this.requiredFieldsByCategory[category] || [];
  }

  isApprovalCategory(category: string): boolean {
    return this.approvalThresholds.additionalApprovalCategories.includes(category);
  }

  navigateBack(): void {
    this.router.navigate(['/admin/dashboard']);
  }
}
