import { Component, input } from '@angular/core';

interface FileItem {
  fileName: string;
  url: string;
  fileSize?: number;
  fileType?: string;
}

@Component({
  selector: 'app-file-preview',
  imports: [],
  templateUrl: './file-preview.html',
  styleUrl: './file-preview.css',
})
export class FilePreview {
  file = input.required<FileItem>();
  showDownload = input<boolean>(true);
  size = input<'small' | 'medium' | 'large'>('medium');

  isImageFile(filename: string): boolean {
    const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'];
    const ext = filename.split('.').pop()?.toLowerCase();
    return imageExtensions.includes(ext || '');
  }

  isPdfFile(filename: string): boolean {
    return filename.toLowerCase().endsWith('.pdf');
  }

  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  getSizeClasses() {
    switch (this.size()) {
      case 'small':
        return 'h-12 w-12';
      case 'medium':
        return 'h-16 w-16';
      case 'large':
        return 'h-20 w-20';
      default:
        return 'h-16 w-16';
    }
  }

  openFile() {
    window.open(this.file().url, '_blank');
  }
}
