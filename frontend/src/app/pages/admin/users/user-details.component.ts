import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { AdminService, User } from '../../../core/services/admin.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-user-details',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './user-details.component.html',
})
export class UserDetailsComponent implements OnInit {
  user = signal<User | null>(null);
  loading = signal(false);
  showEditModal = signal(false);
  showDeleteModal = signal(false);
  showUpdateManagerModal = signal(false);

  editForm = signal({
    fullName: '',
    role: 'EMPLOYEE',
    department: '',
    reportingManager: '',
    isVerified: false,
  });

  managers = signal<User[]>([]);
  managersLoading = signal(false);
  updateManagerForm = signal('');

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private adminService: AdminService,
    private toastService: ToastService,
  ) {}

  ngOnInit() {
    const userId = this.route.snapshot.paramMap.get('id');
    if (userId) {
      this.loadUser(userId);
      this.loadManagers();
    }
  }

  loadUser(id: string) {
    this.loading.set(true);
    this.adminService.getUserById(id).subscribe({
      next: (response) => {
        if (response && response.data) {
          this.user.set(response.data);
          this.editForm.set({
            fullName: response.data.fullName,
            role: response.data.role,
            department: response.data.department || '',
            reportingManager: (response.data.reportingManager as any)?._id || '',
            isVerified: response.data.isVerified || false,
          });
          // Initialize update manager form with current manager ID
          this.updateManagerForm.set((response.data.reportingManager as any)?._id || '');
        }
        this.loading.set(false);
      },
      error: (error) => {
        console.error('Error loading user:', error);
        this.toastService.showToast('Error loading user', 'error');
        this.loading.set(false);
      },
    });
  }

  loadManagers() {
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

  openEditModal() {
    this.showEditModal.set(true);
  }

  openDeleteModal() {
    this.showDeleteModal.set(true);
  }

  openUpdateManagerModal() {
    this.showUpdateManagerModal.set(true);
  }

  closeModals() {
    this.showEditModal.set(false);
    this.showDeleteModal.set(false);
    this.showUpdateManagerModal.set(false);
  }

  closeUpdateManagerModal() {
    this.showUpdateManagerModal.set(false);
  }

  onEditFormChange(field: string, event: Event) {
    const target = event.target as HTMLInputElement | HTMLSelectElement;
    const value = field === 'isVerified' ? (target as HTMLInputElement).checked : target.value;
    this.editForm.update((form) => ({
      ...form,
      [field]: value,
    }));
  }

  onUpdateManagerFormChange(event: Event) {
    const target = event.target as HTMLSelectElement;
    this.updateManagerForm.set(target.value);
  }

  updateUser() {
    const user = this.user();
    if (!user) return;

    const form = this.editForm();
    if (!form.fullName) {
      this.toastService.showToast('Please fill all required fields', 'error');
      return;
    }

    const payload: any = {
      fullName: form.fullName,
      role: form.role,
      isVerified: form.isVerified,
    };

    if (form.department) payload.department = form.department;
    if (form.reportingManager) payload.reportingManager = form.reportingManager;

    this.adminService.updateUser(user._id, payload).subscribe({
      next: () => {
        this.toastService.showToast('User updated successfully', 'success');
        this.closeModals();
        this.loadUser(user._id);
      },
      error: (error) => {
        console.error('Error updating user:', error);
        this.toastService.showToast('Error updating user', 'error');
      },
    });
  }

  updateManager() {
    const user = this.user();
    if (!user) return;

    const managerId = this.updateManagerForm();
    const payload: any = {
      reportingManager: managerId || null, // Allow clearing the manager
    };

    this.adminService.updateUser(user._id, payload).subscribe({
      next: () => {
        const managerName = managerId
          ? this.managers().find((m) => m._id === managerId)?.fullName || 'Selected Manager'
          : 'No Manager';
        this.toastService.showToast(`Manager updated to ${managerName}`, 'success');
        this.closeUpdateManagerModal();
        this.loadUser(user._id);
      },
      error: (error) => {
        console.error('Error updating manager:', error);
        this.toastService.showToast('Error updating manager', 'error');
      },
    });
  }

  deleteUser() {
    const user = this.user();
    if (!user) return;

    this.adminService.deleteUser(user._id).subscribe({
      next: () => {
        this.toastService.showToast('User deleted successfully', 'success');
        this.router.navigate(['/admin/users']);
      },
      error: (error) => {
        console.error('Error deleting user:', error);
        this.toastService.showToast('Error deleting user', 'error');
      },
    });
  }

  resendVerification() {
    const user = this.user();
    if (!user) return;

    this.adminService.resendVerification(user._id).subscribe({
      next: () => {
        this.toastService.showToast('Verification email sent', 'success');
      },
      error: (error) => {
        console.error('Error sending verification:', error);
        this.toastService.showToast('Error sending verification email', 'error');
      },
    });
  }

  goBack() {
    this.router.navigate(['/admin/users']);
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

  getManagerInfo(reportingManager: User | string): string {
    if (typeof reportingManager === 'string') {
      return reportingManager;
    }
    return `${reportingManager.fullName} - ${reportingManager.email}`;
  }
}
