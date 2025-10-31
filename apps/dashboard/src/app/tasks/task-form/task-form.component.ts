import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { TaskService } from '../../core/services/task.service';
import { AuthService } from '../../core/services/auth.service';
import { TaskStatus } from '@task-management/data';

@Component({
  selector: 'app-task-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './task-form.component.html',
  styleUrls: ['./task-form.component.css'],
})
export class TaskFormComponent implements OnInit {
  taskForm!: FormGroup;
  isEditMode = signal(false);
  taskId = signal<string | null>(null);
  isLoading = signal(false);
  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);

  // Expose TaskStatus enum to template
  TaskStatus = TaskStatus;

  // Status options for dropdown
  statusOptions = [
    { value: TaskStatus.TODO, label: 'To Do' },
    { value: TaskStatus.IN_PROGRESS, label: 'In Progress' },
    { value: TaskStatus.DONE, label: 'Done' },
  ];

  constructor(
    private fb: FormBuilder,
    private taskService: TaskService,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.initializeForm();
    
    // Check if we're in edit mode
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.taskId.set(id);
      this.isEditMode.set(true);
      this.loadTask(id);
    }
  }

  initializeForm(): void {
    this.taskForm = this.fb.group({
      title: ['', [Validators.required, Validators.minLength(3)]],
      description: ['', [Validators.required, Validators.minLength(10)]],
      status: [TaskStatus.TODO, [Validators.required]],
    });
  }

  loadTask(id: string): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.taskService.getTask(id).subscribe({
      next: (task) => {
        this.taskForm.patchValue({
          title: task.title,
          description: task.description,
          status: task.status,
        });
        this.isLoading.set(false);
      },
      error: (error) => {
        console.error('Error loading task:', error);
        this.errorMessage.set('Failed to load task. Please try again.');
        this.isLoading.set(false);
      },
    });
  }

  onSubmit(): void {
    console.log('Form submitted');
    console.log('Form valid:', this.taskForm.valid);
    console.log('Form value:', this.taskForm.value);
    
    if (this.taskForm.invalid) {
      console.log('Form is invalid');
      this.markFormGroupTouched(this.taskForm);
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    const formValue = this.taskForm.value;
    const currentUser = this.authService.getCurrentUser();
    
    console.log('Current user:', currentUser);
    
    if (!currentUser) {
      this.errorMessage.set('User not authenticated');
      this.isLoading.set(false);
      return;
    }

    const taskData = {
      ...formValue,
      organizationId: currentUser.organizationId,
    };
    
    console.log('Task data to submit:', taskData);

    if (this.isEditMode()) {
      // Update existing task
      this.taskService.updateTask(this.taskId()!, taskData).subscribe({
        next: () => {
          this.successMessage.set('Task updated successfully!');
          this.isLoading.set(false);
          setTimeout(() => {
            this.router.navigate(['/tasks']);
          }, 1000);
        },
        error: (error) => {
          console.error('Error updating task:', error);
          this.errorMessage.set(
            error.error?.message || 'Failed to update task. Please try again.'
          );
          this.isLoading.set(false);
        },
      });
    } else {
      // Create new task
      console.log('Creating new task...');
      this.taskService.createTask(taskData).subscribe({
        next: (response) => {
          console.log('Task created successfully:', response);
          this.successMessage.set('Task created successfully!');
          this.isLoading.set(false);
          setTimeout(() => {
            this.router.navigate(['/tasks']);
          }, 1000);
        },
        error: (error) => {
          console.error('Error creating task:', error);
          console.error('Error details:', {
            status: error.status,
            statusText: error.statusText,
            message: error.message,
            error: error.error
          });
          this.errorMessage.set(
            error.error?.message || 'Failed to create task. Please try again.'
          );
          this.isLoading.set(false);
        },
      });
    }
  }

  onCancel(): void {
    this.router.navigate(['/tasks']);
  }

  // Helper method to mark all fields as touched to show validation errors
  private markFormGroupTouched(formGroup: FormGroup): void {
    Object.keys(formGroup.controls).forEach((key) => {
      const control = formGroup.get(key);
      control?.markAsTouched();
    });
  }

  // Validation helper methods for the template
  isFieldInvalid(fieldName: string): boolean {
    const field = this.taskForm.get(fieldName);
    return !!(field && field.invalid && field.touched);
  }

  getFieldError(fieldName: string): string {
    const field = this.taskForm.get(fieldName);
    if (field?.errors) {
      if (field.errors['required']) {
        return `${this.getFieldLabel(fieldName)} is required`;
      }
      if (field.errors['minlength']) {
        const minLength = field.errors['minlength'].requiredLength;
        return `${this.getFieldLabel(fieldName)} must be at least ${minLength} characters`;
      }
    }
    return '';
  }

  private getFieldLabel(fieldName: string): string {
    const labels: { [key: string]: string } = {
      title: 'Title',
      description: 'Description',
      status: 'Status',
    };
    return labels[fieldName] || fieldName;
  }

  getPageTitle(): string {
    return this.isEditMode() ? 'Edit Task' : 'Create New Task';
  }

  getSubmitButtonText(): string {
    if (this.isLoading()) {
      return this.isEditMode() ? 'Updating...' : 'Creating...';
    }
    return this.isEditMode() ? 'Update Task' : 'Create Task';
  }
}
