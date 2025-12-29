import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from './auth';

@Injectable({
  providedIn: 'root',
})
export class ExpenseService {
  private apiUrl = 'http://localhost:5000/api/v1';

  constructor(private http: HttpClient) {}

  saveDraft(payload: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/expenses`, {
      ...payload,
      status: 'DRAFT',
    });
  }

  getManagerDashboard(): Observable<any> {
    return this.http.get(`${this.apiUrl}/dashboard/manager`);
  }

  submitExpense(payload: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/expenses`, {
      ...payload,
      status: 'SUBMIT',
    });
  }

  // Note: Backend handles file uploads in the same endpoint as expense creation
  // No separate upload endpoint needed

  saveDraftWithFiles(formData: FormData): Observable<any> {
    return this.http.post(`${this.apiUrl}/expenses`, formData);
  }

  submitExpenseWithFiles(formData: FormData): Observable<any> {
    //console.log('FormData being sent:');
    for (let [key, value] of formData.entries()) {
      //console.log(key, value);
    }
    return this.http.post(`${this.apiUrl}/expenses`, formData);
  }

  getMyExpenses(query?: any): Observable<any> {
    const params = new URLSearchParams(query).toString();
    return this.http.get(`${this.apiUrl}/expenses/my${params ? '?' + params : ''}`);
  }

  getExpenseById(id: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/expenses/${id}`);
  }

  updateDraftExpense(id: string, data: any): Observable<any> {
    return this.http.patch(`${this.apiUrl}/expenses/${id}`, data);
  }

  updateDraftExpenseWithFiles(id: string, formData: FormData): Observable<any> {
    return this.http.patch(`${this.apiUrl}/expenses/${id}`, formData);
  }

  updateClarificationExpense(id: string, data: any): Observable<any> {
    return this.http.patch(`${this.apiUrl}/expenses/${id}/clarification`, data);
  }

  updateClarificationExpenseWithFiles(id: string, formData: FormData): Observable<any> {
    return this.http.patch(`${this.apiUrl}/expenses/${id}/clarification`, formData);
  }

  deleteDraftExpense(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/expenses/${id}`);
  }

  withdrawExpense(id: string): Observable<any> {
    return this.http.patch(`${this.apiUrl}/expenses/${id}/withdraw`, {});
  }

  // Manager-specific APIs
  getPendingManagerExpenses(query?: any): Observable<any> {
    const params = new URLSearchParams(query).toString();
    return this.http.get(`${this.apiUrl}/manager/pending${params ? '?' + params : ''}`);
  }

  approveExpense(id: string, payload: { comment?: string }): Observable<any> {
    return this.http.patch(`${this.apiUrl}/manager/approve/${id}`, payload);
  }

  rejectExpense(id: string, payload: { reason: string }): Observable<any> {
    return this.http.patch(`${this.apiUrl}/manager/reject/${id}`, payload);
  }

  askClarification(id: string, payload: { message: string }): Observable<any> {
    return this.http.patch(`${this.apiUrl}/manager/clarify/${id}`, payload);
  }

  getEmployeeExpenseHistory(employeeId: string, limit: number = 10): Observable<any> {
    return this.http.get(`${this.apiUrl}/manager/employee-history/${employeeId}?limit=${limit}`);
  }

  processReimbursement(id: string): Observable<any> {
    return this.http.patch(`${this.apiUrl}/expenses/${id}/process-reimbursement`, {});
  }

  // Finance-specific APIs
  getFinanceDashboard(): Observable<any> {
    //console.log('Fetching finance dashboard data');
    return this.http.get(`${this.apiUrl}/dashboard/finance`);
  }

  getPendingFinanceExpenses(query?: any): Observable<any> {
    const params = new URLSearchParams(query).toString();
    //console.log('Fetching pending finance expenses with params:', params);
    return this.http.get(`${this.apiUrl}/finance/pending${params ? '?' + params : ''}`);
  }

  processReimbursementWithDetails(
    id: string,
    payload: {
      transactionId: string;
      paidAmount: number;
      paidDate: string;
      note: string;
    },
  ): Observable<any> {
    //console.log('Processing reimbursement for expense:', id, 'with payload:', payload);
    return this.http.patch(`${this.apiUrl}/finance/process/${id}`, payload);
  }

  batchProcess(
    ids: string[],
    payload: {
      transactionId: string;
      paidAmount: number;
      paidDate: string;
      note: string;
    },
  ): Observable<any> {
    //console.log('Batch processing expenses:', ids, 'with payload:', payload);
    return this.http.post(`${this.apiUrl}/finance/expenses/batch-process`, { ids, ...payload });
  }

  rejectReimbursement(id: string, payload: { reason: string }): Observable<any> {
    //console.log('Rejecting reimbursement for expense:', id, 'with reason:', payload.reason);
    return this.http.patch(`${this.apiUrl}/finance/reject/${id}`, payload);
  }

  getReimbursementHistory(query?: any): Observable<any> {
    const params = new URLSearchParams(query).toString();
    //console.log('Fetching reimbursement history with params:', params);
    return this.http.get(`${this.apiUrl}/finance/history${params ? '?' + params : ''}`);
  }

  // Manager-specific APIs for team expenses
  getTeamExpenses(query?: any): Observable<any> {
    const params = new URLSearchParams(query).toString();
    //console.log('Fetching team expenses with params:', params);
    return this.http.get(`${this.apiUrl}/manager/team-expenses${params ? '?' + params : ''}`);
  }

  getTeamMembers(): Observable<any> {
    //console.log('Fetching team members');
    return this.http.get(`${this.apiUrl}/manager/team-members`);
  }

  getCategories(): Observable<any> {
    //console.log('Fetching categories');
    return this.http.get(`${this.apiUrl}/admin/categories`);
  }
}
