import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { catchError, throwError } from 'rxjs';
import { Router } from '@angular/router';

/**
 * HTTP Interceptor to add JWT token to all outgoing requests
 * Uses Angular's functional interceptor approach
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const token = authService.getToken();

  // Clone the request and add authorization header if token exists
  let authReq = req;
  if (token) {
    authReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
  }

  // Handle the request and catch any authentication errors
  return next(authReq).pipe(
    catchError((error) => {
      // If we get a 401 Unauthorized, logout and redirect to login
      if (error.status === 401) {
        authService.logout();
        router.navigate(['/login'], {
          queryParams: { returnUrl: router.url }
        });
      }
      
      // If we get a 403 Forbidden, show an error message
      if (error.status === 403) {
        console.error('Access denied: You do not have permission to access this resource');
        // You could also navigate to an "access denied" page
        // router.navigate(['/access-denied']);
      }

      return throwError(() => error);
    })
  );
};
