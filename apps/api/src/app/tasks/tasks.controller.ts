import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  Request,
} from '@nestjs/common';
import { TasksService } from './tasks.service';
import {
  CreateTaskDto,
  UpdateTaskDto,
  PermissionAction,
  PermissionResource,
  TaskStatus,
} from '@task-management/data';
import { RequirePermission } from '@task-management/auth';

@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post()
  @RequirePermission(PermissionResource.TASK, PermissionAction.CREATE)
  create(@Body() createTaskDto: CreateTaskDto, @Request() req) {
    return this.tasksService.create(createTaskDto, req.user);
  }

  @Get()
  @RequirePermission(PermissionResource.TASK, PermissionAction.READ)
  findAll(@Request() req, @Query('status') status?: TaskStatus) {
    return this.tasksService.findAll(req.user, status);
  }

  @Get('organization/:organizationId')
  @RequirePermission(PermissionResource.TASK, PermissionAction.READ)
  findByOrganization(
    @Param('organizationId') organizationId: string,
    @Request() req,
  ) {
    return this.tasksService.findByOrganization(organizationId, req.user);
  }

  @Get('assignee/:assigneeId')
  @RequirePermission(PermissionResource.TASK, PermissionAction.READ)
  findByAssignee(@Param('assigneeId') assigneeId: string, @Request() req) {
    return this.tasksService.findByAssignee(assigneeId, req.user);
  }

  @Get(':id')
  @RequirePermission(PermissionResource.TASK, PermissionAction.READ)
  findOne(@Param('id') id: string, @Request() req) {
    return this.tasksService.findOne(id, req.user);
  }

  @Patch(':id')
  @RequirePermission(PermissionResource.TASK, PermissionAction.UPDATE)
  update(
    @Param('id') id: string,
    @Body() updateTaskDto: UpdateTaskDto,
    @Request() req,
  ) {
    return this.tasksService.update(id, updateTaskDto, req.user);
  }

  @Delete(':id')
  @RequirePermission(PermissionResource.TASK, PermissionAction.DELETE)
  remove(@Param('id') id: string, @Request() req) {
    return this.tasksService.remove(id, req.user);
  }
}
