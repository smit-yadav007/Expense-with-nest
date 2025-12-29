import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface User {
  _id: string;
  fullName: string;
  email: string;
  role: 'EMPLOYEE' | 'MANAGER' | 'FINANCE' | 'ADMIN';
  employeeId?: string;
  department?: string;
  isVerified?: boolean;
  reportingManager?: User | string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Category {
  _id: string;
  name: string;
  createdAt: string;
  updatedAt?: string;
  __v?: number;
  type?: string;
  spendingLimit?: number;
}

export interface AdminStats {
  totalUsers: number;
  totalExpenses: number;
  monthlyStats: Array<{
    month: string;
    totalAmount: number;
    count: number;
    approved: number;
    rejected: number;
  }>;
  categoryBreakdown: Array<{
    category: string;
    totalAmount: number;
    count: number;
  }>;
  roleBreakdown: {
    [key: string]: number;
  };
}

export interface CreateUserPayload {
  fullName: string;
  email: string;
  password: string;
  role: 'EMPLOYEE' | 'MANAGER' | 'FINANCE' | 'ADMIN';
  department?: string;
  employeeId?: string;
  reportingManager?: string;
}

export interface UpdateUserPayload {
  fullName?: string;
  role?: 'EMPLOYEE' | 'MANAGER' | 'FINANCE' | 'ADMIN';
  department?: string;
  reportingManager?: string;
  isVerified?: boolean;
}

export interface CreateCategoryPayload {
  name: string;
}

export interface UpdateCategoryPayload {
  name?: string;
  spendingLimit?: number;
}

export interface UsersQuery {
  search?: string;
  role?: string;
  department?: string;
  page?: number;
  limit?: number;
}

@Injectable({
  providedIn: 'root',
})
export class AdminService {
  private baseUrl = 'http://localhost:5000/api/v1/admin';
  private managerUrl = 'http://localhost:5000/api/v1';
  private userUrl = 'http://localhost:5000/api/v1';

  constructor(private http: HttpClient) {}

  // User Management
  getManagers(): Observable<{ success: boolean; message: string; data: User[] }> {
    return this.http.get<{ success: boolean; message: string; data: User[] }>(
      `${this.managerUrl}/users/managers`,
    );
  }

  getAllUsers(query?: UsersQuery): Observable<{
    success: boolean;
    data: { data: User[]; total: number; page: number; limit: number; totalPages: number };
    message: string;
  }> {
    const params = new URLSearchParams();
    if (query?.search) params.append('search', query.search);
    if (query?.role && query.role !== 'ALL') params.append('role', query.role);
    if (query?.page) params.append('page', query.page.toString());
    if (query?.limit) params.append('limit', query.limit.toString());

    const url = params.toString()
      ? `${this.userUrl}/users?${params.toString()}`
      : `${this.userUrl}/users`;
    return this.http.get<{
      success: boolean;
      data: { data: User[]; total: number; page: number; limit: number; totalPages: number };
      message: string;
    }>(url);
  }

  createUser(
    payload: CreateUserPayload,
  ): Observable<{ success: boolean; message: string; data: User }> {
    return this.http.post<{ success: boolean; message: string; data: User }>(
      `${this.userUrl}/users`,
      payload,
    );
  }

  updateUser(
    id: string,
    payload: UpdateUserPayload,
  ): Observable<{ success: boolean; message: string; data: User }> {
    return this.http.patch<{ success: boolean; message: string; data: User }>(
      `${this.userUrl}/users/${id}`,
      payload,
    );
  }

  // Assign a manager to an employee using the admin endpoint
  assignManager(
    employeeId: string,
    managerId: string,
  ): Observable<{ success: boolean; message: string; data: User }> {
    return this.http.patch<{ success: boolean; message: string; data: User }>(
      `${this.baseUrl}/users/${employeeId}/assign-manager`,
      { managerId },
    );
  }

  deleteUser(id: string): Observable<void> {
    return this.http.delete<void>(`${this.userUrl}/users/${id}`);
  }

  getUserById(id: string): Observable<{ success: boolean; data: User; message: string }> {
    return this.http.get<{ success: boolean; data: User; message: string }>(
      `${this.userUrl}/users/${id}`,
    );
  }

  resendVerification(id: string): Observable<void> {
    return this.http.patch<void>(`${this.userUrl}/users/${id}/verify`, {});
  }

  // Category Management
  getCategories(): Observable<{ success: boolean; data: Category[]; message: string }> {
    return this.http.get<{ success: boolean; data: Category[]; message: string }>(
      `${this.userUrl}/categories`,
    );
  }

  createCategory(
    payload: CreateCategoryPayload,
  ): Observable<{ success: boolean; data: Category; message: string }> {
    return this.http.post<{ success: boolean; data: Category; message: string }>(
      `${this.userUrl}/categories`,
      payload,
    );
  }

  updateCategory(id: string, payload: UpdateCategoryPayload): Observable<Category> {
    return this.http.patch<Category>(`${this.userUrl}/categories/${id}`, payload);
  }

  deleteCategory(id: string): Observable<void> {
    return this.http.delete<void>(`${this.userUrl}/categories/${id}`);
  }

  // Admin Stats
  getAdminStats(): Observable<{ success: boolean; data: AdminStats; message: string }> {
    return this.http.get<{ success: boolean; data: AdminStats; message: string }>(
      `http://localhost:5000/api/v1/dashboard/admin`,
    );
  }
}
