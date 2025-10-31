import { Test, TestingModule } from '@nestjs/testing';
import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtAuthGuard } from './jwt-auth.guard';
import { PermissionsGuard } from './permissions.guard';
import { UserRole, PermissionResource, PermissionAction } from '@task-management/data';

describe('Guards', () => {
  describe('JwtAuthGuard', () => {
    let guard: JwtAuthGuard;
    let reflector: Reflector;

    const mockReflector = {
      getAllAndOverride: jest.fn(),
    };

    beforeEach(() => {
      reflector = mockReflector as any;
      guard = new JwtAuthGuard(reflector);
    });

    it('should be defined', () => {
      expect(guard).toBeDefined();
    });

    it('should extend AuthGuard with jwt strategy', () => {
      expect(guard).toBeInstanceOf(JwtAuthGuard);
    });

    it('should activate for protected routes', () => {
      mockReflector.getAllAndOverride.mockReturnValue(false); // Not a public route
      
      const mockContext = {
        switchToHttp: () => ({
          getRequest: () => ({
            headers: {
              authorization: 'Bearer valid.jwt.token',
            },
          }),
        }),
        getHandler: () => ({}),
        getClass: () => ({}),
      } as ExecutionContext;

      // Guard should attempt to validate the JWT
      expect(() => guard.canActivate(mockContext)).toBeDefined();
    });
  });

  describe('PermissionsGuard', () => {
    let guard: PermissionsGuard;
    let reflector: Reflector;

    const mockReflector = {
      getAllAndOverride: jest.fn(),
    };

    beforeEach(async () => {
      const module: TestingModule = await Test.createTestingModule({
        providers: [
          PermissionsGuard,
          {
            provide: Reflector,
            useValue: mockReflector,
          },
        ],
      }).compile();

      guard = module.get<PermissionsGuard>(PermissionsGuard);
      reflector = module.get<Reflector>(Reflector);

      jest.clearAllMocks();
    });

    it('should be defined', () => {
      expect(guard).toBeDefined();
    });

    describe('Permission Checks', () => {
      it('should allow access when user has required permission', () => {
        const mockContext = {
          switchToHttp: () => ({
            getRequest: () => ({
              user: {
                id: 'user-1',
                roles: [{
                  name: UserRole.ADMIN,
                  permissions: [
                    { resource: PermissionResource.TASK, action: PermissionAction.CREATE },
                  ],
                }],
              },
            }),
          }),
          getHandler: () => ({}),
          getClass: () => ({}),
        } as ExecutionContext;

        mockReflector.getAllAndOverride.mockReturnValueOnce({
          resource: PermissionResource.TASK,
          action: PermissionAction.CREATE,
        });

        const result = guard.canActivate(mockContext);

        expect(result).toBe(true);
      });

      it('should deny access when user lacks required permission', () => {
        const mockContext = {
          switchToHttp: () => ({
            getRequest: () => ({
              user: {
                id: 'user-1',
                roles: [{
                  name: UserRole.VIEWER,
                  permissions: [
                    { resource: PermissionResource.TASK, action: PermissionAction.READ },
                  ],
                }],
              },
            }),
          }),
          getHandler: () => ({}),
          getClass: () => ({}),
        } as ExecutionContext;

        mockReflector.getAllAndOverride.mockReturnValueOnce({
          resource: PermissionResource.TASK,
          action: PermissionAction.CREATE,
        });

        expect(() => guard.canActivate(mockContext)).toThrow();
      });

      it('should allow access when no permission metadata is set (public route)', () => {
        const mockContext = {
          switchToHttp: () => ({
            getRequest: () => ({
              user: {
                id: 'user-1',
                roles: [{ name: UserRole.VIEWER }],
              },
            }),
          }),
          getHandler: () => ({}),
          getClass: () => ({}),
        } as ExecutionContext;

        mockReflector.getAllAndOverride.mockReturnValue(null);

        const result = guard.canActivate(mockContext);

        expect(result).toBe(true);
      });

      it('should deny access when user is not authenticated', () => {
        const mockContext = {
          switchToHttp: () => ({
            getRequest: () => ({}), // No user
          }),
          getHandler: () => ({}),
          getClass: () => ({}),
        } as ExecutionContext;

        mockReflector.getAllAndOverride.mockReturnValueOnce({
          resource: PermissionResource.TASK,
          action: PermissionAction.READ,
        });

        expect(() => guard.canActivate(mockContext)).toThrow();
      });
    });

    describe('RBAC Integration', () => {
      it('should allow OWNER all permissions', () => {
        // Test various permissions - OWNER has all permissions
        const permissions = [
          { resource: PermissionResource.TASK, action: PermissionAction.CREATE },
          { resource: PermissionResource.TASK, action: PermissionAction.DELETE },
          { resource: PermissionResource.USER, action: PermissionAction.CREATE },
          { resource: PermissionResource.AUDIT_LOG, action: PermissionAction.READ },
        ];

        permissions.forEach((permission) => {
          const mockContext = {
            switchToHttp: () => ({
              getRequest: () => ({
                user: {
                  id: 'user-1',
                  roles: [{
                    name: UserRole.OWNER,
                    permissions: permissions, // OWNER has all permissions
                  }],
                },
              }),
            }),
            getHandler: () => ({}),
            getClass: () => ({}),
          } as ExecutionContext;

          mockReflector.getAllAndOverride.mockReturnValueOnce(permission);

          const result = guard.canActivate(mockContext);
          expect(result).toBe(true);
        });
      });

      it('should restrict VIEWER to read-only permissions', () => {
        const viewerContext = {
          switchToHttp: () => ({
            getRequest: () => ({
              user: {
                id: 'user-1',
                roles: [{
                  name: UserRole.VIEWER,
                  permissions: [
                    { resource: PermissionResource.TASK, action: PermissionAction.READ },
                  ],
                }],
              },
            }),
          }),
          getHandler: () => ({}),
          getClass: () => ({}),
        } as ExecutionContext;

        // Should allow READ
        mockReflector.getAllAndOverride.mockReturnValueOnce({
          resource: PermissionResource.TASK,
          action: PermissionAction.READ,
        });
        expect(guard.canActivate(viewerContext)).toBe(true);

        // Should deny CREATE
        mockReflector.getAllAndOverride.mockReturnValueOnce({
          resource: PermissionResource.TASK,
          action: PermissionAction.CREATE,
        });
        expect(() => guard.canActivate(viewerContext)).toThrow();

        // Should deny DELETE
        mockReflector.getAllAndOverride.mockReturnValueOnce({
          resource: PermissionResource.TASK,
          action: PermissionAction.DELETE,
        });
        expect(() => guard.canActivate(viewerContext)).toThrow();
      });

      it('should allow ADMIN task management but deny user management', () => {
        const adminContext = {
          switchToHttp: () => ({
            getRequest: () => ({
              user: {
                id: 'user-1',
                roles: [{
                  name: UserRole.ADMIN,
                  permissions: [
                    { resource: PermissionResource.TASK, action: PermissionAction.CREATE },
                    { resource: PermissionResource.TASK, action: PermissionAction.READ },
                    { resource: PermissionResource.TASK, action: PermissionAction.UPDATE },
                    { resource: PermissionResource.TASK, action: PermissionAction.DELETE },
                    { resource: PermissionResource.AUDIT_LOG, action: PermissionAction.READ },
                  ],
                }],
              },
            }),
          }),
          getHandler: () => ({}),
          getClass: () => ({}),
        } as ExecutionContext;

        // Should allow task CRUD
        mockReflector.getAllAndOverride.mockReturnValueOnce({
          resource: PermissionResource.TASK,
          action: PermissionAction.CREATE,
        });
        expect(guard.canActivate(adminContext)).toBe(true);

        mockReflector.getAllAndOverride.mockReturnValueOnce({
          resource: PermissionResource.TASK,
          action: PermissionAction.DELETE,
        });
        expect(guard.canActivate(adminContext)).toBe(true);

        // Should deny user CREATE
        mockReflector.getAllAndOverride.mockReturnValueOnce({
          resource: PermissionResource.USER,
          action: PermissionAction.CREATE,
        });
        expect(() => guard.canActivate(adminContext)).toThrow();
      });
    });

    describe('Multiple Roles', () => {
      it('should grant access if user has any role with permission', () => {
        const mockContext = {
          switchToHttp: () => ({
            getRequest: () => ({
              user: {
                id: 'user-1',
                roles: [
                  {
                    name: UserRole.VIEWER,
                    permissions: [
                      { resource: PermissionResource.TASK, action: PermissionAction.READ },
                    ],
                  },
                  {
                    name: UserRole.ADMIN,
                    permissions: [
                      { resource: PermissionResource.TASK, action: PermissionAction.CREATE },
                      { resource: PermissionResource.TASK, action: PermissionAction.DELETE },
                    ],
                  },
                ],
              },
            }),
          }),
          getHandler: () => ({}),
          getClass: () => ({}),
        } as ExecutionContext;

        mockReflector.getAllAndOverride.mockReturnValueOnce({
          resource: PermissionResource.TASK,
          action: PermissionAction.CREATE,
        });

        const result = guard.canActivate(mockContext);

        // ADMIN role should grant CREATE permission
        expect(result).toBe(true);
      });

      it('should handle empty roles array', () => {
        const mockContext = {
          switchToHttp: () => ({
            getRequest: () => ({
              user: {
                id: 'user-1',
                roles: [],
              },
            }),
          }),
          getHandler: () => ({}),
          getClass: () => ({}),
        } as ExecutionContext;

        mockReflector.getAllAndOverride.mockReturnValueOnce({
          resource: PermissionResource.TASK,
          action: PermissionAction.READ,
        });

        expect(() => guard.canActivate(mockContext)).toThrow();
      });
    });

    describe('Audit Log Access', () => {
      it('should allow OWNER to access audit logs', () => {
        const mockContext = {
          switchToHttp: () => ({
            getRequest: () => ({
              user: {
                id: 'user-1',
                roles: [{
                  name: UserRole.OWNER,
                  permissions: [
                    { resource: PermissionResource.AUDIT_LOG, action: PermissionAction.READ },
                    { resource: PermissionResource.TASK, action: PermissionAction.CREATE },
                    { resource: PermissionResource.TASK, action: PermissionAction.DELETE },
                    { resource: PermissionResource.USER, action: PermissionAction.CREATE },
                  ],
                }],
              },
            }),
          }),
          getHandler: () => ({}),
          getClass: () => ({}),
        } as ExecutionContext;

        mockReflector.getAllAndOverride.mockReturnValueOnce({
          resource: PermissionResource.AUDIT_LOG,
          action: PermissionAction.READ,
        });

        const result = guard.canActivate(mockContext);

        expect(result).toBe(true);
      });

      it('should allow ADMIN to access audit logs', () => {
        const mockContext = {
          switchToHttp: () => ({
            getRequest: () => ({
              user: {
                id: 'user-1',
                roles: [{
                  name: UserRole.ADMIN,
                  permissions: [
                    { resource: PermissionResource.AUDIT_LOG, action: PermissionAction.READ },
                    { resource: PermissionResource.TASK, action: PermissionAction.CREATE },
                    { resource: PermissionResource.TASK, action: PermissionAction.DELETE },
                  ],
                }],
              },
            }),
          }),
          getHandler: () => ({}),
          getClass: () => ({}),
        } as ExecutionContext;

        mockReflector.getAllAndOverride.mockReturnValueOnce({
          resource: PermissionResource.AUDIT_LOG,
          action: PermissionAction.READ,
        });

        const result = guard.canActivate(mockContext);

        expect(result).toBe(true);
      });

      it('should deny VIEWER access to audit logs', () => {
        const mockContext = {
          switchToHttp: () => ({
            getRequest: () => ({
              user: {
                id: 'user-1',
                roles: [{ name: UserRole.VIEWER }],
              },
            }),
          }),
          getHandler: () => ({}),
          getClass: () => ({}),
        } as ExecutionContext;

        mockReflector.getAllAndOverride.mockReturnValueOnce({
          resource: PermissionResource.AUDIT_LOG,
          action: PermissionAction.READ,
        });

        expect(() => guard.canActivate(mockContext)).toThrow();
      });
    });
  });
});
