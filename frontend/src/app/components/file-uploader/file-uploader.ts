import { Component, signal, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface FileWithId extends File {
  id: string;
}

@Component({
  selector: 'app-file-uploader',
  imports: [CommonModule],
  templateUrl: './file-uploader.html',
  styleUrls: ['./file-uploader.css'],
})
export class FileUploader {
  files = signal<FileWithId[]>([]);
  @Output() filesChange = new EventEmitter<File[]>();

  onFiles(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      const newFiles = Array.from(input.files).map((file) => {
        // Create a proper FileWithId object without spreading to preserve file properties
        const fileWithId = new File([file], file.name, {
          type: file.type,
          lastModified: file.lastModified,
        }) as FileWithId;
        fileWithId.id = Math.random().toString(36).substring(7);
        return fileWithId;
      });

      this.files.update((current) => [...current, ...newFiles]);
      this.emitFilesChange();
    }
  }

  removeFile(fileId: string): void {
    this.files.update((current) => current.filter((f) => f.id !== fileId));
    this.emitFilesChange();
  }

  private emitFilesChange(): void {
    const filesWithoutId = this.files().map((fileWithId) => {
      // Create a proper File object without the id
      return new File([fileWithId], fileWithId.name, {
        type: fileWithId.type,
        lastModified: fileWithId.lastModified,
      });
    });
    this.filesChange.emit(filesWithoutId);
  }
}
