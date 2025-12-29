import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService, User, UpdateUserPayload } from '../../../core/services/admin.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-assign-manager',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './assign-manager.component.html',
  styleUrls: ['./assign-manager.component.css'],
})
export class AssignManagerComponent implements OnInit {
  employees = signal<User[]>([]);
  managers = signal<User[]>([]);
  loading = signal(false);
  updating = signal(false);

  // Filters
  searchEmployee = signal('');
  searchManager = signal('');
  selectedDepartment = signal('ALL');

  departments = ['ALL', 'Engineering', 'Sales', 'Marketing', 'HR', 'Finance', 'Operations'];

  // Assignment form
  selectedEmployee = signal<User | null>(null);
  selectedManager = signal<User | null>(null);

  constructor(
    private adminService: AdminService,
    private toastService: ToastService,
  ) {}

  ngOnInit() {
    this.fetchEmployees();
    this.fetchManagers();
  }

  fetchEmployees() {
    this.loading.set(true);
    this.adminService
      .getAllUsers({
        role: 'EMPLOYEE',
        search: this.searchEmployee() || undefined,
        department: this.selectedDepartment() === 'ALL' ? undefined : this.selectedDepartment(),
      })
      .subscribe({
        next: (response) => {
          if (response?.data?.data && Array.isArray(response.data.data)) {
            const employeesWithoutManagers = response.data.data.filter(
              (employee) => !employee.reportingManager,
            );
            this.employees.set(employeesWithoutManagers);
          } else {
            this.employees.set([]);
          }
          this.loading.set(false);
        },
        error: (error) => {
          console.error('Error fetching employees:', error);
          this.employees.set([]);
          this.loading.set(false);
          this.toastService.showToast('Error loading employees', 'error');
        },
      });
  }

  fetchManagers() {
    this.adminService.getManagers().subscribe({
      next: (response) => {
        if (response?.data && Array.isArray(response.data)) {
          this.managers.set(response.data);
        } else {
          this.managers.set([]);
        }
      },
      error: (error) => {
        console.error('Error fetching managers:', error);
        this.managers.set([]);
        this.toastService.showToast('Error loading managers', 'error');
      },
    });
  }

  onEmployeeSearch(event: Event) {
    const target = event.target as HTMLInputElement;
    this.searchEmployee.set(target.value);
    this.fetchEmployees();
  }

  onManagerSearch(event: Event) {
    const target = event.target as HTMLInputElement;
    this.searchManager.set(target.value);
  }

  onDepartmentChange(event: Event) {
    const target = event.target as HTMLSelectElement;
    this.selectedDepartment.set(target.value);
    this.fetchEmployees();
  }

  selectEmployee(employee: User) {
    this.selectedEmployee.set(employee);
  }

  selectManager(manager: User) {
    this.selectedManager.set(manager);
  }

  assignManager() {
    const employee = this.selectedEmployee();
    const manager = this.selectedManager();

    if (!employee || !manager) {
      this.toastService.showToast('Please select both an employee and a manager', 'error');
      return;
    }

    if (employee._id === manager._id) {
      this.toastService.showToast('Cannot assign an employee as their own manager', 'error');
      return;
    }

    this.updating.set(true);

    this.adminService.assignManager(employee._id, manager._id).subscribe({
      next: (response) => {
        this.toastService.showToast(
          `${employee.fullName} has been assigned to ${manager.fullName}`,
          'success',
        );
        this.updating.set(false);
        this.clearSelection();
        this.fetchEmployees(); // Refresh to show updated assignments
      },
      error: (error) => {
        console.error('Error assigning manager:', error);
        this.toastService.showToast(error.error?.message || 'Error assigning manager', 'error');
        this.updating.set(false);
      },
    });
  }

  clearSelection() {
    this.selectedEmployee.set(null);
    this.selectedManager.set(null);
  }

  getManagerName(reportingManager: string | User | undefined): string {
    if (!reportingManager) return 'Not Assigned';

    // If it's a string (ID), find the manager by ID
    if (typeof reportingManager === 'string') {
      const manager = this.managers().find((m) => m._id === reportingManager);
      return manager ? manager.fullName : 'Not Assigned';
    }

    // If it's a User object, return the full name directly
    return reportingManager.fullName || 'Not Assigned';
  }

  getFilteredManagers(): User[] {
    const searchTerm = this.searchManager().toLowerCase();
    if (!searchTerm) return this.managers();

    return this.managers().filter(
      (manager) =>
        manager.fullName.toLowerCase().includes(searchTerm) ||
        manager.email.toLowerCase().includes(searchTerm) ||
        (manager.department && manager.department.toLowerCase().includes(searchTerm)),
    );
  }

  getRoleBadgeClass(role: string): string {
    const baseClass = 'px-2 py-1 text-xs font-medium rounded-full';
    switch (role) {
      case 'ADMIN':
        return `${baseClass} bg-purple-100 text-purple-800`;
      case 'FINANCE':
        return `${baseClass} bg-green-100 text-green-800`;
      case 'MANAGER':
        return `${baseClass} bg-blue-100 text-blue-800`;
      case 'EMPLOYEE':
        return `${baseClass} bg-gray-100 text-gray-800`;
      default:
        return `${baseClass} bg-gray-100 text-gray-800`;
    }
  }

  getDepartmentBadgeClass(department: string | undefined): string {
    const baseClass = 'px-2 py-1 text-xs font-medium rounded-full';
    if (!department) return `${baseClass} bg-gray-100 text-gray-800`;

    switch (department.toLowerCase()) {
      case 'engineering':
        return `${baseClass} bg-indigo-100 text-indigo-800`;
      case 'sales':
        return `${baseClass} bg-emerald-100 text-emerald-800`;
      case 'marketing':
        return `${baseClass} bg-pink-100 text-pink-800`;
      case 'hr':
        return `${baseClass} bg-orange-100 text-orange-800`;
      case 'finance':
        return `${baseClass} bg-yellow-100 text-yellow-800`;
      case 'operations':
        return `${baseClass} bg-cyan-100 text-cyan-800`;
      default:
        return `${baseClass} bg-gray-100 text-gray-800`;
    }
  }
}
