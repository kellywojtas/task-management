import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from '@task-management/auth';
import { PermissionAction, PermissionResource } from '@task-management/data';
import { User } from '../entities/user.entity';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredPermission = this.reflector.getAllAndOverride<{
      resource: PermissionResource;
      action: PermissionAction;
    }>(PERMISSIONS_KEY, [context.getHandler(), context.getClass()]);

    if (!requiredPermission) {
      // No permission requirement specified, allow access
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user: User = request.user;

    if (!user) {
      throw new ForbiddenException('User not authenticated');
    }

    // Check if user has the required permission
    const hasPermission = this.checkUserPermission(
      user,
      requiredPermission.resource,
      requiredPermission.action,
    );

    if (!hasPermission) {
      throw new ForbiddenException(
        `Insufficient permissions to ${requiredPermission.action} ${requiredPermission.resource}`,
      );
    }

    return true;
  }

  private checkUserPermission(
    user: User,
    resource: PermissionResource,
    action: PermissionAction,
  ): boolean {
    if (!user.roles || user.roles.length === 0) {
      return false;
    }

    // Check if any of the user's roles have the required permission
    for (const role of user.roles) {
      if (role.permissions && role.permissions.length > 0) {
        const hasPermission = role.permissions.some(
          (permission) =>
            permission.resource === resource && permission.action === action,
        );

        if (hasPermission) {
          return true;
        }
      }
    }

    return false;
  }
}
