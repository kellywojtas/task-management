import { UserRole, TaskStatus, PermissionAction, PermissionResource } from './enums';

export interface IUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  password?: string;
  organizationId: string;
  organization?: IOrganization;
  roles: IRole[];
  createdAt: Date;
  updatedAt: Date;
}

export interface IOrganization {
  id: string;
  name: string;
  parentOrganizationId?: string;
  parentOrganization?: IOrganization;
  childOrganizations?: IOrganization[];
  users?: IUser[];
  tasks?: ITask[];
  createdAt: Date;
  updatedAt: Date;
}

export interface IRole {
  id: string;
  name: UserRole;
  permissions: IPermission[];
  users?: IUser[];
  createdAt: Date;
  updatedAt: Date;
}

export interface IPermission {
  id: string;
  resource: PermissionResource;
  action: PermissionAction;
  roles?: IRole[];
  createdAt: Date;
  updatedAt: Date;
}

export interface ITask {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  assigneeId?: string;
  assignee?: IUser;
  organizationId: string;
  organization?: IOrganization;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IAuditLog {
  id: string;
  userId: string;
  user?: IUser;
  action: string;
  resource: string;
  resourceId?: string;
  details?: string;
  success: boolean;
  timestamp: Date;
}
