import { Component } from '@angular/core';
import { ToastService, Toast } from '../../core/services/toast.service';

@Component({
  selector: 'app-toast',
  standalone: true,
  template: `
    <div class="fixed bottom-4 right-4 z-50 space-y-2">
      @for (toast of toastService.toasts(); track toast.id) {
        <div
          [class]="getToastClasses(toast.type)"
          class="toast-item px-6 py-3 rounded-lg shadow-lg text-white transform transition-all duration-300 ease-in-out"
          (click)="toastService.removeToast(toast.id)"
        >
          <div class="flex items-center space-x-2">
            <span class="text-sm font-medium">{{ toast.message }}</span>
            <button
              class="ml-4 text-white hover:text-gray-200"
              (click)="$event.stopPropagation(); toastService.removeToast(toast.id)"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M6 18L18 6M6 6l12 12"
                ></path>
              </svg>
            </button>
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .toast-item {
        animation: slideIn 0.3s ease-out;
      }

      @keyframes slideIn {
        from {
          transform: translateX(100%);
          opacity: 0;
        }
        to {
          transform: translateX(0);
          opacity: 1;
        }
      }
    `,
  ],
})
export class ToastComponent {
  constructor(public toastService: ToastService) {}

  getToastClasses(type: string): string {
    const baseClasses = 'px-6 py-3 rounded-lg shadow-lg text-white cursor-pointer';

    switch (type) {
      case 'success':
        return `${baseClasses} bg-green-500 hover:bg-green-600`;
      case 'error':
        return `${baseClasses} bg-red-500 hover:bg-red-600`;
      case 'warning':
        return `${baseClasses} bg-yellow-500 hover:bg-yellow-600`;
      case 'info':
        return `${baseClasses} bg-blue-500 hover:bg-blue-600`;
      default:
        return `${baseClasses} bg-gray-500 hover:bg-gray-600`;
    }
  }
}
