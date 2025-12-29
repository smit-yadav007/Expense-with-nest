import { Component, signal, OnInit, computed } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ExpenseService } from '../../../core/services/expense';
import { FileUploader } from '../../../components/file-uploader/file-uploader';
import { AdminService } from '../../../core/services/admin.service';
import { AuthService } from '../../../core/services/auth';
import { PolicyValidatorComponent } from '../../../components/policy-validator/policy-validator';
import { PoliciesService, ValidationResult } from '../../../core/services/policies.service';

@Component({
  selector: 'app-submit-expense',
  imports: [CommonModule, FormsModule, FileUploader, PolicyValidatorComponent],
  templateUrl: './submit-expense.html',
  styleUrl: './submit-expense.css',
})
export class SubmitExpense implements OnInit {
  // Form fields
  title = '';
  category = '';
  expenseDate = '';
  amount = 0;
  currency = 'INR';
  vendor = '';
  paymentMethod = '';
  project = '';
  department = '';
  businessPurpose = '';
  notes = '';
  attendees: string[] = [];

  // State
  isLoading = false;
  errorMessage = '';
  successMessage = '';
  selectedFiles: File[] = [];
  isEditMode = false;
  isClarificationMode = false;
  draftId = '';
  hasManager = false;
  managerCheckLoading = true;

  // Policy validation
  validationResult: ValidationResult | null = null;
  isFormValid = true;
  showPolicyValidation = false;

  // Signal-based expense data for policy validation
  private expenseDataSignal = signal<any>({});

  // Computed property for expense data to prevent continuous API calls
  expenseDataForValidation = computed(() => {
    return {
      title: this.title,
      category: this.category,
      amount: this.amount,
      expenseDate: this.expenseDate,
      businessPurpose: this.businessPurpose,
      vendor: this.vendor,
      paymentMethod: this.paymentMethod,
      receipts: this.selectedFiles.map((file) => ({
        fileName: file.name,
        fileSize: file.size,
        fileType: file.type,
      })),
    };
  });

  // Categories
  categories: any = [];

  departments = [
    'Sales',
    'Engineering',
    'Marketing',
    'Finance',
    'HR',
    'Operations',
    'Legal',
    'IT',
    'Admin',
    'Other',
  ];

  currencies = ['INR', 'USD', 'EUR'];
  paymentMethods = ['Personal Cash', 'Personal Credit Card', 'Company Credit Card'];

  // Get today's date in YYYY-MM-DD format for max date validation
  get todayDate(): string {
    return new Date().toISOString().split('T')[0];
  }

  constructor(
    private expenseService: ExpenseService,
    private router: Router,
    private route: ActivatedRoute,
    private adminService: AdminService,
    private authService: AuthService,
    private policiesService: PoliciesService,
  ) {}

  ngOnInit(): void {
    // Check if user has a manager assigned
    this.checkManagerAssignment();

    // Load categories
    this.loadCategories();

    // Check if we're in edit mode
    this.route.queryParams.subscribe((params) => {
      if (params['draftId'] && params['mode'] === 'edit') {
        this.isEditMode = true;
        this.draftId = params['draftId'];
        this.loadDraftData();
      } else if (params['draftId'] && params['mode'] === 'clarification') {
        this.isClarificationMode = true;
        this.draftId = params['draftId'];
        this.loadDraftData();
      }
    });
  }

  checkManagerAssignment(): void {
    this.managerCheckLoading = true;
    const currentUser = this.authService.currentUser();

    if (currentUser && currentUser.reportingManager) {
      this.hasManager = true;
      this.managerCheckLoading = false;
    } else if (currentUser) {
      // User loaded but no manager assigned
      this.hasManager = false;
      this.managerCheckLoading = false;
    } else {
      // Wait for user profile to load
      this.authService.loadUserProfile();

      // Use a timeout to check for user data since signals don't have subscribe
      let attempts = 0;
      const maxAttempts = 10;

      const checkUser = () => {
        attempts++;
        const user = this.authService.currentUser();

        if (user) {
          this.hasManager = !!user.reportingManager;
          this.managerCheckLoading = false;
        } else if (attempts < maxAttempts) {
          setTimeout(checkUser, 300); // Check again after 300ms
        } else {
          // Timeout fallback
          this.managerCheckLoading = false;
          this.hasManager = false;
        }
      };

      checkUser();
    }
  }

  loadCategories(): void {
    this.adminService.getCategories().subscribe({
      next: (response) => {
        //console.log(response.data);
        const res: any = response.data;
        this.categories = res.data;
      },
      error: (err) => {
        console.error('Failed to load categories:', err);
        // Fallback to default categories if API fails
        this.categories = [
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

  loadDraftData(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.expenseService.getExpenseById(this.draftId).subscribe({
      next: (response) => {
        const expense = response?.data?.expense || response;
        this.populateForm(expense);
        this.isLoading = false;
      },
      error: (err) => {
        this.errorMessage = 'Failed to load draft data';
        this.isLoading = false;
        console.error('Error loading draft:', err);
      },
    });
  }

  populateForm(expense: any): void {
    this.title = expense.title || '';
    this.category = expense.category || '';
    this.expenseDate = expense.expenseDate
      ? new Date(expense.expenseDate).toISOString().split('T')[0]
      : '';
    this.amount = expense.amount || 0;
    this.currency = expense.currency || 'INR';
    this.vendor = expense.vendor || '';
    this.paymentMethod = expense.paymentMethod || '';
    this.project = expense.project || '';
    this.department = expense.department || '';
    this.businessPurpose = expense.businessPurpose || '';
    this.notes = expense.notes || '';
    this.attendees = expense.attendees || [];
  }

  onFilesChange(files: File[]): void {
    //console.log('Files received in component:', files); // Debug log
    this.selectedFiles = files;
  }

  // Handle policy validation result
  onValidationChange(result: ValidationResult): void {
    this.validationResult = result;
    this.isFormValid = result.isValid;

    // Update error message based on validation
    if (!result.isValid && result.errors.length > 0) {
      this.errorMessage = result.errors[0];
    }
  }

  // Handle validation status change
  onIsValidChange(isValid: boolean): void {
    this.isFormValid = isValid;
  }

  validateForm(): boolean {
    // Basic form validation
    if (!this.title.trim()) {
      this.errorMessage = 'Title is required';
      return false;
    }
    if (!this.category) {
      this.errorMessage = 'Category is required';
      return false;
    }
    if (!this.expenseDate) {
      this.errorMessage = 'Expense date is required';
      return false;
    }
    if (new Date(this.expenseDate) > new Date()) {
      this.errorMessage = 'Expense date cannot be in the future';
      return false;
    }
    if (!this.amount || this.amount <= 0) {
      this.errorMessage = 'Amount must be greater than 0';
      return false;
    }
    if (!this.paymentMethod) {
      this.errorMessage = 'Payment method is required';
      return false;
    }
    if (!this.businessPurpose.trim() || this.businessPurpose.trim().length < 50) {
      this.errorMessage = 'Business purpose must be at least 50 characters';
      return false;
    }

    // Policy validation check
    if (this.validationResult && !this.validationResult.isValid) {
      this.errorMessage = this.validationResult.errors[0] || 'Policy validation failed';
      return false;
    }

    return true;
  }

  async saveDraft(): Promise<void> {
    if (!this.validateForm()) return;

    this.isLoading = true;
    this.errorMessage = '';

    try {
      const formData = new FormData();

      // Add all form fields
      formData.append('title', this.title);
      formData.append('category', this.category);
      formData.append('expenseDate', this.expenseDate);
      formData.append('amount', this.amount.toString());
      formData.append('currency', this.currency);
      formData.append('vendor', this.vendor);
      formData.append('paymentMethod', this.paymentMethod);
      formData.append('project', this.project);
      formData.append('department', this.department);
      formData.append('businessPurpose', this.businessPurpose);
      formData.append('notes', this.notes);
      formData.append('status', 'DRAFT');

      // Add attendees if any
      if (this.attendees.length > 0) {
        this.attendees.forEach((attendee) => {
          formData.append('attendees', attendee);
        });
      }

      // Add files if any
      this.selectedFiles.forEach((file) => {
        formData.append('receipts', file);
      });

      if (this.isEditMode) {
        // Update existing draft
        this.expenseService.updateDraftExpenseWithFiles(this.draftId, formData).subscribe({
          next: () => {
            this.successMessage = 'Draft updated successfully!';
            setTimeout(() => {
              this.router.navigate(['/employee/my-expenses']);
            }, 2000);
          },
          error: (error: any) => {
            this.errorMessage = error.error?.message || 'Failed to update draft';
          },
          complete: () => {
            this.isLoading = false;
          },
        });
      } else if (this.isClarificationMode) {
        // Update clarification expense
        this.expenseService.updateClarificationExpenseWithFiles(this.draftId, formData).subscribe({
          next: () => {
            this.successMessage = 'Clarification expense updated successfully!';
            setTimeout(() => {
              this.router.navigate(['/employee/my-expenses']);
            }, 2000);
          },
          error: (error: any) => {
            this.errorMessage = error.error?.message || 'Failed to update clarification expense';
          },
          complete: () => {
            this.isLoading = false;
          },
        });
      } else {
        // Create new draft
        this.expenseService.saveDraftWithFiles(formData).subscribe({
          next: () => {
            this.successMessage = 'Expense saved as draft successfully!';
            setTimeout(() => {
              this.router.navigate(['/employee/my-expenses']);
            }, 2000);
          },
          error: (error: any) => {
            this.errorMessage = error.error?.message || 'Failed to save draft';
          },
          complete: () => {
            this.isLoading = false;
          },
        });
      }
    } catch (error) {
      this.errorMessage = 'An error occurred while saving draft';
      this.isLoading = false;
    }
  }

  async submitExpense(): Promise<void> {
    if (!this.validateForm()) return;

    // Check if user has a manager assigned
    if (!this.hasManager) {
      this.errorMessage =
        'You must have a manager assigned before submitting expenses. Please contact your administrator.';
      return;
    }

    // Better file validation
    if (!this.selectedFiles || this.selectedFiles.length === 0) {
      this.errorMessage = 'At least one receipt is required for submission';
      return;
    }

    // Check if files are valid File objects
    const validFiles = this.selectedFiles.filter((file) => file instanceof File && file.size > 0);
    if (validFiles.length === 0) {
      this.errorMessage = 'Please select valid receipt files';
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    try {
      const formData = new FormData();

      // Add all form fields
      formData.append('title', this.title);
      formData.append('category', this.category);
      formData.append('expenseDate', this.expenseDate);
      formData.append('amount', this.amount.toString());
      formData.append('currency', this.currency);
      formData.append('vendor', this.vendor);
      formData.append('paymentMethod', this.paymentMethod);
      formData.append('project', this.project);
      formData.append('department', this.department);
      formData.append('businessPurpose', this.businessPurpose);
      formData.append('notes', this.notes);
      formData.append('status', 'SUBMIT');

      // Add attendees if any
      if (this.attendees.length > 0) {
        this.attendees.forEach((attendee) => {
          formData.append('attendees', attendee);
        });
      }

      // Add valid files
      //console.log('Valid files to upload:', validFiles); // Debug log
      validFiles.forEach((file) => {
        //console.log('Appending file to FormData:', file.name, file.size); // Debug log
        formData.append('receipts', file);
      });

      if (this.isEditMode) {
        // Update draft and submit
        this.expenseService.updateDraftExpenseWithFiles(this.draftId, formData).subscribe({
          next: () => {
            this.successMessage = 'Draft updated and submitted successfully!';
            setTimeout(() => {
              this.router.navigate(['/employee/my-expenses']);
            }, 2000);
          },
          error: (error: any) => {
            this.errorMessage = error.error?.message || 'Failed to update and submit draft';
          },
          complete: () => {
            this.isLoading = false;
          },
        });
      } else if (this.isClarificationMode) {
        // Update clarification expense and resubmit
        this.expenseService.updateClarificationExpenseWithFiles(this.draftId, formData).subscribe({
          next: () => {
            this.successMessage = 'Clarification expense updated and resubmitted successfully!';
            setTimeout(() => {
              this.router.navigate(['/employee/my-expenses']);
            }, 2000);
          },
          error: (error: any) => {
            this.errorMessage =
              error.error?.message || 'Failed to update and resubmit clarification expense';
          },
          complete: () => {
            this.isLoading = false;
          },
        });
      } else {
        // Create new expense
        this.expenseService.submitExpenseWithFiles(formData).subscribe({
          next: () => {
            this.successMessage = 'Expense submitted for approval successfully!';
            setTimeout(() => {
              this.router.navigate(['/employee/my-expenses']);
            }, 2000);
          },
          error: (error: any) => {
            this.errorMessage = error.error?.message || 'Failed to submit expense';
          },
          complete: () => {
            this.isLoading = false;
          },
        });
      }
    } catch (error) {
      this.errorMessage = 'An error occurred while submitting expense';
      this.isLoading = false;
    }
  }
}
