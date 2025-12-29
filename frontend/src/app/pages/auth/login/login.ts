import { Component, OnInit } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../core/services/auth';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-login',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login implements OnInit {
  email = '';
  password = '';
  showPassword = false;
  isLoading = false;
  errorMessage = '';
  successMessage = '';

  constructor(
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute,
  ) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      if (params['verified'] === 'true') {
        this.successMessage = 'Email verified successfully! You can now log in.';
        // Clear the query parameter
        this.router.navigate([], {
          queryParams: { verified: null },
          queryParamsHandling: 'merge',
        });
      } else if (params['verified'] === 'false') {
        this.errorMessage = 'Email verification failed or link expired. Please try again.';
        // Clear the query parameter
        this.router.navigate([], {
          queryParams: { verified: null },
          queryParamsHandling: 'merge',
        });
      }
    });
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  onSubmit(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.authService
      .login({
        email: this.email,
        password: this.password,
      })
      .subscribe({
        next: (response: any) => {
          //console.log('Login response:', response); // Debug log

          // Handle different response structures
          const token = response.token || response.data?.token || response.accessToken;

          if (!token) {
            console.error('No token found in response:', response);
            this.errorMessage = 'Login successful but no token received';
            this.isLoading = false;
            return;
          }

          this.authService.storeToken(token);

          try {
            // Decode token to get user role
            const payload = JSON.parse(atob(token.split('.')[1]));
            const userRole = payload.role;

            // Redirect based on role
            switch (userRole) {
              case 'EMPLOYEE':
                this.router.navigate(['/employee/dashboard']);
                break;
              case 'MANAGER':
                this.router.navigate(['/manager/dashboard']);
                break;
              case 'FINANCE':
                this.router.navigate(['/finance/dashboard']);
                break;
              case 'ADMIN':
                this.router.navigate(['/admin/dashboard']);
                break;
              default:
                this.router.navigate(['/login']);
            }
          } catch (tokenError) {
            console.error('Token decode error:', tokenError);
            this.errorMessage = 'Invalid token format received';
            this.authService.clearToken();
            this.isLoading = false;
          }
        },
        error: (error: any) => {
          this.errorMessage = error.error?.message || 'Login failed. Please try again.';
          this.isLoading = false;
        },
        complete: () => {
          this.isLoading = false;
        },
      });
  }
}
