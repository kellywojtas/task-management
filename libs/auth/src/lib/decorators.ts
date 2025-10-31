import { SetMetadata } from '@nestjs/common';
import { PermissionAction, PermissionResource } from '@task-management/data';

export const PERMISSIONS_KEY = 'permissions';
export const RequirePermission = (resource: PermissionResource, action: PermissionAction) =>
  SetMetadata(PERMISSIONS_KEY, { resource, action });

export const ROLES_KEY = 'roles';
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);

export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
