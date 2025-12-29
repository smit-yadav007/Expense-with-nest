import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class ReportsService {
  private apiUrl = 'http://localhost:5000/api/v1/reports';

  constructor(private http: HttpClient) {}

  // Employee Reports
  getEmployeeReport(filters?: any): Observable<any> {
    const params = this.buildQueryParams(filters);
    return this.http.get(`${this.apiUrl}/employee`, { params });
  }

  exportEmployeeReportCSV(filters?: any): Observable<Blob> {
    const params = this.buildQueryParams(filters);
    return this.http.get(`${this.apiUrl}/export/employee/csv`, {
      params,
      responseType: 'blob',
    });
  }

  exportEmployeeReportPDF(filters?: any): Observable<Blob> {
    const params = this.buildQueryParams(filters);
    return this.http.get(`${this.apiUrl}/export/employee/pdf`, {
      params,
      responseType: 'blob',
    });
  }

  // Manager Reports
  getManagerReport(filters?: any): Observable<any> {
    const params = this.buildQueryParams(filters);
    return this.http.get(`${this.apiUrl}/manager`, { params });
  }

  exportManagerReportExcel(filters?: any): Observable<Blob> {
    const params = this.buildQueryParams(filters);
    return this.http.get(`${this.apiUrl}/export/manager/excel`, {
      params,
      responseType: 'blob',
    });
  }

  // Finance Reports
  getFinanceReport(filters?: any): Observable<any> {
    const params = this.buildQueryParams(filters);
    return this.http.get(`${this.apiUrl}/finance`, { params });
  }

  exportFinanceReportExcel(filters?: any): Observable<Blob> {
    const params = this.buildQueryParams(filters);
    return this.http.get(`${this.apiUrl}/export/finance/excel`, {
      params,
      responseType: 'blob',
    });
  }

  // Admin Reports
  getAdminReport(filters?: any): Observable<any> {
    const params = this.buildQueryParams(filters);
    return this.http.get(`${this.apiUrl}/admin`, { params });
  }

  // Helper method to build query parameters
  private buildQueryParams(filters?: any): any {
    if (!filters) return {};

    const params: any = {};

    if (filters.startDate) params.startDate = filters.startDate;
    if (filters.endDate) params.endDate = filters.endDate;
    if (filters.status) params.status = filters.status;
    if (filters.category) params.category = filters.category;
    if (filters.department) params.department = filters.department;
    if (filters.role) params.role = filters.role;
    if (filters.reportType) params.reportType = filters.reportType;
    if (filters.page) params.page = filters.page;
    if (filters.limit) params.limit = filters.limit;

    return params;
  }

  // Download helper method
  downloadFile(blob: Blob, filename: string): void {
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  }
}
