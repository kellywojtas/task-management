import { UserRole, PermissionAction, PermissionResource } from '@task-management/data';

// Define role hierarchy: Owner > Admin > Viewer
const roleHierarchy: Record<UserRole, number> = {
  [UserRole.OWNER]: 3,
  [UserRole.ADMIN]: 2,
  [UserRole.VIEWER]: 1,
};

// Define permissions for each role
const rolePermissions: Record<UserRole, { resource: PermissionResource; action: PermissionAction }[]> = {
  [UserRole.OWNER]: [
    // Owners have all permissions
    { resource: PermissionResource.TASK, action: PermissionAction.CREATE },
    { resource: PermissionResource.TASK, action: PermissionAction.READ },
    { resource: PermissionResource.TASK, action: PermissionAction.UPDATE },
    { resource: PermissionResource.TASK, action: PermissionAction.DELETE },
    { resource: PermissionResource.TASK, action: PermissionAction.MANAGE },
    { resource: PermissionResource.USER, action: PermissionAction.CREATE },
    { resource: PermissionResource.USER, action: PermissionAction.READ },
    { resource: PermissionResource.USER, action: PermissionAction.UPDATE },
    { resource: PermissionResource.USER, action: PermissionAction.DELETE },
    { resource: PermissionResource.USER, action: PermissionAction.MANAGE },
    { resource: PermissionResource.ORGANIZATION, action: PermissionAction.CREATE },
    { resource: PermissionResource.ORGANIZATION, action: PermissionAction.READ },
    { resource: PermissionResource.ORGANIZATION, action: PermissionAction.UPDATE },
    { resource: PermissionResource.ORGANIZATION, action: PermissionAction.DELETE },
    { resource: PermissionResource.ORGANIZATION, action: PermissionAction.MANAGE },
    { resource: PermissionResource.AUDIT_LOG, action: PermissionAction.READ },
  ],
  [UserRole.ADMIN]: [
    // Admins can manage tasks and read users
    { resource: PermissionResource.TASK, action: PermissionAction.CREATE },
    { resource: PermissionResource.TASK, action: PermissionAction.READ },
    { resource: PermissionResource.TASK, action: PermissionAction.UPDATE },
    { resource: PermissionResource.TASK, action: PermissionAction.DELETE },
    { resource: PermissionResource.USER, action: PermissionAction.READ },
    { resource: PermissionResource.ORGANIZATION, action: PermissionAction.READ },
    { resource: PermissionResource.AUDIT_LOG, action: PermissionAction.READ },
  ],
  [UserRole.VIEWER]: [
    // Viewers can only read tasks
    { resource: PermissionResource.TASK, action: PermissionAction.READ },
    { resource: PermissionResource.USER, action: PermissionAction.READ },
    { resource: PermissionResource.ORGANIZATION, action: PermissionAction.READ },
  ],
};

export function hasPermission(
  userRoles: UserRole[],
  requiredResource: PermissionResource,
  requiredAction: PermissionAction
): boolean {
  // Check if user has any role with the required permission
  for (const role of userRoles) {
    const permissions = rolePermissions[role] || [];
    const hasPermission = permissions.some(
      (perm) => perm.resource === requiredResource && perm.action === requiredAction
    );
    if (hasPermission) {
      return true;
    }
  }
  return false;
}

export function hasRole(userRoles: UserRole[], requiredRoles: UserRole[]): boolean {
  return requiredRoles.some((role) => userRoles.includes(role));
}

export function getHighestRole(roles: UserRole[]): UserRole | null {
  if (!roles || roles.length === 0) return null;
  
  return roles.reduce((highest, current) => {
    return roleHierarchy[current] > roleHierarchy[highest] ? current : highest;
  });
}
