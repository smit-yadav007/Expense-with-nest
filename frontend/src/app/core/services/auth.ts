import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private apiUrl = 'http://localhost:5000/api/v1/auth'; // Adjust based on your backend URL
  currentUser = signal<any>(null);

  constructor(private http: HttpClient) {}

  login(data: { email: string; password: string }): Observable<any> {
    return this.http.post(`${this.apiUrl}/login`, data);
  }

  register(data: {
    fullName: string;
    email: string;
    password: string;
    department: string;
    employeeId: string;
    role: string;
  }): Observable<any> {
    return this.http.post(`${this.apiUrl}/register`, data);
  }

  verifyEmail(token: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/verify-email`, { token });
  }

  getProfile(): Observable<any> {
    return this.http.get(`${this.apiUrl}/profile`);
  }

  storeToken(token: string): void {
    localStorage.setItem('auth_token', token);
    this.loadUserProfile();
  }

  getToken(): string | null {
    return localStorage.getItem('auth_token');
  }

  clearToken(): void {
    localStorage.removeItem('auth_token');
    this.currentUser.set(null);
  }

  loadUserFromToken(): void {
    const token = this.getToken();
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        this.currentUser.set(payload);
      } catch (error) {
        console.error('Invalid token format:', error);
        this.clearToken();
      }
    }
  }

  loadUserProfile(): void {
    const token = this.getToken();
    if (token) {
      this.getProfile().subscribe({
        next: (response: any) => {
          if (response.success && response.data) {
            this.currentUser.set(response.data);
          }
        },
        error: (error) => {
          console.error('Failed to load user profile:', error);
          // Fallback to token payload if profile API fails
          this.loadUserFromToken();
        },
      });
    }
  }

  logout(): void {
    this.clearToken();
  }
}
