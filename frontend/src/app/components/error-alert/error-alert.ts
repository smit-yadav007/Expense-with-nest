import { Component, input } from '@angular/core';

@Component({
  selector: 'app-error-alert',
  imports: [],
  templateUrl: './error-alert.html',
  styleUrl: './error-alert.css',
})
export class ErrorAlert {
  message = input.required<string>();
  type = input<'error' | 'warning' | 'info'>('error');
  dismissible = input<boolean>(false);
  onDismiss = input<() => void>(() => {});

  getAlertClasses() {
    const baseClasses = 'p-4 rounded-lg border-l-4 flex items-center';
    switch (this.type()) {
      case 'error':
        return `${baseClasses} bg-red-50 border-red-500 text-red-700`;
      case 'warning':
        return `${baseClasses} bg-yellow-50 border-yellow-500 text-yellow-700`;
      case 'info':
        return `${baseClasses} bg-blue-50 border-blue-500 text-blue-700`;
      default:
        return `${baseClasses} bg-red-50 border-red-500 text-red-700`;
    }
  }

  getIconClasses() {
    switch (this.type()) {
      case 'error':
        return 'text-red-400';
      case 'warning':
        return 'text-yellow-400';
      case 'info':
        return 'text-blue-400';
      default:
        return 'text-red-400';
    }
  }

  getIconPath() {
    switch (this.type()) {
      case 'error':
        return 'M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z';
      case 'warning':
        return 'M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z';
      case 'info':
        return 'M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z';
      default:
        return 'M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z';
    }
  }

  dismiss() {
    if (this.dismissible()) {
      this.onDismiss()();
    }
  }
}
