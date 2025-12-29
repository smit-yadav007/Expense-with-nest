import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth';

export const roleGuard = (allowedRoles: string[]): CanActivateFn => {
  return (route, state) => {
    const authService = inject(AuthService);
    const router = inject(Router);

    const token = authService.getToken();

    if (!token) {
      router.navigate(['/login']);
      return false;
    }

    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const userRole = payload.role;

      if (allowedRoles.includes(userRole)) {
        return true; // User has required role
      } else {
        router.navigate(['/unauthorized']);
        return false;
      }
    } catch (error) {
      console.error('Token decode error:', error);
      router.navigate(['/login']);
      return false;
    }
  };
};
