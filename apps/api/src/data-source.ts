import { DataSource, DataSourceOptions } from 'typeorm';
import { join } from 'path';
import { User } from './entities/user.entity';
import { Role } from './entities/role.entity';
import { Permission } from './entities/permission.entity';
import { Organization } from './entities/organization.entity';
import { Task } from './entities/task.entity';
import { AuditLog } from './entities/audit-log.entity';

// Database path - use absolute path to work from any directory
const dbPath = join(process.cwd(), 'data', 'database.sqlite');

export const dataSourceOptions: DataSourceOptions = {
  type: 'sqlite',
  database: dbPath,
  entities: [User, Role, Permission, Organization, Task, AuditLog],
  migrations: [join(__dirname, 'migrations', '*.{ts,js}')],
  synchronize: true, // Auto-sync schema in development
  logging: true, // Enable SQL logging to debug query issues
};

const dataSource = new DataSource(dataSourceOptions);

export default dataSource;
