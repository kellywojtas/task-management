import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { TaskService, Task } from './task.service';
import { CreateTaskDto, UpdateTaskDto, TaskStatus } from '@task-management/data';

describe('TaskService (Frontend)', () => {
  let service: TaskService;
  let httpMock: HttpTestingController;
  
  const API_URL = 'http://localhost:3000/api';

  const mockTask: Task = {
    id: 'task-1',
    title: 'Test Task',
    description: 'Test Description',
    status: TaskStatus.TODO,
    assigneeId: 'user-1',
    organizationId: 'org-1',
    createdBy: 'user-1',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    assignee: {
      id: 'user-1',
      firstName: 'John',
      lastName: 'Doe',
      email: 'john@example.com'
    }
  };

  const mockTasks: Task[] = [
    mockTask,
    {
      ...mockTask,
      id: 'task-2',
      title: 'Task 2',
      status: TaskStatus.IN_PROGRESS
    },
    {
      ...mockTask,
      id: 'task-3',
      title: 'Task 3',
      status: TaskStatus.DONE
    }
  ];

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [TaskService]
    });

    service = TestBed.inject(TaskService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  describe('Service Initialization', () => {
    it('should be created', () => {
      expect(service).toBeTruthy();
    });

    it('should initialize with empty tasks array', (done) => {
      service.tasks$.subscribe(tasks => {
        expect(tasks).toEqual([]);
        done();
      });
    });

    it('should have getCurrentTasks return empty array initially', () => {
      expect(service.getCurrentTasks()).toEqual([]);
    });
  });

  describe('getTasks()', () => {
    it('should fetch all tasks', (done) => {
      service.getTasks().subscribe(tasks => {
        expect(tasks).toEqual(mockTasks);
        expect(tasks.length).toBe(3);
        done();
      });

      const req = httpMock.expectOne(`${API_URL}/tasks`);
      expect(req.request.method).toBe('GET');
      req.flush(mockTasks);
    });

    it('should update tasks$ observable after fetching', (done) => {
      service.getTasks().subscribe();

      service.tasks$.subscribe(tasks => {
        if (tasks.length > 0) {
          expect(tasks).toEqual(mockTasks);
          done();
        }
      });

      const req = httpMock.expectOne(`${API_URL}/tasks`);
      req.flush(mockTasks);
    });

    it('should filter tasks by status', (done) => {
      service.getTasks(TaskStatus.TODO).subscribe(tasks => {
        expect(tasks.length).toBe(1);
        expect(tasks[0].status).toBe(TaskStatus.TODO);
        done();
      });

      const req = httpMock.expectOne(request => 
        request.url === `${API_URL}/tasks` && 
        request.params.get('status') === TaskStatus.TODO
      );
      expect(req.request.method).toBe('GET');
      req.flush([mockTasks[0]]);
    });

    it('should handle errors when fetching tasks', (done) => {
      service.getTasks().subscribe({
        next: () => done.fail('should have failed'),
        error: (error) => {
          expect(error.status).toBe(500);
          done();
        }
      });

      const req = httpMock.expectOne(`${API_URL}/tasks`);
      req.flush({ message: 'Server error' }, { status: 500, statusText: 'Internal Server Error' });
    });
  });

  describe('getTask()', () => {
    it('should fetch a single task by ID', (done) => {
      service.getTask('task-1').subscribe(task => {
        expect(task).toEqual(mockTask);
        expect(task.id).toBe('task-1');
        done();
      });

      const req = httpMock.expectOne(`${API_URL}/tasks/task-1`);
      expect(req.request.method).toBe('GET');
      req.flush(mockTask);
    });

    it('should handle 404 when task not found', (done) => {
      service.getTask('non-existent').subscribe({
        next: () => done.fail('should have failed'),
        error: (error) => {
          expect(error.status).toBe(404);
          done();
        }
      });

      const req = httpMock.expectOne(`${API_URL}/tasks/non-existent`);
      req.flush({ message: 'Task not found' }, { status: 404, statusText: 'Not Found' });
    });
  });

  describe('createTask()', () => {
    const createDto: CreateTaskDto = {
      title: 'New Task',
      description: 'New Description',
      status: TaskStatus.TODO,
      organizationId: 'org-1',
      assigneeId: 'user-1'
    };

    it('should create a new task', (done) => {
      const createdTask = { ...mockTask, ...createDto };

      service.createTask(createDto).subscribe(task => {
        expect(task).toEqual(createdTask);
        done();
      });

      const req = httpMock.expectOne(`${API_URL}/tasks`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(createDto);
      req.flush(createdTask);

      // Expect refresh call
      const refreshReq = httpMock.expectOne(`${API_URL}/tasks`);
      refreshReq.flush(mockTasks);
    });

    it('should refresh tasks after creation', (done) => {
      service.createTask(createDto).subscribe();

      const createReq = httpMock.expectOne(`${API_URL}/tasks`);
      createReq.flush(mockTask);

      // Verify refresh is called
      const refreshReq = httpMock.expectOne(`${API_URL}/tasks`);
      expect(refreshReq.request.method).toBe('GET');
      refreshReq.flush(mockTasks);

      // Wait for tasks$ to update
      setTimeout(() => {
        expect(service.getCurrentTasks()).toEqual(mockTasks);
        done();
      }, 10);
    });

    it('should handle validation errors', (done) => {
      service.createTask(createDto).subscribe({
        next: () => done.fail('should have failed'),
        error: (error) => {
          expect(error.status).toBe(400);
          done();
        }
      });

      const req = httpMock.expectOne(`${API_URL}/tasks`);
      req.flush({ message: 'Validation failed' }, { status: 400, statusText: 'Bad Request' });
    });
  });

  describe('updateTask()', () => {
    const updateDto: UpdateTaskDto = {
      title: 'Updated Task',
      status: TaskStatus.IN_PROGRESS
    };

    it('should update an existing task', (done) => {
      const updatedTask = { ...mockTask, ...updateDto };

      service.updateTask('task-1', updateDto).subscribe(task => {
        expect(task).toEqual(updatedTask);
        done();
      });

      const req = httpMock.expectOne(`${API_URL}/tasks/task-1`);
      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual(updateDto);
      req.flush(updatedTask);

      // Expect refresh call
      const refreshReq = httpMock.expectOne(`${API_URL}/tasks`);
      refreshReq.flush(mockTasks);
    });

    it('should refresh tasks after update', (done) => {
      service.updateTask('task-1', updateDto).subscribe();

      const updateReq = httpMock.expectOne(`${API_URL}/tasks/task-1`);
      updateReq.flush(mockTask);

      const refreshReq = httpMock.expectOne(`${API_URL}/tasks`);
      refreshReq.flush(mockTasks);

      setTimeout(() => {
        expect(service.getCurrentTasks()).toEqual(mockTasks);
        done();
      }, 10);
    });

    it('should handle 404 when updating non-existent task', (done) => {
      service.updateTask('non-existent', updateDto).subscribe({
        next: () => done.fail('should have failed'),
        error: (error) => {
          expect(error.status).toBe(404);
          done();
        }
      });

      const req = httpMock.expectOne(`${API_URL}/tasks/non-existent`);
      req.flush({ message: 'Task not found' }, { status: 404, statusText: 'Not Found' });
    });
  });

  describe('deleteTask()', () => {
    it('should delete a task', (done) => {
      service.deleteTask('task-1').subscribe(() => {
        expect(true).toBe(true); // Just verify it completes
        done();
      });

      const req = httpMock.expectOne(`${API_URL}/tasks/task-1`);
      expect(req.request.method).toBe('DELETE');
      req.flush(null);

      // Expect refresh call
      const refreshReq = httpMock.expectOne(`${API_URL}/tasks`);
      refreshReq.flush(mockTasks);
    });

    it('should refresh tasks after deletion', (done) => {
      service.deleteTask('task-1').subscribe();

      const deleteReq = httpMock.expectOne(`${API_URL}/tasks/task-1`);
      deleteReq.flush(null);

      const refreshReq = httpMock.expectOne(`${API_URL}/tasks`);
      refreshReq.flush(mockTasks.filter(t => t.id !== 'task-1'));

      setTimeout(() => {
        expect(service.getCurrentTasks().length).toBe(2);
        done();
      }, 10);
    });

    it('should handle 403 when deleting without permission', (done) => {
      service.deleteTask('task-1').subscribe({
        next: () => done.fail('should have failed'),
        error: (error) => {
          expect(error.status).toBe(403);
          done();
        }
      });

      const req = httpMock.expectOne(`${API_URL}/tasks/task-1`);
      req.flush({ message: 'Forbidden' }, { status: 403, statusText: 'Forbidden' });
    });
  });

  describe('Convenience Methods', () => {
    describe('updateTaskStatus()', () => {
      it('should update task status', (done) => {
        service.updateTaskStatus('task-1', TaskStatus.DONE).subscribe(task => {
          expect(task.status).toBe(TaskStatus.DONE);
          done();
        });

        const req = httpMock.expectOne(`${API_URL}/tasks/task-1`);
        expect(req.request.method).toBe('PATCH');
        expect(req.request.body).toEqual({ status: TaskStatus.DONE });
        req.flush({ ...mockTask, status: TaskStatus.DONE });

        const refreshReq = httpMock.expectOne(`${API_URL}/tasks`);
        refreshReq.flush(mockTasks);
      });
    });

    describe('assignTask()', () => {
      it('should assign task to a user', (done) => {
        service.assignTask('task-1', 'user-2').subscribe(task => {
          expect(task.assigneeId).toBe('user-2');
          done();
        });

        const req = httpMock.expectOne(`${API_URL}/tasks/task-1`);
        expect(req.request.method).toBe('PATCH');
        expect(req.request.body).toEqual({ assigneeId: 'user-2' });
        req.flush({ ...mockTask, assigneeId: 'user-2' });

        const refreshReq = httpMock.expectOne(`${API_URL}/tasks`);
        refreshReq.flush(mockTasks);
      });
    });

    describe('getTasksByStatus()', () => {
      it('should get tasks filtered by status', (done) => {
        service.getTasksByStatus(TaskStatus.TODO).subscribe(tasks => {
          expect(tasks.every(t => t.status === TaskStatus.TODO)).toBe(true);
          done();
        });

        const req = httpMock.expectOne(request => 
          request.url === `${API_URL}/tasks` && 
          request.params.get('status') === TaskStatus.TODO
        );
        req.flush([mockTasks[0]]);
      });
    });

    describe('refreshTasks()', () => {
      it('should trigger tasks refresh', () => {
        service.refreshTasks();

        const req = httpMock.expectOne(`${API_URL}/tasks`);
        expect(req.request.method).toBe('GET');
        req.flush(mockTasks);
      });
    });
  });

  describe('Task Grouping and Counting', () => {
    describe('getTasksGroupedByStatus()', () => {
      it('should group tasks by status', (done) => {
        service.getTasksGroupedByStatus().subscribe(grouped => {
          expect(grouped[TaskStatus.TODO].length).toBe(1);
          expect(grouped[TaskStatus.IN_PROGRESS].length).toBe(1);
          expect(grouped[TaskStatus.DONE].length).toBe(1);
          done();
        });

        const req = httpMock.expectOne(`${API_URL}/tasks`);
        req.flush(mockTasks);
      });

      it('should initialize empty arrays for statuses with no tasks', (done) => {
        const todoOnlyTasks = [mockTasks[0]];

        service.getTasksGroupedByStatus().subscribe(grouped => {
          expect(grouped[TaskStatus.TODO].length).toBe(1);
          expect(grouped[TaskStatus.IN_PROGRESS].length).toBe(0);
          expect(grouped[TaskStatus.DONE].length).toBe(0);
          done();
        });

        const req = httpMock.expectOne(`${API_URL}/tasks`);
        req.flush(todoOnlyTasks);
      });

      it('should handle errors when grouping', (done) => {
        service.getTasksGroupedByStatus().subscribe({
          next: () => done.fail('should have failed'),
          error: (error) => {
            expect(error).toBeTruthy();
            done();
          }
        });

        const req = httpMock.expectOne(`${API_URL}/tasks`);
        req.flush({ message: 'Error' }, { status: 500, statusText: 'Server Error' });
      });
    });

    describe('getTaskCountByStatus()', () => {
      it('should count tasks by status', (done) => {
        service.getTaskCountByStatus().subscribe(counts => {
          expect(counts[TaskStatus.TODO]).toBe(1);
          expect(counts[TaskStatus.IN_PROGRESS]).toBe(1);
          expect(counts[TaskStatus.DONE]).toBe(1);
          done();
        });

        const req = httpMock.expectOne(`${API_URL}/tasks`);
        req.flush(mockTasks);
      });

      it('should return zero for statuses with no tasks', (done) => {
        service.getTaskCountByStatus().subscribe(counts => {
          expect(counts[TaskStatus.TODO]).toBe(1);
          expect(counts[TaskStatus.IN_PROGRESS]).toBe(0);
          expect(counts[TaskStatus.DONE]).toBe(0);
          done();
        });

        const req = httpMock.expectOne(`${API_URL}/tasks`);
        req.flush([mockTasks[0]]);
      });

      it('should handle errors when counting', (done) => {
        service.getTaskCountByStatus().subscribe({
          next: () => done.fail('should have failed'),
          error: (error) => {
            expect(error).toBeTruthy();
            done();
          }
        });

        const req = httpMock.expectOne(`${API_URL}/tasks`);
        req.flush({ message: 'Error' }, { status: 500, statusText: 'Server Error' });
      });
    });
  });

  describe('State Management', () => {
    it('should update tasks$ when getCurrentTasks is called', (done) => {
      service.getTasks().subscribe();

      const req = httpMock.expectOne(`${API_URL}/tasks`);
      req.flush(mockTasks);

      setTimeout(() => {
        const currentTasks = service.getCurrentTasks();
        expect(currentTasks).toEqual(mockTasks);
        done();
      }, 10);
    });

    it('should emit new values to tasks$ subscribers', (done) => {
      let emissionCount = 0;

      service.tasks$.subscribe(tasks => {
        emissionCount++;
        if (emissionCount === 2) {
          expect(tasks).toEqual(mockTasks);
          done();
        }
      });

      service.getTasks().subscribe();
      
      const req = httpMock.expectOne(`${API_URL}/tasks`);
      req.flush(mockTasks);
    });
  });

  describe('Integration Scenarios', () => {
    it('should handle complete CRUD flow', (done) => {
      // 1. Get tasks
      service.getTasks().subscribe();
      const getReq = httpMock.expectOne(`${API_URL}/tasks`);
      getReq.flush([]);

      // 2. Create task
      service.createTask({ title: 'Test', description: 'Test', status: TaskStatus.TODO, organizationId: 'org-1' }).subscribe();
      const createReq = httpMock.expectOne(`${API_URL}/tasks`);
      createReq.flush(mockTask);
      const refreshReq1 = httpMock.expectOne(`${API_URL}/tasks`);
      refreshReq1.flush([mockTask]);

      // 3. Update task
      service.updateTask('task-1', { status: TaskStatus.DONE }).subscribe();
      const updateReq = httpMock.expectOne(`${API_URL}/tasks/task-1`);
      updateReq.flush({ ...mockTask, status: TaskStatus.DONE });
      const refreshReq2 = httpMock.expectOne(`${API_URL}/tasks`);
      refreshReq2.flush([{ ...mockTask, status: TaskStatus.DONE }]);

      // 4. Delete task
      service.deleteTask('task-1').subscribe();
      const deleteReq = httpMock.expectOne(`${API_URL}/tasks/task-1`);
      deleteReq.flush(null);
      const refreshReq3 = httpMock.expectOne(`${API_URL}/tasks`);
      refreshReq3.flush([]);

      setTimeout(() => {
        expect(service.getCurrentTasks()).toEqual([]);
        done();
      }, 20);
    });
  });
});
