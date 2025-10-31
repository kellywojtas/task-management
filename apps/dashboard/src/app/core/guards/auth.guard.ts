import { inject } from '@angular/core';
import { CanActivateFn, Router, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { UserRole } from '@task-management/data';

/**
 * Auth Guard to protect routes that require authentication
 * Uses Angular's functional guard approach
 */
export const authGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isAuthenticated()) {
    return true;
  }

  // Store the attempted URL for redirecting after login
  router.navigate(['/login'], {
    queryParams: { returnUrl: state.url }
  });
  return false;
};

/**
 * Role Guard to protect routes that require specific roles
 * Usage in routes: canActivate: [roleGuard], data: { roles: [UserRole.OWNER, UserRole.ADMIN] }
 */
export const roleGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // First check if user is authenticated
  if (!authService.isAuthenticated()) {
    router.navigate(['/login'], {
      queryParams: { returnUrl: state.url }
    });
    return false;
  }

  // Check if route requires specific roles
  const requiredRoles = route.data['roles'] as UserRole[];
  if (requiredRoles && requiredRoles.length > 0) {
    if (authService.hasAnyRole(requiredRoles)) {
      return true;
    } else {
      // User doesn't have required role, redirect to access denied or dashboard
      router.navigate(['/access-denied']);
      return false;
    }
  }

  // No specific roles required, just authentication
  return true;
};

/**
 * Owner Guard - Only allows Owners
 */
export const ownerGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isAuthenticated()) {
    router.navigate(['/login'], {
      queryParams: { returnUrl: state.url }
    });
    return false;
  }

  if (authService.isOwner()) {
    return true;
  }

  router.navigate(['/access-denied']);
  return false;
};

/**
 * Admin Guard - Allows Owners and Admins
 */
export const adminGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isAuthenticated()) {
    router.navigate(['/login'], {
      queryParams: { returnUrl: state.url }
    });
    return false;
  }

  if (authService.canManageTasks()) {
    return true;
  }

  router.navigate(['/access-denied']);
  return false;
};

/**
 * Guest Guard - Only allows non-authenticated users (for login/register pages)
 */
export const guestGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isAuthenticated()) {
    return true;
  }

  // User is already authenticated, redirect to dashboard
  router.navigate(['/dashboard']);
  return false;
};
