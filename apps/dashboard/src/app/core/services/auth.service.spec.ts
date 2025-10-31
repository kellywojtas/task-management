import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { AuthService, User } from './auth.service';
import { LoginDto, RegisterDto, AuthResponseDto, UserRole } from '@task-management/data';

describe('AuthService (Frontend)', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;
  let routerMock: jest.Mocked<Router>;
  
  const API_URL = 'http://localhost:3000/api';
  const TOKEN_KEY = 'auth_token';
  const USER_KEY = 'current_user';

  const mockAuthResponse: AuthResponseDto = {
    access_token: 'mock-jwt-token-12345',
    user: {
      id: 'user-1',
      email: 'test@example.com',
      firstName: 'Test',
      lastName: 'User',
      organizationId: 'org-1',
      roles: [UserRole.ADMIN],
    },
  };

  const mockUser: User = {
    id: 'user-1',
    email: 'test@example.com',
    firstName: 'Test',
    lastName: 'User',
    organizationId: 'org-1',
    roles: [UserRole.ADMIN],
  };

  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear();

    // Create router mock
    routerMock = {
      navigate: jest.fn()
    } as any;

    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        AuthService,
        { provide: Router, useValue: routerMock }
      ]
    });

    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  describe('Initial State', () => {
    it('should create the service', () => {
      expect(service).toBeTruthy();
    });

    it('should initialize with no authenticated user', () => {
      expect(service.isAuthenticated()).toBe(false);
      expect(service.currentUser()).toBeNull();
      expect(service.getCurrentUser()).toBeNull();
    });

    it('should initialize as authenticated if token exists in localStorage', () => {
      // Clear and recreate TestBed with localStorage already populated
      localStorage.setItem(TOKEN_KEY, 'existing-token');
      localStorage.setItem(USER_KEY, JSON.stringify(mockUser));

      // Recreate the service to trigger initialization with stored values
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        imports: [HttpClientTestingModule],
        providers: [
          AuthService,
          { provide: Router, useValue: routerMock }
        ]
      });
      
      const newService = TestBed.inject(AuthService);
      
      expect(newService.isAuthenticated()).toBe(true);
      expect(newService.currentUser()).toEqual(mockUser);
    });
  });

  describe('login()', () => {
    const loginDto: LoginDto = {
      email: 'test@example.com',
      password: 'password123',
    };

    it('should successfully login and store token and user', (done) => {
      service.login(loginDto).subscribe({
        next: (response) => {
          expect(response).toEqual(mockAuthResponse);
          
          // Verify token stored
          const storedToken = localStorage.getItem(TOKEN_KEY);
          expect(storedToken).toBe('mock-jwt-token-12345');
          
          // Verify user stored
          const storedUser = localStorage.getItem(USER_KEY);
          expect(storedUser).toBeTruthy();
          expect(JSON.parse(storedUser!)).toEqual(mockUser);
          
          // Verify state updated
          expect(service.isAuthenticated()).toBe(true);
          expect(service.currentUser()).toEqual(mockUser);
          
          done();
        },
        error: done.fail
      });

      const req = httpMock.expectOne(`${API_URL}/auth/login`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(loginDto);
      req.flush(mockAuthResponse);
    });

    it('should handle login errors', (done) => {
      service.login(loginDto).subscribe({
        next: () => done.fail('should have failed'),
        error: (error) => {
          expect(error).toBeTruthy();
          expect(error.status).toBe(401);
          
          // Verify no token stored on error
          expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
          expect(service.isAuthenticated()).toBe(false);
          
          done();
        }
      });

      const req = httpMock.expectOne(`${API_URL}/auth/login`);
      req.flush({ message: 'Invalid credentials' }, { status: 401, statusText: 'Unauthorized' });
    });

    it('should update currentUser$ observable on successful login', (done) => {
      service.currentUser$.subscribe(user => {
        if (user) {
          expect(user).toEqual(mockUser);
          done();
        }
      });

      service.login(loginDto).subscribe();
      
      const req = httpMock.expectOne(`${API_URL}/auth/login`);
      req.flush(mockAuthResponse);
    });
  });

  describe('register()', () => {
    const registerDto: RegisterDto = {
      email: 'newuser@example.com',
      password: 'password123',
      firstName: 'New',
      lastName: 'User',
      organizationId: 'org-1',
    };

    it('should successfully register and store token and user', (done) => {
      service.register(registerDto).subscribe({
        next: (response) => {
          expect(response).toEqual(mockAuthResponse);
          
          // Verify token stored
          expect(localStorage.getItem(TOKEN_KEY)).toBe('mock-jwt-token-12345');
          
          // Verify user stored
          const storedUser = JSON.parse(localStorage.getItem(USER_KEY)!);
          expect(storedUser).toEqual(mockUser);
          
          // Verify state updated
          expect(service.isAuthenticated()).toBe(true);
          
          done();
        },
        error: done.fail
      });

      const req = httpMock.expectOne(`${API_URL}/auth/register`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(registerDto);
      req.flush(mockAuthResponse);
    });

    it('should handle registration errors', (done) => {
      service.register(registerDto).subscribe({
        next: () => done.fail('should have failed'),
        error: (error) => {
          expect(error).toBeTruthy();
          expect(error.status).toBe(409);
          expect(service.isAuthenticated()).toBe(false);
          done();
        }
      });

      const req = httpMock.expectOne(`${API_URL}/auth/register`);
      req.flush({ message: 'Email already exists' }, { status: 409, statusText: 'Conflict' });
    });
  });

  describe('logout()', () => {
    beforeEach(() => {
      // Setup authenticated state
      localStorage.setItem(TOKEN_KEY, 'mock-token');
      localStorage.setItem(USER_KEY, JSON.stringify(mockUser));
      service['currentUser'].set(mockUser);
      service['isAuthenticated'].set(true);
    });

    it('should clear token and user from localStorage', () => {
      service.logout();
      
      expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
      expect(localStorage.getItem(USER_KEY)).toBeNull();
    });

    it('should clear user state', () => {
      service.logout();
      
      expect(service.isAuthenticated()).toBe(false);
      expect(service.currentUser()).toBeNull();
      expect(service.getCurrentUser()).toBeNull();
    });

    it('should navigate to login page', () => {
      service.logout();
      
      expect(routerMock.navigate).toHaveBeenCalledWith(['/login']);
    });

    it('should update currentUser$ observable', (done) => {
      let emissionCount = 0;
      
      service.currentUser$.subscribe(user => {
        emissionCount++;
        if (emissionCount === 2) {
          expect(user).toBeNull();
          done();
        }
      });

      service.logout();
    });
  });

  describe('Token Management', () => {
    it('getToken() should return token from localStorage', () => {
      localStorage.setItem(TOKEN_KEY, 'test-token-123');
      
      expect(service.getToken()).toBe('test-token-123');
    });

    it('getToken() should return null when no token exists', () => {
      expect(service.getToken()).toBeNull();
    });

    it('hasToken() should return true when token exists', () => {
      localStorage.setItem(TOKEN_KEY, 'test-token');
      
      expect(service.hasToken()).toBe(true);
    });

    it('hasToken() should return false when no token exists', () => {
      expect(service.hasToken()).toBe(false);
    });
  });

  describe('User Information', () => {
    beforeEach(() => {
      localStorage.setItem(USER_KEY, JSON.stringify(mockUser));
      service['currentUser'].set(mockUser);
    });

    it('getCurrentUser() should return current user', () => {
      expect(service.getCurrentUser()).toEqual(mockUser);
    });

    it('currentUser signal should be accessible', () => {
      expect(service.currentUser()).toEqual(mockUser);
    });
  });

  describe('Role Checking', () => {
    describe('hasRole()', () => {
      it('should return true when user has the role', () => {
        service['currentUser'].set(mockUser);
        
        expect(service.hasRole(UserRole.ADMIN)).toBe(true);
      });

      it('should return false when user does not have the role', () => {
        service['currentUser'].set(mockUser);
        
        expect(service.hasRole(UserRole.OWNER)).toBe(false);
      });

      it('should return false when no user is logged in', () => {
        service['currentUser'].set(null);
        
        expect(service.hasRole(UserRole.ADMIN)).toBe(false);
      });
    });

    describe('hasAnyRole()', () => {
      it('should return true when user has at least one of the roles', () => {
        service['currentUser'].set(mockUser);
        
        expect(service.hasAnyRole([UserRole.VIEWER, UserRole.ADMIN])).toBe(true);
      });

      it('should return false when user has none of the roles', () => {
        service['currentUser'].set(mockUser);
        
        expect(service.hasAnyRole([UserRole.VIEWER, UserRole.OWNER])).toBe(false);
      });

      it('should return false when no user is logged in', () => {
        service['currentUser'].set(null);
        
        expect(service.hasAnyRole([UserRole.ADMIN])).toBe(false);
      });
    });

    describe('Role-specific methods', () => {
      it('isOwner() should return true for OWNER role', () => {
        const ownerUser: User = { ...mockUser, roles: [UserRole.OWNER] };
        service['currentUser'].set(ownerUser);
        
        expect(service.isOwner()).toBe(true);
      });

      it('isOwner() should return false for non-OWNER roles', () => {
        service['currentUser'].set(mockUser);
        
        expect(service.isOwner()).toBe(false);
      });

      it('isAdmin() should return true for ADMIN role', () => {
        service['currentUser'].set(mockUser);
        
        expect(service.isAdmin()).toBe(true);
      });

      it('isViewer() should return true for VIEWER role', () => {
        const viewerUser: User = { ...mockUser, roles: [UserRole.VIEWER] };
        service['currentUser'].set(viewerUser);
        
        expect(service.isViewer()).toBe(true);
      });
    });

    describe('Permission helpers', () => {
      it('canManageTasks() should return true for OWNER', () => {
        const ownerUser: User = { ...mockUser, roles: [UserRole.OWNER] };
        service['currentUser'].set(ownerUser);
        
        expect(service.canManageTasks()).toBe(true);
      });

      it('canManageTasks() should return true for ADMIN', () => {
        service['currentUser'].set(mockUser); // mockUser has ADMIN role
        
        expect(service.canManageTasks()).toBe(true);
      });

      it('canManageTasks() should return false for VIEWER', () => {
        const viewerUser: User = { ...mockUser, roles: [UserRole.VIEWER] };
        service['currentUser'].set(viewerUser);
        
        expect(service.canManageTasks()).toBe(false);
      });

      it('isViewOnly() should return true for VIEWER without other roles', () => {
        const viewerUser: User = { ...mockUser, roles: [UserRole.VIEWER] };
        service['currentUser'].set(viewerUser);
        
        expect(service.isViewOnly()).toBe(true);
      });

      it('isViewOnly() should return false for users with management roles', () => {
        const adminViewerUser: User = { ...mockUser, roles: [UserRole.ADMIN, UserRole.VIEWER] };
        service['currentUser'].set(adminViewerUser);
        
        expect(service.isViewOnly()).toBe(false);
      });
    });
  });

  describe('Edge Cases', () => {
    it('should handle malformed user data in localStorage', () => {
      localStorage.setItem(USER_KEY, 'invalid-json');
      localStorage.setItem(TOKEN_KEY, 'test-token');
      
      // Create new service to trigger initialization
      const newService = TestBed.inject(AuthService);
      
      // Should handle gracefully and not crash
      expect(newService.getCurrentUser()).toBeNull();
    });

    it('should handle multiple roles correctly', () => {
      const multiRoleUser: User = {
        ...mockUser,
        roles: [UserRole.OWNER, UserRole.ADMIN, UserRole.VIEWER]
      };
      service['currentUser'].set(multiRoleUser);
      
      expect(service.isOwner()).toBe(true);
      expect(service.isAdmin()).toBe(true);
      expect(service.isViewer()).toBe(true);
      expect(service.canManageTasks()).toBe(true);
    });

    it('should handle empty roles array', () => {
      const noRolesUser: User = { ...mockUser, roles: [] };
      service['currentUser'].set(noRolesUser);
      
      expect(service.hasRole(UserRole.ADMIN)).toBe(false);
      expect(service.canManageTasks()).toBe(false);
    });
  });

  describe('refreshUser()', () => {
    it('should return current user when logged in', (done) => {
      service['currentUser'].set(mockUser);
      
      service.refreshUser().subscribe({
        next: (user) => {
          expect(user).toEqual(mockUser);
          done();
        },
        error: done.fail
      });
    });

    it('should throw error when no user is logged in', (done) => {
      service['currentUser'].set(null);
      
      service.refreshUser().subscribe({
        next: () => done.fail('should have failed'),
        error: (error) => {
          expect(error).toBe('No user found');
          done();
        }
      });
    });
  });
});
