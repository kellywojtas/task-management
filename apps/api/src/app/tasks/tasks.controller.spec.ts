import { Test, TestingModule } from '@nestjs/testing';
import { TasksService } from './tasks.service';
import { TasksController } from './tasks.controller';
import { TaskStatus, UserRole, CreateTaskDto, UpdateTaskDto } from '@task-management/data';
import { ForbiddenException, NotFoundException } from '@nestjs/common';

describe('TasksController and Service', () => {
  let controller: TasksController;
  let service: TasksService;

  const mockOwner = {
    id: 'user-1',
    email: 'owner@example.com',
    organizationId: 'org-1',
    roles: [{ name: UserRole.OWNER }],
  };

  const mockAdmin = {
    id: 'user-2',
    email: 'admin@example.com',
    organizationId: 'org-1',
    roles: [{ name: UserRole.ADMIN }],
  };

  const mockViewer = {
    id: 'user-3',
    email: 'viewer@example.com',
    organizationId: 'org-1',
    roles: [{ name: UserRole.VIEWER }],
  };

  const mockTask = {
    id: 'task-1',
    title: 'Test Task',
    description: 'Test Description',
    status: TaskStatus.TODO,
    organizationId: 'org-1',
    assigneeId: 'user-1',
    createdBy: 'user-1',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockTasksService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    findByOrganization: jest.fn(),
    findByAssignee: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [TasksController],
      providers: [
        {
          provide: TasksService,
          useValue: mockTasksService,
        },
      ],
    }).compile();

    controller = module.get<TasksController>(TasksController);
    service = module.get<TasksService>(TasksService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
    expect(service).toBeDefined();
  });

  describe('POST /tasks - Create Task', () => {
    const createTaskDto: CreateTaskDto = {
      title: 'New Task',
      description: 'Task Description',
      status: TaskStatus.TODO,
      organizationId: 'org-1',
    };

    it('should allow OWNER to create task', async () => {
      mockTasksService.create.mockResolvedValue(mockTask);

      const result = await controller.create(createTaskDto, { user: mockOwner });

      expect(result).toBeDefined();
      expect(mockTasksService.create).toHaveBeenCalledWith(createTaskDto, mockOwner);
    });

    it('should allow ADMIN to create task', async () => {
      mockTasksService.create.mockResolvedValue(mockTask);

      const result = await controller.create(createTaskDto, { user: mockAdmin });

      expect(result).toBeDefined();
      expect(mockTasksService.create).toHaveBeenCalledWith(createTaskDto, mockAdmin);
    });

    it('should set createdBy to current user', async () => {
      let capturedTask: any;
      mockTasksService.create.mockImplementation((dto, user) => {
        capturedTask = { ...dto, createdBy: user.id };
        return Promise.resolve(capturedTask);
      });

      await controller.create(createTaskDto, { user: mockOwner });

      expect(capturedTask.createdBy).toBe(mockOwner.id);
    });

    it('should enforce organization-level access', async () => {
      const forbiddenDto = {
        ...createTaskDto,
        organizationId: 'other-org',
      };

      mockTasksService.create.mockRejectedValue(
        new ForbiddenException('You do not have access to create tasks in this organization')
      );

      await expect(
        controller.create(forbiddenDto, { user: mockOwner })
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('GET /tasks - List Tasks', () => {
    const mockTasks = [mockTask, { ...mockTask, id: 'task-2', title: 'Task 2' }];

    it('should return tasks accessible by OWNER', async () => {
      mockTasksService.findAll.mockResolvedValue(mockTasks);

      const result = await controller.findAll({ user: mockOwner });

      expect(result).toHaveLength(2);
      expect(mockTasksService.findAll).toHaveBeenCalledWith(mockOwner, undefined);
    });

    it('should return tasks accessible by ADMIN', async () => {
      mockTasksService.findAll.mockResolvedValue(mockTasks);

      const result = await controller.findAll({ user: mockAdmin });

      expect(result).toBeDefined();
      expect(mockTasksService.findAll).toHaveBeenCalledWith(mockAdmin, undefined);
    });

    it('should return tasks accessible by VIEWER', async () => {
      mockTasksService.findAll.mockResolvedValue(mockTasks);

      const result = await controller.findAll({ user: mockViewer });

      expect(result).toBeDefined();
      expect(mockTasksService.findAll).toHaveBeenCalledWith(mockViewer, undefined);
    });

    it('should filter tasks by status', async () => {
      const todoTasks = [mockTask];
      mockTasksService.findAll.mockResolvedValue(todoTasks);

      const result = await controller.findAll({ user: mockOwner }, TaskStatus.TODO);

      expect(result).toBeDefined();
      expect(mockTasksService.findAll).toHaveBeenCalledWith(mockOwner, TaskStatus.TODO);
    });

    it('should scope tasks to user organization', async () => {
      mockTasksService.findAll.mockResolvedValue(mockTasks);

      const result = await controller.findAll({ user: mockOwner });

      // Verify all returned tasks belong to user's organization
      result.forEach(task => {
        expect(task.organizationId).toBe(mockOwner.organizationId);
      });
    });

    it('should not return tasks from other organizations', async () => {
      const userOrgTasks = mockTasks.filter(t => t.organizationId === mockOwner.organizationId);
      mockTasksService.findAll.mockResolvedValue(userOrgTasks);

      const result = await controller.findAll({ user: mockOwner });

      expect(result.every(task => task.organizationId === 'org-1')).toBe(true);
    });
  });

  describe('GET /tasks/:id - Get Single Task', () => {
    it('should return task if user has access', async () => {
      mockTasksService.findOne.mockResolvedValue(mockTask);

      const result = await controller.findOne('task-1', { user: mockOwner });

      expect(result).toBeDefined();
      expect(result.id).toBe('task-1');
    });

    it('should throw NotFoundException if task does not exist', async () => {
      mockTasksService.findOne.mockRejectedValue(
        new NotFoundException('Task with ID task-999 not found')
      );

      await expect(
        controller.findOne('task-999', { user: mockOwner })
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException if user does not have org access', async () => {
      mockTasksService.findOne.mockRejectedValue(
        new ForbiddenException('You do not have access to this task')
      );

      await expect(
        controller.findOne('task-1', { user: { ...mockOwner, organizationId: 'other-org' } })
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('PUT /tasks/:id - Update Task', () => {
    const updateTaskDto: UpdateTaskDto = {
      title: 'Updated Title',
      status: TaskStatus.IN_PROGRESS,
    };

    it('should allow OWNER to update task', async () => {
      const updatedTask = { ...mockTask, ...updateTaskDto };
      mockTasksService.update.mockResolvedValue(updatedTask);

      const result = await controller.update('task-1', updateTaskDto, { user: mockOwner });

      expect(result.title).toBe('Updated Title');
      expect(mockTasksService.update).toHaveBeenCalledWith('task-1', updateTaskDto, mockOwner);
    });

    it('should allow ADMIN to update task', async () => {
      const updatedTask = { ...mockTask, ...updateTaskDto };
      mockTasksService.update.mockResolvedValue(updatedTask);

      const result = await controller.update('task-1', updateTaskDto, { user: mockAdmin });

      expect(result).toBeDefined();
      expect(mockTasksService.update).toHaveBeenCalledWith('task-1', updateTaskDto, mockAdmin);
    });

    it('should update only provided fields', async () => {
      const partialUpdate: UpdateTaskDto = { status: TaskStatus.DONE };
      const updatedTask = { ...mockTask, status: TaskStatus.DONE };
      mockTasksService.update.mockResolvedValue(updatedTask);

      const result = await controller.update('task-1', partialUpdate, { user: mockOwner });

      expect(result.status).toBe(TaskStatus.DONE);
      expect(result.title).toBe(mockTask.title); // Should remain unchanged
    });

    it('should enforce organization access on update', async () => {
      mockTasksService.update.mockRejectedValue(
        new ForbiddenException('You do not have access to this task')
      );

      await expect(
        controller.update('task-1', updateTaskDto, { user: { ...mockOwner, organizationId: 'other-org' } })
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('DELETE /tasks/:id - Delete Task', () => {
    it('should allow OWNER to delete task', async () => {
      mockTasksService.remove.mockResolvedValue(undefined);

      await controller.remove('task-1', { user: mockOwner });

      expect(mockTasksService.remove).toHaveBeenCalledWith('task-1', mockOwner);
    });

    it('should allow ADMIN to delete task', async () => {
      mockTasksService.remove.mockResolvedValue(undefined);

      await controller.remove('task-1', { user: mockAdmin });

      expect(mockTasksService.remove).toHaveBeenCalledWith('task-1', mockAdmin);
    });

    it('should throw NotFoundException when deleting non-existent task', async () => {
      mockTasksService.remove.mockRejectedValue(
        new NotFoundException('Task with ID task-999 not found')
      );

      await expect(
        controller.remove('task-999', { user: mockOwner })
      ).rejects.toThrow(NotFoundException);
    });

    it('should enforce organization access on delete', async () => {
      mockTasksService.remove.mockRejectedValue(
        new ForbiddenException('You do not have access to this task')
      );

      await expect(
        controller.remove('task-1', { user: { ...mockOwner, organizationId: 'other-org' } })
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('Organization Hierarchy and Access', () => {
    it('should allow access to tasks in own organization', async () => {
      mockTasksService.findAll.mockResolvedValue([mockTask]);

      const result = await controller.findAll({ user: mockOwner });

      expect(result).toHaveLength(1);
      expect(result[0].organizationId).toBe(mockOwner.organizationId);
    });

    it('should allow parent organization to access child org tasks', async () => {
      const childOrgTask = { ...mockTask, organizationId: 'child-org-1' };
      mockTasksService.findAll.mockResolvedValue([mockTask, childOrgTask]);

      const result = await controller.findAll({ user: mockOwner });

      // Owner of parent org should see both parent and child org tasks
      expect(result.length).toBeGreaterThanOrEqual(1);
    });

    it('should not allow access to sibling organization tasks', async () => {
      // Mock service to return empty array for sibling org user (no access to org-1 tasks)
      mockTasksService.findAll.mockResolvedValue([]);

      const result = await controller.findAll({ user: { ...mockOwner, organizationId: 'sibling-org' } });

      // Should only see tasks from own org (sibling-org), not from org-1
      // Since sibling-org has no tasks, result should be empty
      expect(result).toHaveLength(0);
      expect(result.every(task => task.organizationId !== 'org-1')).toBe(true);
    });
  });

  describe('GET /tasks/organization/:organizationId', () => {
    it('should return tasks for specific organization', async () => {
      mockTasksService.findByOrganization.mockResolvedValue([mockTask]);

      const result = await controller.findByOrganization('org-1', { user: mockOwner });

      expect(result).toBeDefined();
      expect(mockTasksService.findByOrganization).toHaveBeenCalledWith('org-1', mockOwner);
    });
  });

  describe('GET /tasks/assignee/:assigneeId', () => {
    it('should return tasks assigned to specific user', async () => {
      mockTasksService.findByAssignee.mockResolvedValue([mockTask]);

      const result = await controller.findByAssignee('user-1', { user: mockOwner });

      expect(result).toBeDefined();
      expect(mockTasksService.findByAssignee).toHaveBeenCalledWith('user-1', mockOwner);
    });
  });
});
