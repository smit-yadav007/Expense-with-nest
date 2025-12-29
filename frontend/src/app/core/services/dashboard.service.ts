import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class DashboardService {
  private apiUrl = 'http://localhost:5000/api/v1/dashboard';

  constructor(private http: HttpClient) {}

  getEmployeeDashboard(): Observable<any> {
    return this.http.get(`${this.apiUrl}/employee`);
  }

  getManagerDashboard(): Observable<any> {
    return this.http.get(`${this.apiUrl}/manager`);
  }

  getFinanceDashboard(): Observable<any> {
    return this.http.get(`${this.apiUrl}/finance`);
  }

  getAdminDashboard(): Observable<any> {
    return this.http.get(`${this.apiUrl}/admin`);
  }
}
