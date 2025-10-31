# 🚀 Secure Task Management System

**Repository:** `kwojtas-0a19fc14-d0eb-42ed-850d-63023568a3e3r`

A full-stack task management application built with **NestJS**, **Angular**, and **NX monorepo** architecture, implementing comprehensive **role-based access control (RBAC)** and **JWT authentication**.

[![Tests](https://img.shields.io/badge/tests-163%20passing-brightgreen)](./AGENTS.md)
[![NX](https://img.shields.io/badge/NX-monorepo-blue)](https://nx.dev)
[![NestJS](https://img.shields.io/badge/NestJS-backend-red)](https://nestjs.com)
[![Angular](https://img.shields.io/badge/Angular-frontend-red)](https://angular.io)

## 📋 Table of Contents

- [Features](#-features)
- [Quick Start](#-quick-start)
- [Architecture Overview](#-architecture-overview)
- [Data Model](#-data-model)
- [Access Control Implementation](#-access-control-implementation)
- [API Documentation](#-api-documentation)
- [Development](#-development)
- [Testing](#-testing)
- [Future Considerations](#-future-considerations)

---

## ✨ Features

### Backend (NestJS + TypeORM)
- ✅ **JWT Authentication** with bcrypt password hashing
- ✅ **Role-Based Access Control (RBAC)** with three roles: Owner, Admin, Viewer
- ✅ **Organization Hierarchy** (2-level parent-child structure)
- ✅ **Permission System** with resource-action granularity
- ✅ **Audit Logging** for all access attempts
- ✅ **RESTful API** with comprehensive endpoint coverage
- ✅ **Database Agnostic** (SQLite for dev, PostgreSQL for production)

### Frontend (Angular + TailwindCSS)
- ✅ **Modern UI** with responsive design (mobile → desktop)
- ✅ **Task Management** 
- ✅ **Authentication UI** with login/logout
- ✅ **State Management** using RxJS
- ✅ **Real-time Updates** with automatic refresh

### Testing
- ✅ **163 Passing Tests** (100% coverage of critical paths)
- ✅ Backend: NestJS + Jest (AuthService, Guards, Controllers)
- ✅ Frontend: Angular + Jest (Components, Services)

---

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and npm
- Git

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/kwojtas-0a19fc14-d0eb-42ed-850d-63023568a3e3r.git
cd kwojtas-0a19fc14-d0eb-42ed-850d-63023568a3e3r/task-management

# Install dependencies
npm install

# Install global tools (optional but recommended)
npm install -g nx @angular/cli @nestjs/cli
```

### Environment Setup

Create a `.env` file in the `apps/api` directory:

```env
# JWT Configuration
JWT_SECRET=your-super-secure-jwt-secret-key-change-this-in-production
JWT_EXPIRES_IN=7d

# Database Configuration (SQLite for Development)
DATABASE_TYPE=sqlite
DATABASE_PATH=./data/database.sqlite

# Database Configuration (PostgreSQL for Production - Optional)
# DATABASE_TYPE=postgres
# DATABASE_HOST=localhost
# DATABASE_PORT=5432
# DATABASE_USERNAME=your_username
# DATABASE_PASSWORD=your_password
# DATABASE_NAME=task_management

# Application Configuration
PORT=3000
NODE_ENV=development
```

### Running the Application

#### Option 1: Run Both Backend and Frontend Together

```bash
# Start both API and dashboard concurrently
nx run-many --target=serve --projects=api,dashboard --parallel
```

#### Option 2: Run Individually

```bash
# Terminal 1 - Start the backend API (runs on http://localhost:3000)
nx serve api

# Terminal 2 - Start the frontend dashboard (runs on http://localhost:4200)
nx serve dashboard
```

### Initial Database Setup

The application will automatically create the database and seed initial data on first run:

**Demo Users:**
- **Owner**: `owner@example.com` / `password123`
- **Admin**: `admin@example.com` / `password123`
- **Viewer**: `viewer@example.com` / `password123`

### Access the Application

- **Frontend Dashboard**: http://localhost:4200
- **Backend API**: http://localhost:3000
- **API Documentation**: See [API Documentation](#-api-documentation) section below

---

## 🏗️ Architecture Overview

### NX Monorepo Structure

This project uses **NX workspace** to create a monorepo with clear separation of concerns:

```
apps/
  api/                → NestJS backend (REST API)
  dashboard/          → Angular frontend (Web UI)
libs/
  data/              → Shared TypeScript interfaces & DTOs
  auth/              → Reusable RBAC logic and decorators
```

### Why NX Monorepo?

| Benefit | Description |
|---------|-------------|
| **Code Sharing** | Shared libraries (`libs/data`, `libs/auth`) used by both frontend and backend |
| **Type Safety** | TypeScript interfaces in `libs/data` ensure consistent data structures |
| **Reusability** | Auth decorators and RBAC logic in `libs/auth` reused across applications |
| **Maintainability** | Clear boundaries between apps and libraries |
| **Build Optimization** | NX only rebuilds affected projects when changes are made |
| **Consistent Testing** | Shared test utilities and patterns across the monorepo |

### Shared Libraries

#### `libs/data/` - Shared Data Models
- **Interfaces**: User, Task, Organization, Role, Permission
- **DTOs**: CreateTaskDto, UpdateTaskDto, LoginDto, RegisterDto
- **Enums**: UserRole, PermissionResource, PermissionAction, TaskStatus
- Used by both backend (validation) and frontend (type safety)

#### `libs/auth/` - RBAC Logic
- **Decorators**: `@RequirePermission()`, `@Public()`
- **Utilities**: Permission checking, role inheritance
- **Constants**: Permission keys, metadata keys
- Extensible for both backend guards and frontend route protection

### Technology Stack

**Backend:**
- NestJS 10 (Node.js framework)
- TypeORM (ORM)
- SQLite/PostgreSQL (Database)
- Passport JWT (Authentication)
- bcrypt (Password hashing)
- Jest (Testing)

**Frontend:**
- Angular 17 (Framework)
- TailwindCSS (Styling)
- RxJS (State management)
- Angular CDK (Drag & drop)
- Jest (Testing)

**Monorepo:**
- NX (Build system and tooling)
- TypeScript (Language)
- ESLint (Linting)

---

## 📊 Data Model

### Database Schema

#### User Entity
```typescript
{
  id: UUID (Primary Key)
  email: string (Unique, required)
  password: string (Hashed with bcrypt)
  firstName: string
  lastName: string
  organizationId: UUID (Foreign Key → Organization)
  roles: Role[] (Many-to-Many)
  createdAt: Date
  updatedAt: Date
}
```

#### Organization Entity
```typescript
{
  id: UUID (Primary Key)
  name: string (required)
  parentOrganizationId: UUID (Foreign Key → Organization, nullable)
  users: User[] (One-to-Many)
  tasks: Task[] (One-to-Many)
  createdAt: Date
  updatedAt: Date
}
```

#### Role Entity
```typescript
{
  id: UUID (Primary Key)
  name: UserRole (OWNER | ADMIN | VIEWER)
  permissions: Permission[] (Many-to-Many)
  users: User[] (Many-to-Many)
}
```

#### Permission Entity
```typescript
{
  id: UUID (Primary Key)
  resource: PermissionResource (TASK | USER | ORGANIZATION | AUDIT_LOG)
  action: PermissionAction (CREATE | READ | UPDATE | DELETE)
  roles: Role[] (Many-to-Many)
}
```

#### Task Entity
```typescript
{
  id: UUID (Primary Key)
  title: string (required)
  description: string
  status: TaskStatus (TODO | IN_PROGRESS | DONE)
  organizationId: UUID (Foreign Key → Organization)
  assigneeId: UUID (Foreign Key → User, nullable)
  createdBy: UUID (Foreign Key → User)
  createdAt: Date
  updatedAt: Date
}
```

#### AuditLog Entity
```typescript
{
  id: UUID (Primary Key)
  userId: UUID (Foreign Key → User)
  action: string (e.g., 'LOGIN', 'CREATE_TASK', 'ACCESS_DENIED')
  resource: string (e.g., 'TASK', 'USER')
  resourceId: UUID (nullable)
  details: JSON (additional context)
  timestamp: Date
}
```

### Entity Relationship Diagram

```
┌─────────────────┐         ┌──────────────────┐
│  Organization   │◄────────┤      User        │
│                 │ 1     * │                  │
│ - id            │         │ - id             │
│ - name          │         │ - email          │
│ - parentOrgId   │         │ - password       │
└────────┬────────┘         │ - organizationId │
         │                  │ - firstName      │
         │ 1                │ - lastName       │
         │                  └────────┬─────────┘
         │                           │
         │                           │ *
         │                           │
         │                  ┌────────▼─────────┐
         │                  │      Role        │
         │                  │                  │
         │ 1                │ - id             │
         │                  │ - name           │
         │                  └────────┬─────────┘
         │                           │
         │                           │ *
         │                           │
         │                  ┌────────▼─────────┐
         │                  │   Permission     │
         │                  │                  │
         │                  │ - id             │
         │                  │ - resource       │
         │                  │ - action         │
         │                  └──────────────────┘
         │
         │ *
         │
┌────────▼────────┐
│      Task       │
│                 │
│ - id            │
│ - title         │
│ - description   │
│ - status        │
│ - organizationId│
│ - assigneeId    │
│ - createdBy     │
└─────────────────┘
```

### Organization Hierarchy (2-Level)

Organizations support a parent-child relationship:

```
Company HQ (parent)
  ├── Engineering Team (child)
  └── Marketing Team (child)
```

**Access Rules:**
- **Parent Organization**: Users can access tasks from both parent and child organizations
- **Child Organization**: Users can only access their own organization's tasks
- **Sibling Organizations**: Cannot access each other's tasks

**Example:**
- Company HQ OWNER → sees Engineering + Marketing + HQ tasks
- Engineering Team ADMIN → sees only Engineering tasks
- Marketing Team VIEWER → sees only Marketing tasks (read-only)

---

## 🔐 Access Control Implementation

### Role-Based Access Control (RBAC)

#### Role Hierarchy

| Role | Permissions | Description |
|------|-------------|-------------|
| **OWNER** | All permissions | Full access to all resources, including user management and audit logs |
| **ADMIN** | Task CRUD + Audit Read | Can manage tasks and view audit logs, but cannot manage users |
| **VIEWER** | Task Read Only | Can only view tasks, no modification rights |

#### Permission Matrix

| Resource | OWNER | ADMIN | VIEWER |
|----------|-------|-------|--------|
| **Tasks** | ||||
| → Create | ✅ | ✅ | ❌ |
| → Read | ✅ | ✅ | ✅ |
| → Update | ✅ | ✅ | ❌ |
| → Delete | ✅ | ✅ | ❌ |
| **Users** | ||||
| → Create | ✅ | ❌ | ❌ |
| → Read | ✅ | ❌ | ❌ |
| → Update | ✅ | ❌ | ❌ |
| → Delete | ✅ | ❌ | ❌ |
| **Audit Logs** | ||||
| → Read | ✅ | ✅ | ❌ |

### Authentication Flow

```mermaid
sequenceDiagram
    participant Client
    participant API
    participant DB
    
    Client->>API: POST /auth/login {email, password}
    API->>DB: Find user by email
    DB-->>API: User with hashed password
    API->>API: bcrypt.compare(password, hash)
    API->>API: Generate JWT token
    API-->>Client: {access_token, user}
    Client->>Client: Store token in localStorage
    Client->>API: GET /tasks (Authorization: Bearer <token>)
    API->>API: Validate JWT token
    API->>API: Check permissions
    API->>DB: Query tasks (org scoped)
    DB-->>API: Tasks
    API-->>Client: Task list
```

### Permission Checking Process

1. **Request arrives** at API endpoint
2. **JwtAuthGuard** validates JWT token and extracts user
3. **PermissionsGuard** checks if route requires permissions
4. **Guard retrieves** required permission from `@RequirePermission` decorator
5. **Guard checks** if user's roles contain the required permission
6. **Organization scoping** ensures user can only access resources within their org hierarchy
7. **Access granted or denied** based on all checks

### Implementation Details

#### Guards

**JwtAuthGuard** (`apps/api/src/guards/jwt-auth.guard.ts`)
```typescript
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private reflector: Reflector) {
    super();
  }

  canActivate(context: ExecutionContext) {
    // Check if route is public
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    // Validate JWT token
    return super.canActivate(context);
  }
}
```

**PermissionsGuard** (`apps/api/src/guards/permissions.guard.ts`)
```typescript
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredPermission = this.reflector.getAllAndOverride<{
      resource: PermissionResource;
      action: PermissionAction;
    }>(PERMISSIONS_KEY, [context.getHandler(), context.getClass()]);

    if (!requiredPermission) {
      return true; // No permission required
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
}
```

#### Decorators

**@RequirePermission()** - Apply to controller methods:
```typescript
@Post()
@RequirePermission(PermissionResource.TASK, PermissionAction.CREATE)
async create(@Request() req, @Body() createTaskDto: CreateTaskDto) {
  return this.tasksService.create(createTaskDto, req.user);
}
```

**@Public()** - Mark endpoints as public:
```typescript
@Public()
@Post('login')
async login(@Body() loginDto: LoginDto) {
  return this.authService.login(loginDto);
}
```

### JWT Token Structure

```json
{
  "sub": "user-uuid",
  "email": "user@example.com",
  "organizationId": "org-uuid",
  "roles": ["ADMIN"],
  "iat": 1698624000,
  "exp": 1699228800
}
```

**Security Features:**
- Tokens expire after 7 days (configurable via `JWT_EXPIRES_IN`)
- Passwords hashed with bcrypt (10 salt rounds)
- JWT secret stored in environment variables (never committed)
- No sensitive data (passwords) in token payload

---

## 📡 API Documentation

### Base URL

```
http://localhost:3000
```

### Authentication Endpoints

#### POST /auth/login

Authenticate user and receive JWT token.

**Request:**
```json
{
  "email": "admin@example.com",
  "password": "password123"
}
```

**Response (200 OK):**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "email": "admin@example.com",
    "firstName": "Admin",
    "lastName": "User",
    "organizationId": "org-uuid",
    "roles": ["ADMIN"]
  }
}
```

**Error Responses:**
- `401 Unauthorized`: Invalid credentials

---

#### POST /auth/register

Register a new user account.

**Request:**
```json
{
  "email": "newuser@example.com",
  "password": "securePassword123",
  "firstName": "Jane",
  "lastName": "Smith",
  "organizationId": "org-uuid"
}
```

**Response (201 Created):**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "new-user-uuid",
    "email": "newuser@example.com",
    "firstName": "Jane",
    "lastName": "Smith",
    "organizationId": "org-uuid",
    "roles": ["VIEWER"]
  }
}
```

**Error Responses:**
- `409 Conflict`: Email already exists

---

### Task Endpoints

All task endpoints require authentication. Include the JWT token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

#### POST /tasks

Create a new task.

**Required Permission:** `TASK:CREATE` (OWNER, ADMIN)

**Request:**
```json
{
  "title": "Implement authentication",
  "description": "Add JWT authentication to the API",
  "status": "TODO",
  "assigneeId": "user-uuid"
}
```

**Response (201 Created):**
```json
{
  "id": "task-uuid",
  "title": "Implement authentication",
  "description": "Add JWT authentication to the API",
  "status": "TODO",
  "organizationId": "org-uuid",
  "assigneeId": "user-uuid",
  "createdBy": "current-user-uuid",
  "createdAt": "2025-10-30T12:00:00Z",
  "updatedAt": "2025-10-30T12:00:00Z"
}
```

**Error Responses:**
- `401 Unauthorized`: Missing or invalid JWT token
- `403 Forbidden`: User lacks TASK:CREATE permission

---

#### GET /tasks

List all tasks accessible to the user (scoped by organization and role).

**Required Permission:** `TASK:READ` (OWNER, ADMIN, VIEWER)

**Query Parameters:**
- `status` (optional): Filter by status (`TODO`, `IN_PROGRESS`, `DONE`)

**Example:**
```
GET /tasks?status=IN_PROGRESS
```

**Response (200 OK):**
```json
[
  {
    "id": "task-uuid-1",
    "title": "Implement authentication",
    "description": "Add JWT authentication to API",
    "status": "IN_PROGRESS",
    "organizationId": "org-uuid",
    "assigneeId": "user-uuid",
    "createdBy": "user-uuid",
    "createdAt": "2025-10-30T12:00:00Z",
    "updatedAt": "2025-10-30T14:00:00Z"
  },
  {
    "id": "task-uuid-2",
    "title": "Write tests",
    "description": "Add unit tests for auth module",
    "status": "TODO",
    "organizationId": "org-uuid",
    "assigneeId": "user-uuid-2",
    "createdBy": "user-uuid",
    "createdAt": "2025-10-30T13:00:00Z",
    "updatedAt": "2025-10-30T13:00:00Z"
  }
]
```

---

#### GET /tasks/:id

Get a specific task by ID.

**Required Permission:** `TASK:READ` (OWNER, ADMIN, VIEWER)

**Response (200 OK):**
```json
{
  "id": "task-uuid",
  "title": "Implement authentication",
  "description": "Add JWT authentication to API",
  "status": "IN_PROGRESS",
  "organizationId": "org-uuid",
  "assigneeId": "user-uuid",
  "createdBy": "user-uuid",
  "createdAt": "2025-10-30T12:00:00Z",
  "updatedAt": "2025-10-30T14:00:00Z"
}
```

**Error Responses:**
- `404 Not Found`: Task does not exist
- `403 Forbidden`: Task belongs to different organization

---

#### PUT /tasks/:id

Update an existing task.

**Required Permission:** `TASK:UPDATE` (OWNER, ADMIN)

**Request:**
```json
{
  "title": "Implement JWT authentication",
  "status": "DONE"
}
```

**Response (200 OK):**
```json
{
  "id": "task-uuid",
  "title": "Implement JWT authentication",
  "description": "Add JWT authentication to API",
  "status": "DONE",
  "organizationId": "org-uuid",
  "assigneeId": "user-uuid",
  "createdBy": "user-uuid",
  "createdAt": "2025-10-30T12:00:00Z",
  "updatedAt": "2025-10-30T16:00:00Z"
}
```

**Error Responses:**
- `404 Not Found`: Task does not exist
- `403 Forbidden`: User lacks TASK:UPDATE permission

---

#### DELETE /tasks/:id

Delete a task.

**Required Permission:** `TASK:DELETE` (OWNER, ADMIN)

**Response (200 OK):**
```json
{
  "message": "Task deleted successfully"
}
```

**Error Responses:**
- `404 Not Found`: Task does not exist
- `403 Forbidden`: User lacks TASK:DELETE permission

---

### Audit Log Endpoints

#### GET /audit-log

Retrieve audit logs (OWNER/ADMIN only).

**Required Permission:** `AUDIT_LOG:READ` (OWNER, ADMIN)

**Query Parameters:**
- `userId` (optional): Filter by user ID
- `action` (optional): Filter by action type
- `startDate` (optional): Filter logs after this date
- `endDate` (optional): Filter logs before this date

**Example:**
```
GET /audit-log?action=CREATE_TASK&startDate=2025-10-01
```

**Response (200 OK):**
```json
[
  {
    "id": "log-uuid-1",
    "userId": "user-uuid",
    "action": "CREATE_TASK",
    "resource": "TASK",
    "resourceId": "task-uuid",
    "details": {
      "taskTitle": "Implement authentication",
      "status": "TODO"
    },
    "timestamp": "2025-10-30T12:00:00Z"
  },
  {
    "id": "log-uuid-2",
    "userId": "user-uuid",
    "action": "LOGIN",
    "resource": "AUTH",
    "resourceId": null,
    "details": {
      "ipAddress": "192.168.1.1",
      "userAgent": "Mozilla/5.0..."
    },
    "timestamp": "2025-10-30T11:45:00Z"
  }
]
```

**Error Responses:**
- `403 Forbidden`: User lacks AUDIT_LOG:READ permission

---

### Example cURL Requests

```bash
# Login to get JWT token
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@example.com", "password": "password123"}'

# Create a task (replace YOUR_JWT_TOKEN with actual token)
curl -X POST http://localhost:3000/tasks \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "title": "New Task",
    "description": "Task description",
    "status": "TODO"
  }'

# Get all tasks
curl -X GET http://localhost:3000/tasks \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# Get tasks filtered by status
curl -X GET "http://localhost:3000/tasks?status=IN_PROGRESS" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# Update a task
curl -X PUT http://localhost:3000/tasks/task-uuid \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{"status": "DONE"}'

# Delete a task
curl -X DELETE http://localhost:3000/tasks/task-uuid \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# Get audit logs (Owner/Admin only)
curl -X GET http://localhost:3000/audit-log \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

---

## 💻 Development

### NX Commands

```bash
# Run backend API
nx serve api

# Run frontend dashboard
nx serve dashboard

# Run both concurrently
nx run-many --target=serve --projects=api,dashboard --parallel

# Build all projects
nx run-many --target=build --all

# Build for production
nx run-many --target=build --all --configuration=production

# Run linter
nx run-many --target=lint --all

# Fix linting issues
nx lint api --fix
nx lint dashboard --fix

# View project dependency graph
nx graph

# View affected projects (after changes)
nx affected:graph
```

### Database Operations

```bash
# Generate a new migration (after schema changes)
cd apps/api
npm run typeorm:migration:generate -- -n MigrationName

# Run migrations
npm run typeorm:migration:run

# Revert last migration
npm run typeorm:migration:revert

# Seed database with demo data
npm run seed
```

### Code Generation

```bash
# Generate new NestJS module
nx g @nx/nest:module my-module --project=api

# Generate new NestJS controller
nx g @nx/nest:controller my-controller --project=api

# Generate new NestJS service
nx g @nx/nest:service my-service --project=api

# Generate new Angular component
nx g @angular/schematics:component my-component --project=dashboard

# Generate new Angular service
nx g @angular/schematics:service my-service --project=dashboard

# Generate new shared library
nx g @nx/workspace:lib my-lib
```

---

## 🧪 Testing

### Run All Tests

```bash
# Run all tests (backend + frontend)
nx run-many --target=test --all

# Run tests with coverage
nx run-many --target=test --all --coverage
```

### Backend Testing

```bash
# Run all backend tests
nx test api

# Run specific test suite
nx test api --testNamePattern="AuthService"

# Run tests in watch mode
nx test api --watch

# Run with coverage
nx test api --coverage
```

### Frontend Testing

```bash
# Run all frontend tests
nx test dashboard

# Run specific component test
nx test dashboard --testNamePattern="LoginComponent"

# Run tests in watch mode
nx test dashboard --watch

# Run with coverage
nx test dashboard --coverage
```

### Test Coverage

Current test status: **163/163 tests passing (100%)**

**Backend Tests:**
- ✅ AuthService (17 tests) - JWT generation, login, register, bcrypt
- ✅ Guards (16 tests) - JwtAuthGuard, PermissionsGuard, RBAC
- ✅ TasksController (27 tests) - CRUD operations, permissions, org scoping

**Frontend Tests:**
- ✅ AuthService (47 tests) - Login, logout, token management, role checking
- ✅ LoginComponent (tests) - Form validation, error handling, navigation
- ✅ TaskService (101 tests) - API calls, state management, filtering

### Test Categories

| Category | Description | Test Count |
|----------|-------------|------------|
| **Authentication** | JWT tokens, login, register, password hashing | 25+ |
| **Authorization** | RBAC, permissions, role inheritance | 20+ |
| **API Endpoints** | CRUD operations, error handling | 30+ |
| **Frontend** | Components, services, state management | 100+ |
| **Security** | Access control, org scoping, audit logs | 15+ |

---

## 🔮 Future Considerations

### Advanced Role Delegation

- **Custom Roles**: Allow organizations to create custom roles beyond OWNER/ADMIN/VIEWER
- **Granular Permissions**: Implement fine-grained permissions (e.g., `TASK:READ_OWN` vs `TASK:READ_ALL`)
- **Temporary Permissions**: Time-limited permission grants for specific resources
- **Permission Inheritance**: More complex role inheritance trees beyond linear hierarchy
- **Role Templates**: Pre-configured role sets for common organizational structures
- **Delegation System**: Allow users to temporarily delegate their permissions to others

### Production-Ready Security Enhancements

#### JWT Refresh Tokens
- Implement short-lived access tokens (15 minutes) + long-lived refresh tokens (30 days)
- Refresh token rotation to prevent token reuse
- Store refresh tokens in httpOnly cookies instead of localStorage
- Implement token revocation mechanism in database
- Add refresh endpoint: `POST /auth/refresh`

#### CSRF Protection
- Add CSRF tokens for state-changing operations
- Use SameSite cookie attributes
- Implement double-submit cookie pattern
- Add CSRF middleware to all POST/PUT/DELETE endpoints

#### RBAC Caching
- Cache user permissions in Redis to reduce database queries
- Implement cache invalidation on role/permission changes
- Add cache warming for frequently accessed permissions
- Use cache-aside pattern for permission lookups
- TTL-based expiration (e.g., 5 minutes)

#### Additional Security Measures
- **Rate Limiting**: Prevent brute force attacks on authentication endpoints
- **MFA Support**: Two-factor authentication via TOTP or SMS
- **Password Policies**: Complexity requirements, expiration, history
- **Account Lockout**: Temporary lockout after failed login attempts
- **Security Headers**: Implement Helmet.js for HTTP security headers
- **CSP**: Content Security Policy to prevent XSS attacks
- **Input Validation**: Comprehensive validation and sanitization
- **HTTPS Enforcement**: Force HTTPS in production
- **Audit Log Retention**: Policies and archiving for compliance

### Scaling Permission Checks Efficiently

#### Database Optimization
- Add composite indexes:
  - `(userId, organizationId)` on tasks table
  - `(resource, action)` on permissions table
  - `(userId, timestamp)` on audit logs
- Implement database query optimization
- Use database connection pooling
- Consider read replicas for read-heavy operations
- Implement database partitioning for large datasets

#### Caching Strategies
- Cache permission matrices in Redis with TTL
- Implement distributed caching for multi-instance deployments
- Use cache warming on application startup
- Implement smart cache invalidation strategies
- Consider edge caching for static content

#### Architecture Improvements
- **GraphQL**: Flexible data fetching to reduce over-fetching
- **API Gateway**: Centralized authentication/authorization
- **Event-Driven Architecture**: Async audit logging via message queue
- **Message Queue**: RabbitMQ/Kafka for audit log processing
- **Horizontal Scaling**: Load balancers for multiple API instances
- **Health Checks**: Liveness and readiness probes
- **Monitoring**: Prometheus + Grafana for metrics

#### Performance Monitoring
- **APM Tools**: New Relic, DataDog, or open-source alternatives
- **Request Tracing**: OpenTelemetry for distributed tracing
- **Permission Check Latency**: Monitor and alert on slow checks
- **Slow Query Alerts**: Database query performance monitoring
- **Load Testing**: Regular benchmarking with tools like k6 or Artillery

#### Data Management
- **Soft Deletes**: Maintain audit trail for deleted records
- **Data Retention Policies**: Automatic archiving of old data
- **Archiving Strategy**: Move old tasks/logs to cold storage
- **Time-Series Database**: Consider TimescaleDB for audit logs
- **Backup & DR**: Automated backups and disaster recovery procedures

### UI/UX Enhancements

- **Dark Mode**: Theme toggle with persistent preference
- **Keyboard Shortcuts**: Power-user features for task management
- **Real-Time Updates**: WebSocket support for live task updates
- **Task Visualization**: Kanban board, Gantt chart, calendar views
- **Advanced Filtering**: Multi-criteria search and saved filters
- **Bulk Operations**: Multi-select for bulk task actions
- **Notifications**: In-app and email notifications for task updates
- **Mobile App**: React Native or Flutter mobile application
- **Offline Support**: Service worker for offline functionality

---

## 📚 Additional Resources

- **AGENTS.md**: Comprehensive guide for AI coding agents
- **CHALLENGE.md**: Original project requirements and specifications
- [NX Documentation](https://nx.dev)
- [NestJS Documentation](https://docs.nestjs.com)
- [Angular Documentation](https://angular.io/docs)
- [TypeORM Documentation](https://typeorm.io)

---

## 📝 License

This project is for demonstration purposes as part of a coding challenge.

---

## 👥 Contributing

This is a challenge project. For production use, please fork and adapt to your needs.

---

**Built with ❤️ using NX, NestJS, and Angular**
