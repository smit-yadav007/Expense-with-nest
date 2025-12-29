import { Component, signal, OnInit } from '@angular/core';
import { RouterOutlet, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Sidebar } from './components/sidebar/sidebar';
import { Topbar } from './components/topbar/topbar';
import { ToastComponent } from './components/toast/toast.component';
import { AuthService } from './core/services/auth';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Sidebar, Topbar, CommonModule, ToastComponent],
  templateUrl: './app.html',
  styleUrls: ['./app.css'],
})
export class App implements OnInit {
  protected readonly title = signal('frontend');
  private authRoutes = ['/login', '/register', '/verify-email', '/unauthorized'];

  constructor(
    private router: Router,
    private authService: AuthService,
  ) {}

  ngOnInit(): void {
    this.authService.loadUserProfile();
  }

  isAuthRoute(): boolean {
    const currentUrl = this.router.url;
    return this.authRoutes.some((route) => currentUrl.includes(route));
  }
}
