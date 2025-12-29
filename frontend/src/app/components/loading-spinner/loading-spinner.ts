import { Component, input } from '@angular/core';

@Component({
  selector: 'app-loading-spinner',
  imports: [],
  templateUrl: './loading-spinner.html',
  styleUrl: './loading-spinner.css',
})
export class LoadingSpinner {
  size = input<'small' | 'medium' | 'large'>('medium');
  message = input<string>('');
  showSkeleton = input<boolean>(false);
  skeletonCount = input<number>(3);

  getSizeClasses() {
    switch (this.size()) {
      case 'small':
        return 'h-8 w-8';
      case 'medium':
        return 'h-12 w-12';
      case 'large':
        return 'h-16 w-16';
      default:
        return 'h-12 w-12';
    }
  }

  getSpinnerSizeClasses() {
    switch (this.size()) {
      case 'small':
        return 'h-8 w-8 border-2';
      case 'medium':
        return 'h-12 w-12 border-4';
      case 'large':
        return 'h-16 w-16 border-4';
      default:
        return 'h-12 w-12 border-4';
    }
  }

  getSkeletonItems() {
    return Array(this.skeletonCount()).fill(0);
  }
}
