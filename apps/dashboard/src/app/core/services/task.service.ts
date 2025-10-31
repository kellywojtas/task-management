import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, BehaviorSubject, tap } from 'rxjs';
import { CreateTaskDto, UpdateTaskDto, TaskStatus } from '@task-management/data';

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  assigneeId?: string;
  organizationId: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  assignee?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
}

@Injectable({
  providedIn: 'root'
})
export class TaskService {
  private readonly http = inject(HttpClient);
  private readonly API_URL = 'http://localhost:3000/api';

  // Observable state for tasks list
  private tasksSubject = new BehaviorSubject<Task[]>([]);
  public tasks$ = this.tasksSubject.asObservable();

  /**
   * Get all tasks accessible to the current user
   */
  getTasks(status?: TaskStatus): Observable<Task[]> {
    let params = new HttpParams();
    if (status) {
      params = params.set('status', status);
    }

    return this.http.get<Task[]>(`${this.API_URL}/tasks`, { params }).pipe(
      tap(tasks => this.tasksSubject.next(tasks))
    );
  }

  /**
   * Get a single task by ID
   */
  getTask(id: string): Observable<Task> {
    return this.http.get<Task>(`${this.API_URL}/tasks/${id}`);
  }

  /**
   * Create a new task
   */
  createTask(taskData: CreateTaskDto): Observable<Task> {
    return this.http.post<Task>(`${this.API_URL}/tasks`, taskData).pipe(
      tap(() => {
        // Refresh tasks list after creation
        this.refreshTasks();
      })
    );
  }

  /**
   * Update an existing task
   */
  updateTask(id: string, taskData: UpdateTaskDto): Observable<Task> {
    return this.http.patch<Task>(`${this.API_URL}/tasks/${id}`, taskData).pipe(
      tap(() => {
        // Refresh tasks list after update
        this.refreshTasks();
      })
    );
  }

  /**
   * Delete a task
   */
  deleteTask(id: string): Observable<void> {
    return this.http.delete<void>(`${this.API_URL}/tasks/${id}`).pipe(
      tap(() => {
        // Refresh tasks list after deletion
        this.refreshTasks();
      })
    );
  }

  /**
   * Update task status (common operation)
   */
  updateTaskStatus(id: string, status: TaskStatus): Observable<Task> {
    return this.updateTask(id, { status });
  }

  /**
   * Assign task to a user
   */
  assignTask(id: string, assigneeId: string): Observable<Task> {
    return this.updateTask(id, { assigneeId });
  }

  /**
   * Get tasks filtered by status
   */
  getTasksByStatus(status: TaskStatus): Observable<Task[]> {
    return this.getTasks(status);
  }

  /**
   * Get current tasks from the BehaviorSubject
   */
  getCurrentTasks(): Task[] {
    return this.tasksSubject.getValue();
  }

  /**
   * Refresh the tasks list
   */
  refreshTasks(): void {
    this.getTasks().subscribe();
  }

  /**
   * Get tasks grouped by status
   */
  getTasksGroupedByStatus(): Observable<Record<TaskStatus, Task[]>> {
    return new Observable(observer => {
      this.getTasks().subscribe({
        next: (tasks) => {
          const grouped: Record<TaskStatus, Task[]> = {
            [TaskStatus.TODO]: [],
            [TaskStatus.IN_PROGRESS]: [],
            [TaskStatus.DONE]: []
          };

          tasks.forEach(task => {
            grouped[task.status].push(task);
          });

          observer.next(grouped);
          observer.complete();
        },
        error: (error) => {
          observer.error(error);
        }
      });
    });
  }

  /**
   * Get task count by status
   */
  getTaskCountByStatus(): Observable<Record<TaskStatus, number>> {
    return new Observable(observer => {
      this.getTasks().subscribe({
        next: (tasks) => {
          const counts: Record<TaskStatus, number> = {
            [TaskStatus.TODO]: 0,
            [TaskStatus.IN_PROGRESS]: 0,
            [TaskStatus.DONE]: 0
          };

          tasks.forEach(task => {
            counts[task.status]++;
          });

          observer.next(counts);
          observer.complete();
        },
        error: (error) => {
          observer.error(error);
        }
      });
    });
  }
}
