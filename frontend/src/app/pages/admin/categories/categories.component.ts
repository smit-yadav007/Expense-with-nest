import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  AdminService,
  Category,
  CreateCategoryPayload,
  UpdateCategoryPayload,
} from '../../../core/services/admin.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-admin-categories',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './categories.component.html',
  styleUrls: ['./categories.component.css'],
})
export class AdminCategoriesComponent implements OnInit {
  categories = signal<Category[]>([]);
  loading = signal(false);

  // Modal states
  showAddModal = signal(false);
  showEditModal = signal(false);
  showDeleteModal = signal(false);
  selectedCategory = signal<Category | null>(null);

  // Form data
  createCategoryForm = signal<{ name: string }>({
    name: '',
  });

  editCategoryForm = signal<UpdateCategoryPayload>({
    name: '',
    spendingLimit: undefined,
  });

  constructor(
    private adminService: AdminService,
    private toastService: ToastService,
  ) {}

  ngOnInit() {
    this.fetchCategories();
  }

  fetchCategories() {
    this.loading.set(true);
    this.adminService.getCategories().subscribe({
      next: (response: any) => {
        //console.log('Categories API response:', response);
        if (response && response.data && response.data.data && Array.isArray(response.data.data)) {
          this.categories.set(response.data.data);
        } else {
          this.categories.set([]);
        }
        this.loading.set(false);
      },
      error: (error) => {
        console.error('Error fetching categories:', error);
        this.categories.set([]);
        this.loading.set(false);
        this.toastService.showToast('Error loading categories', 'error');
      },
    });
  }

  openAddModal() {
    this.showAddModal.set(true);
    this.resetCreateForm();
  }

  openEditModal(category: Category) {
    this.selectedCategory.set(category);
    this.editCategoryForm.set({
      name: category.name,
      spendingLimit: category.spendingLimit,
    });
    this.showEditModal.set(true);
  }

  openDeleteModal(category: Category) {
    this.selectedCategory.set(category);
    this.showDeleteModal.set(true);
  }

  closeModals() {
    this.showAddModal.set(false);
    this.showEditModal.set(false);
    this.showDeleteModal.set(false);
    this.selectedCategory.set(null);
    this.resetCreateForm();
  }

  resetCreateForm() {
    this.createCategoryForm.set({
      name: '',
    });
  }

  onCreateFormChange(field: 'name', event: Event) {
    const target = event.target as HTMLInputElement;
    const value = target.value;

    this.createCategoryForm.update((form) => ({
      ...form,
      [field]: value,
    }));
  }

  onEditFormChange(field: keyof UpdateCategoryPayload, event: Event) {
    const target = event.target as HTMLInputElement;
    const value =
      field === 'spendingLimit'
        ? target.value
          ? parseFloat(target.value)
          : undefined
        : target.value;

    this.editCategoryForm.update((form) => ({
      ...form,
      [field]: value,
    }));
  }

  createCategory() {
    const form = this.createCategoryForm();
    if (!form.name) {
      this.toastService.showToast('Please enter category name', 'error');
      return;
    }

    // Only send the name field as expected by the API
    const payload = { name: form.name };

    this.adminService.createCategory(payload).subscribe({
      next: (response) => {
        //console.log('Category created:', response);
        this.toastService.showToast('Category created successfully', 'success');
        this.closeModals();
        this.fetchCategories();
      },
      error: (error) => {
        console.error('Error creating category:', error);
        this.toastService.showToast('Error creating category', 'error');
      },
    });
  }

  updateCategory() {
    const category = this.selectedCategory();
    if (!category) return;

    const form = this.editCategoryForm();
    if (!form.name) {
      this.toastService.showToast('Please enter category name', 'error');
      return;
    }

    this.adminService.updateCategory(category._id, form).subscribe({
      next: () => {
        this.toastService.showToast('Category updated successfully', 'success');
        this.closeModals();
        this.fetchCategories();
      },
      error: (error) => {
        console.error('Error updating category:', error);
        this.toastService.showToast('Error updating category', 'error');
      },
    });
  }

  deleteCategory() {
    const category = this.selectedCategory();
    if (!category) return;

    this.adminService.deleteCategory(category._id).subscribe({
      next: () => {
        this.toastService.showToast('Category deleted successfully', 'success');
        this.closeModals();
        this.fetchCategories();
      },
      error: (error) => {
        console.error('Error deleting category:', error);
        this.toastService.showToast('Error deleting category', 'error');
      },
    });
  }

  confirmDeleteCategory(category: Category) {
    this.openDeleteModal(category);
  }

  formatAmount(amount: number | undefined): string {
    if (amount === undefined || amount === null) {
      return 'No limit';
    }
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  }

  getTypeBadgeClass(type: string): string {
    const baseClass = 'px-2 py-1 text-xs font-medium rounded-full';
    switch (type.toLowerCase()) {
      case 'travel':
        return `${baseClass} bg-blue-100 text-blue-800`;
      case 'food':
        return `${baseClass} bg-green-100 text-green-800`;
      case 'office':
        return `${baseClass} bg-purple-100 text-purple-800`;
      case 'training':
        return `${baseClass} bg-yellow-100 text-yellow-800`;
      case 'equipment':
        return `${baseClass} bg-red-100 text-red-800`;
      default:
        return `${baseClass} bg-gray-100 text-gray-800`;
    }
  }

  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString();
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
}
