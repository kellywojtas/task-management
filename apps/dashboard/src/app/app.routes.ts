import { Route } from '@angular/router';
import { LoginComponent } from './auth/login/login.component';
import { TaskListComponent } from './tasks/task-list/task-list.component';
import { TaskFormComponent } from './tasks/task-form/task-form.component';
import { authGuard, guestGuard, adminGuard } from './core/guards/auth.guard';

export const appRoutes: Route[] = [
  {
    path: '',
    redirectTo: '/tasks',
    pathMatch: 'full'
  },
  {
    path: 'login',
    component: LoginComponent,
    canActivate: [guestGuard]
  },
  {
    path: 'tasks',
    component: TaskListComponent,
    canActivate: [authGuard]
  },
  {
    path: 'tasks/new',
    component: TaskFormComponent,
    canActivate: [authGuard, adminGuard]
  },
  {
    path: 'tasks/:id/edit',
    component: TaskFormComponent,
    canActivate: [authGuard, adminGuard]
  },
  {
    path: '**',
    redirectTo: '/tasks'
  }
];
