import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, tap, catchError, throwError } from 'rxjs';
import { Router } from '@angular/router';
import { LoginDto, RegisterDto, AuthResponseDto, UserRole } from '@task-management/data';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  organizationId: string;
  roles: UserRole[];
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly API_URL = 'http://localhost:3000/api';
  private readonly TOKEN_KEY = 'auth_token';
  private readonly USER_KEY = 'current_user';

  // Signals for reactive state management
  private currentUserSubject = new BehaviorSubject<User | null>(this.getUserFromStorage());
  public currentUser$ = this.currentUserSubject.asObservable();

  // Signal-based state
  public isAuthenticated = signal<boolean>(this.hasToken());
  public currentUser = signal<User | null>(this.getUserFromStorage());

  constructor() {
    // Initialize authentication state from local storage
    this.checkAuthStatus();
  }

  /**
   * Login with email and password
   */
  login(credentials: LoginDto): Observable<AuthResponseDto> {
    return this.http.post<AuthResponseDto>(`${this.API_URL}/auth/login`, credentials).pipe(
      tap(response => {
        this.handleAuthSuccess(response);
      }),
      catchError(error => {
        console.error('Login error:', error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Register a new user
   */
  register(userData: RegisterDto): Observable<AuthResponseDto> {
    return this.http.post<AuthResponseDto>(`${this.API_URL}/auth/register`, userData).pipe(
      tap(response => {
        this.handleAuthSuccess(response);
      }),
      catchError(error => {
        console.error('Registration error:', error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Logout and clear all stored data
   */
  logout(): void {
    // Clear storage
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    
    // Update state
    this.currentUserSubject.next(null);
    this.currentUser.set(null);
    this.isAuthenticated.set(false);
    
    // Navigate to login
    this.router.navigate(['/login']);
  }

  /**
   * Get the current JWT token
   */
  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  /**
   * Check if user is authenticated
   */
  hasToken(): boolean {
    return !!this.getToken();
  }

  /**
   * Get the current user
   */
  getCurrentUser(): User | null {
    return this.currentUser();
  }

  /**
   * Check if user has a specific role
   */
  hasRole(role: UserRole): boolean {
    const user = this.getCurrentUser();
    return user ? user.roles.includes(role) : false;
  }

  /**
   * Check if user has any of the specified roles
   */
  hasAnyRole(roles: UserRole[]): boolean {
    const user = this.getCurrentUser();
    if (!user) return false;
    return roles.some(role => user.roles.includes(role));
  }

  /**
   * Check if user is an Owner
   */
  isOwner(): boolean {
    return this.hasRole(UserRole.OWNER);
  }

  /**
   * Check if user is an Admin
   */
  isAdmin(): boolean {
    return this.hasRole(UserRole.ADMIN);
  }

  /**
   * Check if user is a Viewer
   */
  isViewer(): boolean {
    return this.hasRole(UserRole.VIEWER);
  }

  /**
   * Check if user can manage tasks (Owner or Admin)
   */
  canManageTasks(): boolean {
    return this.hasAnyRole([UserRole.OWNER, UserRole.ADMIN]);
  }

  /**
   * Check if user can only view tasks
   */
  isViewOnly(): boolean {
    return this.hasRole(UserRole.VIEWER) && !this.canManageTasks();
  }

  /**
   * Handle successful authentication
   */
  private handleAuthSuccess(response: AuthResponseDto): void {
    // Store token
    localStorage.setItem(this.TOKEN_KEY, response.access_token);
    
    // Store user data
    const user: User = {
      id: response.user.id,
      email: response.user.email,
      firstName: response.user.firstName,
      lastName: response.user.lastName,
      organizationId: response.user.organizationId,
      roles: response.user.roles,
    };
    localStorage.setItem(this.USER_KEY, JSON.stringify(user));
    
    // Update state
    this.currentUserSubject.next(user);
    this.currentUser.set(user);
    this.isAuthenticated.set(true);
  }

  /**
   * Get user from local storage
   */
  private getUserFromStorage(): User | null {
    const userJson = localStorage.getItem(this.USER_KEY);
    if (userJson) {
      try {
        return JSON.parse(userJson);
      } catch (e) {
        console.error('Error parsing user from storage:', e);
        return null;
      }
    }
    return null;
  }

  /**
   * Check authentication status on service initialization
   */
  private checkAuthStatus(): void {
    const token = this.getToken();
    const user = this.getUserFromStorage();
    
    if (token && user) {
      this.isAuthenticated.set(true);
      this.currentUser.set(user);
      this.currentUserSubject.next(user);
    } else {
      this.isAuthenticated.set(false);
      this.currentUser.set(null);
      this.currentUserSubject.next(null);
    }
  }

  /**
   * Refresh user data from API (optional - for future use)
   */
  refreshUser(): Observable<User> {
    // This would call a /me endpoint to get current user
    // For now, just return the stored user
    return new Observable(observer => {
      const user = this.getCurrentUser();
      if (user) {
        observer.next(user);
        observer.complete();
      } else {
        observer.error('No user found');
      }
    });
  }
}
