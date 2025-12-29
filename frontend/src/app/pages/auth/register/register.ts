import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth';
import { AdminService, User } from '../../../core/services/admin.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { v4 as uuidv4 } from 'uuid';

@Component({
  selector: 'app-register',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './register.html',
  styleUrl: './register.css',
})
export class Register {
  name = '';
  email = '';
  password = '';
  confirmPassword = '';
  showPassword = false;
  showConfirmPassword = false;
  department = '';
  role = 'EMPLOYEE';
  employeeId = '';
  reportingManager = '';
  managers: User[] = [];
  isLoading = false;
  isLoadingManagers = false;
  errorMessage = '';

  departmentOptions = [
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

  constructor(
    private authService: AuthService,
    private router: Router,
    private adminService: AdminService,
  ) {
    // Generate employee ID on component initialization
    this.employeeId = 'EMP' + uuidv4().substring(0, 8).toUpperCase();
    // Load managers for dropdown
    this.loadManagers();
  }

  loadManagers(): void {
    this.isLoadingManagers = true;
    this.adminService.getManagers().subscribe({
      next: (response) => {
        this.managers = response.data || [];
        this.isLoadingManagers = false;
      },
      error: (error) => {
        console.error('Failed to load managers:', error);
        this.managers = [];
        this.isLoadingManagers = false;
      },
    });
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  toggleConfirmPasswordVisibility(): void {
    this.showConfirmPassword = !this.showConfirmPassword;
  }

  onSubmit(): void {
    this.isLoading = true;
    this.errorMessage = '';

    if (this.password !== this.confirmPassword) {
      this.errorMessage = 'Passwords do not match';
      this.isLoading = false;
      return;
    }

    const registerPayload = {
      fullName: this.name,
      email: this.email,
      password: this.password,
      department: this.department,
      employeeId: this.employeeId,
      role: this.role,
      reportingManager: this.reportingManager || null,
    };

    this.authService.register(registerPayload).subscribe({
      next: (response: any) => {
        // Redirect to verify email page on successful registration
        this.router.navigate(['/verify-email']);
      },
      error: (error: any) => {
        this.errorMessage = error.error?.message || 'Registration failed. Please try again.';
        this.isLoading = false;
      },
      complete: () => {
        this.isLoading = false;
      },
    });
  }
}
