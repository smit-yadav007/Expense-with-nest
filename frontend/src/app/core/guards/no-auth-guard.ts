import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth';

export const noAuthGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const token = authService.getToken();

  if (token) {
    // User is authenticated, redirect to dashboard
    // We could decode token to get role and redirect appropriately
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const userRole = payload.role;

      switch (userRole) {
        case 'EMPLOYEE':
          router.navigate(['/employee/dashboard']);
          break;
        case 'MANAGER':
          router.navigate(['/manager/dashboard']);
          break;
        case 'FINANCE':
          router.navigate(['/finance/dashboard']);
          break;
        case 'ADMIN':
          router.navigate(['/admin/dashboard']);
          break;
        default:
          router.navigate(['/employee/dashboard']);
      }
    } catch (error) {
      // If token decode fails, just go to employee dashboard
      router.navigate(['/employee/dashboard']);
    }
    return false;
  }

  return true; // Allow access to auth routes if not authenticated
};
