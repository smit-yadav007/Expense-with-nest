import { Component, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth';

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.css',
})
export class Sidebar {
  constructor(private authService: AuthService) {}

  get currentUser() {
    return this.authService.currentUser;
  }

  get userRole() {
    return this.currentUser()?.role;
  }

  logout(): void {
    this.authService.logout();
  }
}
