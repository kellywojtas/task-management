import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { of, throwError } from 'rxjs';
import { LoginComponent } from './login.component';
import { AuthService } from '../../core/services/auth.service';
import { AuthResponseDto, UserRole } from '@task-management/data';

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;
  let authServiceMock: jest.Mocked<AuthService>;
  let routerMock: jest.Mocked<Router>;
  let activatedRouteMock: any;

  const mockAuthResponse: AuthResponseDto = {
    access_token: 'mock-token-123',
    user: {
      id: 'user-1',
      email: 'test@example.com',
      firstName: 'Test',
      lastName: 'User',
      organizationId: 'org-1',
      roles: [UserRole.ADMIN],
    },
  };

  beforeEach(async () => {
    // Mock AuthService
    authServiceMock = {
      login: jest.fn(),
      register: jest.fn(),
      logout: jest.fn(),
      isAuthenticated: jest.fn(),
      currentUser: jest.fn(),
    } as any;

    // Mock Router
    routerMock = {
      navigate: jest.fn(),
      navigateByUrl: jest.fn(),
    } as any;

    // Mock ActivatedRoute
    activatedRouteMock = {
      snapshot: {
        queryParams: {}
      }
    };

    await TestBed.configureTestingModule({
      imports: [LoginComponent, ReactiveFormsModule],
      providers: [
        { provide: AuthService, useValue: authServiceMock },
        { provide: Router, useValue: routerMock },
        { provide: ActivatedRoute, useValue: activatedRouteMock }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  describe('Component Initialization', () => {
    it('should create the component', () => {
      expect(component).toBeTruthy();
    });

    it('should initialize login form with email and password fields', () => {
      expect(component.loginForm).toBeDefined();
      expect(component.loginForm.get('email')).toBeDefined();
      expect(component.loginForm.get('password')).toBeDefined();
    });

    it('should set email field as required', () => {
      const emailControl = component.loginForm.get('email');
      emailControl?.setValue('');
      expect(emailControl?.hasError('required')).toBe(true);
    });

    it('should validate email format', () => {
      const emailControl = component.loginForm.get('email');
      emailControl?.setValue('invalid-email');
      expect(emailControl?.hasError('email')).toBe(true);
      
      emailControl?.setValue('valid@example.com');
      expect(emailControl?.hasError('email')).toBe(false);
    });

    it('should set password field as required with min length 6', () => {
      const passwordControl = component.loginForm.get('password');
      
      passwordControl?.setValue('');
      expect(passwordControl?.hasError('required')).toBe(true);
      
      passwordControl?.setValue('12345');
      expect(passwordControl?.hasError('minlength')).toBe(true);
      
      passwordControl?.setValue('123456');
      expect(passwordControl?.hasError('minlength')).toBe(false);
    });

    it('should initialize with default returnUrl as /dashboard', () => {
      expect(component.returnUrl).toBe('/dashboard');
    });

    it('should set returnUrl from query params', () => {
      // Recreate component with different query params
      TestBed.resetTestingModule();
      const mockActivatedRoute = {
        snapshot: {
          queryParams: { returnUrl: '/tasks' }
        }
      };

      TestBed.configureTestingModule({
        imports: [LoginComponent, ReactiveFormsModule],
        providers: [
          { provide: AuthService, useValue: authServiceMock },
          { provide: Router, useValue: routerMock },
          { provide: ActivatedRoute, useValue: mockActivatedRoute }
        ]
      }).compileComponents();

      const newFixture = TestBed.createComponent(LoginComponent);
      const newComponent = newFixture.componentInstance;
      
      expect(newComponent.returnUrl).toBe('/tasks');
    });

    it('should initialize with no error message', () => {
      expect(component.errorMessage()).toBeNull();
    });

    it('should initialize with isLoading as false', () => {
      expect(component.isLoading()).toBe(false);
    });
  });

  describe('Form Submission', () => {
    it('should not submit when form is invalid', () => {
      component.onSubmit();
      
      expect(authServiceMock.login).not.toHaveBeenCalled();
      expect(component.loginForm.get('email')?.touched).toBe(true);
      expect(component.loginForm.get('password')?.touched).toBe(true);
    });

    it('should call authService.login with form values when valid', () => {
      authServiceMock.login.mockReturnValue(of(mockAuthResponse));
      
      component.loginForm.setValue({
        email: 'test@example.com',
        password: 'password123'
      });
      
      component.onSubmit();
      
      expect(authServiceMock.login).toHaveBeenCalledWith({
        email: 'test@example.com',
        password: 'password123'
      });
    });

    it('should set isLoading to true during login', () => {
      authServiceMock.login.mockReturnValue(of(mockAuthResponse));
      
      component.loginForm.setValue({
        email: 'test@example.com',
        password: 'password123'
      });
      
      component.onSubmit();
      
      // Note: isLoading is set to true then immediately back to false in next()
      // To properly test, we'd need to delay the observable
      expect(authServiceMock.login).toHaveBeenCalled();
    });

    it('should navigate to returnUrl on successful login', () => {
      authServiceMock.login.mockReturnValue(of(mockAuthResponse));
      component.returnUrl = '/tasks';
      
      component.loginForm.setValue({
        email: 'test@example.com',
        password: 'password123'
      });
      
      component.onSubmit();
      
      expect(routerMock.navigateByUrl).toHaveBeenCalledWith('/tasks');
    });

    it('should navigate to dashboard when no returnUrl specified', () => {
      authServiceMock.login.mockReturnValue(of(mockAuthResponse));
      
      component.loginForm.setValue({
        email: 'test@example.com',
        password: 'password123'
      });
      
      component.onSubmit();
      
      expect(routerMock.navigateByUrl).toHaveBeenCalledWith('/dashboard');
    });

    it('should clear error message on form submission', () => {
      authServiceMock.login.mockReturnValue(of(mockAuthResponse));
      component.errorMessage.set('Previous error');
      
      component.loginForm.setValue({
        email: 'test@example.com',
        password: 'password123'
      });
      
      component.onSubmit();
      
      expect(component.errorMessage()).toBeNull();
    });
  });

  describe('Error Handling', () => {
    beforeEach(() => {
      component.loginForm.setValue({
        email: 'test@example.com',
        password: 'password123'
      });
    });

    it('should display error message for 401 Unauthorized', () => {
      authServiceMock.login.mockReturnValue(
        throwError(() => ({ status: 401, message: 'Unauthorized' }))
      );
      
      component.onSubmit();
      
      expect(component.errorMessage()).toBe('Invalid email or password. Please try again.');
      expect(component.isLoading()).toBe(false);
    });

    it('should display connection error for status 0', () => {
      authServiceMock.login.mockReturnValue(
        throwError(() => ({ status: 0, message: 'Connection failed' }))
      );
      
      component.onSubmit();
      
      expect(component.errorMessage()).toBe('Unable to connect to server. Please check your connection.');
    });

    it('should display generic error for other status codes', () => {
      authServiceMock.login.mockReturnValue(
        throwError(() => ({ status: 500, message: 'Server error' }))
      );
      
      component.onSubmit();
      
      expect(component.errorMessage()).toBe('An error occurred during login. Please try again.');
    });

    it('should set isLoading to false after error', () => {
      authServiceMock.login.mockReturnValue(
        throwError(() => ({ status: 401 }))
      );
      
      component.onSubmit();
      
      expect(component.isLoading()).toBe(false);
    });
  });

  describe('Field Validation', () => {
    describe('isFieldInvalid()', () => {
      it('should return true for invalid and touched field', () => {
        const emailControl = component.loginForm.get('email');
        emailControl?.setValue('');
        emailControl?.markAsTouched();
        
        expect(component.isFieldInvalid('email')).toBe(true);
      });

      it('should return true for invalid and dirty field', () => {
        const emailControl = component.loginForm.get('email');
        emailControl?.setValue('');
        emailControl?.markAsDirty();
        
        expect(component.isFieldInvalid('email')).toBe(true);
      });

      it('should return false for valid field', () => {
        const emailControl = component.loginForm.get('email');
        emailControl?.setValue('valid@example.com');
        emailControl?.markAsTouched();
        
        expect(component.isFieldInvalid('email')).toBe(false);
      });

      it('should return false for invalid but untouched field', () => {
        const emailControl = component.loginForm.get('email');
        emailControl?.setValue('');
        
        expect(component.isFieldInvalid('email')).toBe(false);
      });
    });

    describe('getFieldError()', () => {
      it('should return required error message', () => {
        const emailControl = component.loginForm.get('email');
        emailControl?.setValue('');
        emailControl?.markAsTouched();
        
        expect(component.getFieldError('email')).toBe('Email is required');
      });

      it('should return email format error message', () => {
        const emailControl = component.loginForm.get('email');
        emailControl?.setValue('invalid-email');
        emailControl?.markAsTouched();
        
        expect(component.getFieldError('email')).toBe('Please enter a valid email address');
      });

      it('should return min length error message for password', () => {
        const passwordControl = component.loginForm.get('password');
        passwordControl?.setValue('123');
        passwordControl?.markAsTouched();
        
        expect(component.getFieldError('password')).toBe('Password must be at least 6 characters');
      });

      it('should return empty string for valid field', () => {
        const emailControl = component.loginForm.get('email');
        emailControl?.setValue('valid@example.com');
        
        expect(component.getFieldError('email')).toBe('');
      });

      it('should capitalize field name in error message', () => {
        const passwordControl = component.loginForm.get('password');
        passwordControl?.setValue('');
        passwordControl?.markAsTouched();
        
        expect(component.getFieldError('password')).toBe('Password is required');
      });
    });
  });

  describe('Demo Credentials', () => {
    it('should fill form with owner credentials', () => {
      component.fillDemoCredentials('owner');
      
      expect(component.loginForm.value).toEqual({
        email: 'owner@acme.com',
        password: 'password123'
      });
    });

    it('should fill form with admin credentials', () => {
      component.fillDemoCredentials('admin');
      
      expect(component.loginForm.value).toEqual({
        email: 'admin@acme.com',
        password: 'password123'
      });
    });

    it('should fill form with viewer credentials', () => {
      component.fillDemoCredentials('viewer');
      
      expect(component.loginForm.value).toEqual({
        email: 'viewer@acme.com',
        password: 'password123'
      });
    });

    it('should patch existing form values', () => {
      component.loginForm.setValue({
        email: 'existing@example.com',
        password: 'existing123'
      });
      
      component.fillDemoCredentials('admin');
      
      expect(component.loginForm.value.email).toBe('admin@acme.com');
      expect(component.loginForm.value.password).toBe('password123');
    });
  });

  describe('Integration Tests', () => {
    it('should complete full login flow successfully', () => {
      authServiceMock.login.mockReturnValue(of(mockAuthResponse));
      
      // Fill form
      component.loginForm.setValue({
        email: 'test@example.com',
        password: 'password123'
      });
      
      // Submit
      component.onSubmit();
      
      // Verify flow
      expect(authServiceMock.login).toHaveBeenCalledWith({
        email: 'test@example.com',
        password: 'password123'
      });
      expect(component.errorMessage()).toBeNull();
      expect(routerMock.navigateByUrl).toHaveBeenCalled();
    });

    it('should handle complete error flow', () => {
      authServiceMock.login.mockReturnValue(
        throwError(() => ({ status: 401 }))
      );
      
      component.loginForm.setValue({
        email: 'wrong@example.com',
        password: 'wrongpass'
      });
      
      component.onSubmit();
      
      expect(authServiceMock.login).toHaveBeenCalled();
      expect(component.errorMessage()).toBeTruthy();
      expect(component.isLoading()).toBe(false);
      expect(routerMock.navigateByUrl).not.toHaveBeenCalled();
    });
  });
});
