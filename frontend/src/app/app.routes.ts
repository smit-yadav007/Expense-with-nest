import { Routes } from '@angular/router';
import { Login } from './pages/auth/login/login';
import { Register } from './pages/auth/register/register';
import { EmailVerify } from './pages/auth/email-verify/email-verify';
import { authGuard } from './core/guards/auth-guard';
import { roleGuard } from './core/guards/role-guard';
import { redirectIfAuthenticatedGuard } from './core/guards/redirect-if-authenticated-guard';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: Login, canActivate: [redirectIfAuthenticatedGuard] },
  { path: 'register', component: Register, canActivate: [redirectIfAuthenticatedGuard] },
  { path: 'verify-email', component: EmailVerify, canActivate: [redirectIfAuthenticatedGuard] },
  {
    path: 'unauthorized',
    loadComponent: () => import('./pages/unauthorized/unauthorized').then((m) => m.Unauthorized),
  },
  {
    path: 'profile',
    loadComponent: () => import('./pages/profile/profile').then((m) => m.ProfileComponent),
    canActivate: [authGuard],
  },
  {
    path: 'employee',
    canActivate: [authGuard, roleGuard(['EMPLOYEE'])],
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./pages/employee/dashboard/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'submit',
        loadComponent: () =>
          import('./pages/employee/submit-expense/submit-expense').then((m) => m.SubmitExpense),
      },
      {
        path: 'my-expenses',
        loadComponent: () =>
          import('./pages/employee/my-expenses/my-expenses').then((m) => m.MyExpenses),
      },
      {
        path: 'expense/:id',
        loadComponent: () =>
          import('./pages/employee/expense-details/expense-details').then(
            (m) => m.ExpenseDetailsComponent,
          ),
      },
      {
        path: 'reports',
        loadComponent: () =>
          import('./pages/employee/reports/reports').then((m) => m.EmployeeReports),
      },
    ],
  },
  {
    path: 'manager',
    canActivate: [authGuard, roleGuard(['MANAGER'])],
    children: [
      {
        path: 'dashboard',
        loadComponent: () => import('./pages/manager/dashboard/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'pending-approvals',
        loadComponent: () =>
          import('./pages/manager/pending-approvals/pending-approvals').then(
            (m) => m.PendingApprovalsComponent,
          ),
      },
      {
        path: 'review/:id',
        loadComponent: () =>
          import('./pages/manager/review-expense/review-expense').then(
            (m) => m.ReviewExpenseComponent,
          ),
      },
      {
        path: 'team-expenses',
        loadComponent: () =>
          import('./pages/manager/team-expenses/team-expenses').then(
            (m) => m.TeamExpensesComponent,
          ),
      },
      {
        path: 'reports',
        loadComponent: () =>
          import('./pages/manager/reports/reports').then((m) => m.ManagerReports),
      },
    ],
  },
  {
    path: 'finance',
    canActivate: [authGuard, roleGuard(['FINANCE'])],
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./pages/finance/dashboard/dashboard').then((m) => m.FinanceDashboardComponent),
      },
      {
        path: 'pending',
        loadComponent: () =>
          import('./pages/finance/pending-reimbursements/pending-reimbursements').then(
            (m) => m.PendingReimbursementsComponent,
          ),
      },
      {
        path: 'pending-reimbursements',
        redirectTo: 'pending',
        pathMatch: 'full',
      },
      {
        path: 'process/:id',
        loadComponent: () =>
          import('./pages/finance/process-reimbursement/process-reimbursement').then(
            (m) => m.ProcessReimbursementComponent,
          ),
      },
      {
        path: 'process',
        loadComponent: () =>
          import('./pages/finance/process-reimbursement/process-reimbursement').then(
            (m) => m.ProcessReimbursementComponent,
          ),
      },
      {
        path: 'reimbursement-history',
        loadComponent: () =>
          import('./pages/finance/reimbursement-history/reimbursement-history').then(
            (m) => m.ReimbursementHistoryComponent,
          ),
      },
      {
        path: 'reports',
        loadComponent: () =>
          import('./pages/finance/reports/reports').then((m) => m.FinanceReports),
      },
    ],
  },
  {
    path: 'admin',
    canActivate: [authGuard, roleGuard(['ADMIN'])],
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./pages/admin/dashboard/dashboard.component').then(
            (m) => m.AdminDashboardComponent,
          ),
      },
      {
        path: 'users',
        loadComponent: () =>
          import('./pages/admin/users/users.component').then((m) => m.AdminUsersComponent),
      },
      {
        path: 'users/:id',
        loadComponent: () =>
          import('./pages/admin/users/user-details.component').then((m) => m.UserDetailsComponent),
      },
      {
        path: 'categories',
        loadComponent: () =>
          import('./pages/admin/categories/categories.component').then(
            (m) => m.AdminCategoriesComponent,
          ),
      },
      {
        path: 'assign-manager',
        loadComponent: () =>
          import('./pages/admin/assign-manager/assign-manager.component').then(
            (m) => m.AssignManagerComponent,
          ),
      },
      {
        path: 'policies',
        loadComponent: () =>
          import('./pages/admin/policies/policies-management').then(
            (m) => m.PoliciesManagementComponent,
          ),
      },
      {
        path: 'reports',
        loadComponent: () => import('./pages/admin/reports/reports').then((m) => m.AdminReports),
      },
    ],
  },
  {
    path: '**',
    loadComponent: () => import('./pages/not-found/not-found').then((m) => m.NotFoundComponent),
  },
];
