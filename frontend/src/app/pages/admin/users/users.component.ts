import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import {
  AdminService,
  User,
  CreateUserPayload,
  UpdateUserPayload,
  UsersQuery,
} from '../../../core/services/admin.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './users.component.html',
  styleUrls: ['./users.component.css'],
})
export class AdminUsersComponent implements OnInit {
  users = signal<User[]>([]);
  loading = signal(false);
  totalUsers = signal(0);

  // Filters and pagination
  filters = signal({ search: '', role: 'ALL' });
  page = signal(1);
  limit = signal(10);

  // Modal states
  showCreateModal = signal(false);
  showEditModal = signal(false);
  selectedUser = signal<User | null>(null);

  // Form data
  createUserForm = signal<CreateUserPayload>({
    fullName: '',
    email: '',
    password: '',
    role: 'EMPLOYEE',
    department: '',
    employeeId: '',
    reportingManager: '',
  });

  managers = signal<User[]>([]);
  managersLoading = signal(false);

  editUserForm = signal<UpdateUserPayload>({
    fullName: '',
    role: 'EMPLOYEE',
    department: '',
    reportingManager: '',
    isVerified: false,
  });

  roles = ['ALL', 'EMPLOYEE', 'MANAGER', 'FINANCE', 'ADMIN'];
  departments = ['Engineering', 'Sales', 'Marketing', 'HR', 'Finance', 'Operations'];

  constructor(
    private adminService: AdminService,
    private toastService: ToastService,
    private router: Router,
  ) {}

  ngOnInit() {
    this.fetchUsers();
    this.fetchManagers();
  }

  fetchUsers() {
    this.loading.set(true);
    const query: UsersQuery = {
      search: this.filters().search || undefined,
      role: this.filters().role === 'ALL' ? undefined : this.filters().role,
      page: this.page(),
      limit: this.limit(),
    };

    this.adminService.getAllUsers(query).subscribe({
      next: (response) => {
        //console.log('Users API response:', response);
        if (response && response.data && response.data.data && Array.isArray(response.data.data)) {
          this.users.set(response.data.data);
          this.totalUsers.set(response.data.total || response.data.data.length);
        } else {
          this.users.set([]);
          this.totalUsers.set(0);
        }
        this.loading.set(false);
      },
      error: (error) => {
        console.error('Error fetching users:', error);
        this.users.set([]);
        this.totalUsers.set(0);
        this.loading.set(false);
        this.toastService.showToast('Error loading users', 'error');
      },
    });
  }

  fetchManagers() {
    this.managersLoading.set(true);
    this.adminService.getManagers().subscribe({
      next: (response) => {
        if (response && response.data && Array.isArray(response.data)) {
          this.managers.set(response.data);
        } else {
          this.managers.set([]);
        }
        this.managersLoading.set(false);
      },
      error: (error) => {
        console.error('Error fetching managers:', error);
        this.managers.set([]);
        this.managersLoading.set(false);
        this.toastService.showToast('Error loading managers', 'error');
      },
    });
  }

  onSearchChange(event: Event) {
    const target = event.target as HTMLInputElement;
    this.filters.update((f) => ({ ...f, search: target.value }));
    this.page.set(1);
    this.fetchUsers();
  }

  onRoleChange(event: Event) {
    const target = event.target as HTMLSelectElement;
    this.filters.update((f) => ({ ...f, role: target.value }));
    this.page.set(1);
    this.fetchUsers();
  }

  onPageChange(newPage: number) {
    this.page.set(newPage);
    this.fetchUsers();
  }

  openCreateModal() {
    this.showCreateModal.set(true);
    this.resetCreateForm();
  }

  viewUser(user: User) {
    this.router.navigate(['/admin/users', user._id]);
  }

  openEditModal(user: User) {
    this.selectedUser.set(user);
    this.editUserForm.set({
      fullName: user.fullName,
      role: user.role,
      department: user.department || '',
      reportingManager: '', // Will be updated when we implement edit functionality
      isVerified: user.isVerified || false,
    });
    this.showEditModal.set(true);
  }

  closeModals() {
    this.showCreateModal.set(false);
    this.showEditModal.set(false);
    this.selectedUser.set(null);
    this.resetCreateForm();
  }

  resetCreateForm() {
    this.createUserForm.set({
      fullName: '',
      email: '',
      password: '',
      role: 'EMPLOYEE',
      department: '',
      employeeId: '',
      reportingManager: '',
    });
  }

  onCreateUserFormChange(field: keyof CreateUserPayload, event: Event) {
    const target = event.target as HTMLInputElement | HTMLSelectElement;
    this.createUserForm.update((form) => ({
      ...form,
      [field]: target.value,
    }));
  }

  onEditUserFormChange(field: keyof UpdateUserPayload, event: Event) {
    const target = event.target as HTMLInputElement | HTMLSelectElement;
    const value = field === 'isVerified' ? (target as HTMLInputElement).checked : target.value;
    this.editUserForm.update((form) => ({
      ...form,
      [field]: value,
    }));
  }

  createUser() {
    const form = this.createUserForm();
    if (!form.fullName || !form.email || !form.password) {
      this.toastService.showToast('Please fill all required fields', 'error');
      return;
    }

    // Remove empty optional fields
    const payload: CreateUserPayload = {
      fullName: form.fullName,
      email: form.email,
      password: form.password,
      role: form.role,
    };

    if (form.department) payload.department = form.department;
    if (form.employeeId) payload.employeeId = form.employeeId;
    if (form.reportingManager) payload.reportingManager = form.reportingManager;

    this.adminService.createUser(payload).subscribe({
      next: (response) => {
        this.toastService.showToast('User created successfully', 'success');
        this.closeModals();
        this.fetchUsers();
        this.fetchManagers(); // Refresh managers list in case a new manager was added
      },
      error: (error) => {
        console.error('Error creating user:', error);
        this.toastService.showToast('Error creating user', 'error');
      },
    });
  }

  updateUser() {
    const user = this.selectedUser();
    if (!user) return;

    const form = this.editUserForm();
    if (!form.fullName) {
      this.toastService.showToast('Please fill all required fields', 'error');
      return;
    }

    this.adminService.updateUser(user._id, form).subscribe({
      next: () => {
        this.toastService.showToast('User updated successfully', 'success');
        this.closeModals();
        this.fetchUsers();
      },
      error: (error) => {
        console.error('Error updating user:', error);
        this.toastService.showToast('Error updating user', 'error');
      },
    });
  }

  deleteUser(user: User) {
    if (!confirm(`Are you sure you want to delete ${user.fullName}?`)) {
      return;
    }

    this.adminService.deleteUser(user._id).subscribe({
      next: () => {
        this.toastService.showToast('User deleted successfully', 'success');
        this.fetchUsers();
      },
      error: (error) => {
        console.error('Error deleting user:', error);
        this.toastService.showToast('Error deleting user', 'error');
      },
    });
  }

  resendVerification(user: User) {
    this.adminService.resendVerification(user._id).subscribe({
      next: () => {
        this.toastService.showToast('Verification email sent', 'success');
      },
      error: (error) => {
        console.error('Error resending verification:', error);
        this.toastService.showToast('Error sending verification email', 'error');
      },
    });
  }

  get totalPages(): number {
    return Math.ceil(this.totalUsers() / this.limit());
  }

  get pageNumbers(): number[] {
    const pages = [];
    for (let i = 1; i <= this.totalPages; i++) {
      pages.push(i);
    }
    return pages;
  }

  getPaginationEnd(): number {
    return Math.min(this.page() * this.limit(), this.totalUsers());
  }

  getPaginationStart(): number {
    return (this.page() - 1) * this.limit() + 1;
  }

  showToast(message: string, type: 'success' | 'error' = 'success') {
    const toast = document.createElement('div');
    toast.className = `fixed top-4 right-4 px-6 py-3 rounded-lg text-white z-50 ${
      type === 'success' ? 'bg-green-500' : 'bg-red-500'
    }`;
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(() => {
      toast.remove();
    }, 3000);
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

  getVerifiedBadgeClass(isVerified: boolean | undefined): string {
    const baseClass = 'px-2 py-1 text-xs font-medium rounded-full';
    return isVerified
      ? `${baseClass} bg-green-100 text-green-800`
      : `${baseClass} bg-yellow-100 text-yellow-800`;
  }
}
