import { Component, input, computed } from '@angular/core';

@Component({
  selector: 'app-status-badge',
  imports: [],
  templateUrl: './status-badge.html',
  styleUrl: './status-badge.css',
})
export class StatusBadge {
  status = input<string>('');

  getStatusClass() {
    switch (this.status()?.toUpperCase()) {
      case 'DRAFT':
        return 'bg-gray-100 text-gray-800';
      case 'PENDING_MANAGER':
        return 'bg-yellow-100 text-yellow-800';
      case 'PENDING_FINANCE':
        return 'bg-orange-100 text-orange-800';
      case 'APPROVED_MANAGER':
        return 'bg-blue-100 text-blue-800';
      case 'APPROVED':
        return 'bg-green-100 text-green-800';
      case 'REJECTED':
        return 'bg-red-100 text-red-800';
      case 'REIMBURSED':
        return 'bg-emerald-100 text-emerald-800';
      case 'CLARIFICATION_REQUESTED':
        return 'bg-purple-100 text-purple-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  }

  getStatusText() {
    switch (this.status()?.toUpperCase()) {
      case 'DRAFT':
        return 'Draft';
      case 'PENDING_MANAGER':
        return 'Pending Manager';
      case 'PENDING_FINANCE':
        return 'Pending Finance';
      case 'APPROVED_MANAGER':
        return 'Approved by Manager';
      case 'APPROVED':
        return 'Approved';
      case 'REJECTED':
        return 'Rejected';
      case 'REIMBURSED':
        return 'Reimbursed';
      case 'CLARIFICATION_REQUESTED':
        return 'Clarification Needed';
      default:
        return this.status();
    }
  }
}
