import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { TaskService, Task } from '../../core/services/task.service';
import { AuthService } from '../../core/services/auth.service';
import { TaskStatus } from '@task-management/data';

@Component({
  selector: 'app-task-list',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './task-list.component.html',
  styleUrls: ['./task-list.component.css']
})
export class TaskListComponent implements OnInit {
  private readonly taskService = inject(TaskService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  tasks = signal<Task[]>([]);
  todoTasks = signal<Task[]>([]);
  inProgressTasks = signal<Task[]>([]);
  doneTasks = signal<Task[]>([]);
  isLoading = signal<boolean>(true);
  errorMessage = signal<string | null>(null);
  selectedFilter = signal<'all' | TaskStatus>('all');

  // Expose TaskStatus enum to template
  readonly TaskStatus = TaskStatus;

  ngOnInit(): void {
    this.loadTasks();
  }

  /**
   * Load all tasks from the API
   */
  loadTasks(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.taskService.getTasks().subscribe({
      next: (tasks) => {
        this.tasks.set(tasks);
        this.groupTasksByStatus(tasks);
        this.isLoading.set(false);
      },
      error: (error) => {
        console.error('Error loading tasks:', error);
        this.errorMessage.set('Failed to load tasks. Please try again.');
        this.isLoading.set(false);
      }
    });
  }

  /**
   * Group tasks by status
   */
  private groupTasksByStatus(tasks: Task[]): void {
    this.todoTasks.set(tasks.filter(t => t.status === TaskStatus.TODO));
    this.inProgressTasks.set(tasks.filter(t => t.status === TaskStatus.IN_PROGRESS));
    this.doneTasks.set(tasks.filter(t => t.status === TaskStatus.DONE));
  }

  /**
   * Filter tasks by status
   */
  filterTasks(filter: 'all' | TaskStatus): void {
    this.selectedFilter.set(filter);
    
    if (filter === 'all') {
      this.loadTasks();
    } else {
      this.isLoading.set(true);
      this.taskService.getTasksByStatus(filter).subscribe({
        next: (tasks) => {
          this.tasks.set(tasks);
          this.groupTasksByStatus(tasks);
          this.isLoading.set(false);
        },
        error: (error) => {
          console.error('Error filtering tasks:', error);
          this.isLoading.set(false);
        }
      });
    }
  }

  /**
   * Update task status (drag and drop or button click)
   */
  updateTaskStatus(taskId: string, newStatus: TaskStatus): void {
    this.taskService.updateTaskStatus(taskId, newStatus).subscribe({
      next: () => {
        this.loadTasks(); // Refresh the list
      },
      error: (error) => {
        console.error('Error updating task status:', error);
        this.errorMessage.set('Failed to update task status.');
      }
    });
  }

  /**
   * Navigate to create new task
   */
  createNewTask(): void {
    this.router.navigate(['/tasks/new']);
  }

  /**
   * Navigate to edit task
   */
  editTask(taskId: string): void {
    this.router.navigate(['/tasks', taskId, 'edit']);
  }

  /**
   * Delete a task
   */
  deleteTask(taskId: string, taskTitle: string): void {
    if (confirm(`Are you sure you want to delete "${taskTitle}"?`)) {
      this.taskService.deleteTask(taskId).subscribe({
        next: () => {
          this.loadTasks(); // Refresh the list
        },
        error: (error) => {
          console.error('Error deleting task:', error);
          this.errorMessage.set('Failed to delete task.');
        }
      });
    }
  }

  /**
   * Check if user can manage tasks (Owner or Admin)
   */
  canManageTasks(): boolean {
    return this.authService.canManageTasks();
  }

  /**
   * Check if user is view only (Viewer)
   */
  isViewOnly(): boolean {
    return this.authService.isViewOnly();
  }

  /**
   * Get status badge color
   */
  getStatusColor(status: TaskStatus): string {
    switch (status) {
      case TaskStatus.TODO:
        return 'bg-gray-100 text-gray-800';
      case TaskStatus.IN_PROGRESS:
        return 'bg-blue-100 text-blue-800';
      case TaskStatus.DONE:
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  }

  /**
   * Get status display name
   */
  getStatusDisplayName(status: TaskStatus): string {
    switch (status) {
      case TaskStatus.TODO:
        return 'To Do';
      case TaskStatus.IN_PROGRESS:
        return 'In Progress';
      case TaskStatus.DONE:
        return 'Done';
      default:
        return status;
    }
  }

  /**
   * Format date for display
   */
  formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }

  /**
   * Get current user
   */
  getCurrentUser() {
    return this.authService.getCurrentUser();
  }

  /**
   * Get user's primary role safely
   */
  getUserRole(): string {
    const user = this.authService.getCurrentUser();
    return user && user.roles && user.roles.length > 0 ? user.roles[0] : '';
  }

  /**
   * Logout the current user
   */
  logout(): void {
    this.authService.logout();
  }
}
