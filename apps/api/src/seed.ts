import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { dataSourceOptions } from './data-source';
import { User } from './entities/user.entity';
import { Organization } from './entities/organization.entity';
import { Role } from './entities/role.entity';
import { Permission } from './entities/permission.entity';
import { Task } from './entities/task.entity';
import { UserRole, TaskStatus, PermissionAction, PermissionResource } from '@task-management/data';

async function seed() {
  const dataSource = new DataSource(dataSourceOptions);
  await dataSource.initialize();

  console.log('🌱 Starting database seed...');

  try {
    // Create Permissions
    console.log('Creating permissions...');
    const permissions: Permission[] = [];

    // Task permissions
    for (const action of Object.values(PermissionAction)) {
      for (const resource of Object.values(PermissionResource)) {
        const permission = dataSource.getRepository(Permission).create({
          resource,
          action,
        });
        permissions.push(permission);
      }
    }

    await dataSource.getRepository(Permission).save(permissions);
    console.log(`✅ Created ${permissions.length} permissions`);

    // Create Roles with Permissions
    console.log('Creating roles...');
    
    // Owner role - has all permissions
    const ownerRole = dataSource.getRepository(Role).create({
      name: UserRole.OWNER,
      permissions: permissions,
    });

    // Admin role - can manage tasks and users, but not audit logs
    const adminPermissions = permissions.filter(
      (p) =>
        p.resource !== PermissionResource.AUDIT_LOG &&
        (p.action !== PermissionAction.DELETE || p.resource === PermissionResource.TASK)
    );
    const adminRole = dataSource.getRepository(Role).create({
      name: UserRole.ADMIN,
      permissions: adminPermissions,
    });

    // Viewer role - can only read tasks
    const viewerPermissions = permissions.filter(
      (p) =>
        p.resource === PermissionResource.TASK && p.action === PermissionAction.READ
    );
    const viewerRole = dataSource.getRepository(Role).create({
      name: UserRole.VIEWER,
      permissions: viewerPermissions,
    });

    await dataSource.getRepository(Role).save([ownerRole, adminRole, viewerRole]);
    console.log('✅ Created 3 roles (Owner, Admin, Viewer)');

    // Create Organizations
    console.log('Creating organizations...');
    
    const parentOrg = dataSource.getRepository(Organization).create({
      name: 'Acme Corporation',
    });
    await dataSource.getRepository(Organization).save(parentOrg);

    const childOrg1 = dataSource.getRepository(Organization).create({
      name: 'Engineering Department',
      parentOrganizationId: parentOrg.id,
    });

    const childOrg2 = dataSource.getRepository(Organization).create({
      name: 'Sales Department',
      parentOrganizationId: parentOrg.id,
    });

    await dataSource.getRepository(Organization).save([childOrg1, childOrg2]);
    console.log('✅ Created 3 organizations (1 parent, 2 children)');

    // Create Users
    console.log('Creating users...');
    const hashedPassword = await bcrypt.hash('password123', 10);

    const ownerUser = dataSource.getRepository(User).create({
      email: 'owner@acme.com',
      password: hashedPassword,
      firstName: 'John',
      lastName: 'Owner',
      organizationId: parentOrg.id,
      roles: [ownerRole],
    });

    const adminUser = dataSource.getRepository(User).create({
      email: 'admin@acme.com',
      password: hashedPassword,
      firstName: 'Jane',
      lastName: 'Admin',
      organizationId: childOrg1.id,
      roles: [adminRole],
    });

    const viewerUser = dataSource.getRepository(User).create({
      email: 'viewer@acme.com',
      password: hashedPassword,
      firstName: 'Bob',
      lastName: 'Viewer',
      organizationId: childOrg2.id,
      roles: [viewerRole],
    });

    await dataSource.getRepository(User).save([ownerUser, adminUser, viewerUser]);
    console.log('✅ Created 3 users (Owner, Admin, Viewer)');

    // Create Sample Tasks
    console.log('Creating tasks...');
    
    const task1 = dataSource.getRepository(Task).create({
      title: 'Setup development environment',
      description: 'Install all necessary tools and dependencies',
      status: TaskStatus.DONE,
      organizationId: childOrg1.id,
      assigneeId: adminUser.id,
      createdBy: ownerUser.id,
    });

    const task2 = dataSource.getRepository(Task).create({
      title: 'Implement authentication module',
      description: 'Build JWT-based authentication with RBAC',
      status: TaskStatus.IN_PROGRESS,
      organizationId: childOrg1.id,
      assigneeId: adminUser.id,
      createdBy: ownerUser.id,
    });

    const task3 = dataSource.getRepository(Task).create({
      title: 'Prepare sales presentation',
      description: 'Create slides for Q4 product launch',
      status: TaskStatus.TODO,
      organizationId: childOrg2.id,
      assigneeId: viewerUser.id,
      createdBy: adminUser.id,
    });

    const task4 = dataSource.getRepository(Task).create({
      title: 'Review quarterly results',
      description: 'Analyze company performance and prepare report',
      status: TaskStatus.TODO,
      organizationId: parentOrg.id,
      assigneeId: ownerUser.id,
      createdBy: ownerUser.id,
    });

    await dataSource.getRepository(Task).save([task1, task2, task3, task4]);
    console.log('✅ Created 4 sample tasks');

    console.log('\n🎉 Database seed completed successfully!\n');
    console.log('📝 Sample Credentials:');
    console.log('   Owner:  owner@acme.com / password123');
    console.log('   Admin:  admin@acme.com / password123');
    console.log('   Viewer: viewer@acme.com / password123\n');
  } catch (error) {
    console.error('❌ Seed failed:', error);
    throw error;
  } finally {
    await dataSource.destroy();
  }
}

seed()
  .then(() => {
    console.log('Seed completed, exiting...');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  });
