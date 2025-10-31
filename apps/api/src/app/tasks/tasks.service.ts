import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Task } from '../../entities/task.entity';
import { User } from '../../entities/user.entity';
import { CreateTaskDto, UpdateTaskDto, TaskStatus } from '@task-management/data';
import { OrganizationsService } from '../organizations/organizations.service';

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task)
    private taskRepository: Repository<Task>,
    private organizationsService: OrganizationsService,
  ) {}

  async create(createTaskDto: CreateTaskDto, user: User): Promise<Task> {
    // Verify user has access to the organization
    const accessibleOrgs = await this.organizationsService.getAccessibleOrganizations(
      user.organizationId,
    );

    if (!accessibleOrgs.includes(createTaskDto.organizationId)) {
      throw new ForbiddenException(
        'You do not have access to create tasks in this organization',
      );
    }

    const task = this.taskRepository.create({
      ...createTaskDto,
      status: createTaskDto.status || TaskStatus.TODO,
      createdBy: user.id, // Set the createdBy field to the current user's ID
    });

    return this.taskRepository.save(task);
  }

  async findAll(user: User, status?: TaskStatus): Promise<Task[]> {
    // Get accessible organizations for the user
    const accessibleOrgs = await this.organizationsService.getAccessibleOrganizations(
      user.organizationId,
    );

    const query = this.taskRepository
      .createQueryBuilder('task')
      .leftJoinAndSelect('task.assignee', 'assignee')
      .leftJoinAndSelect('task.organization', 'organization')
      .where('task.organizationId IN (:...orgIds)', { orgIds: accessibleOrgs });

    if (status) {
      query.andWhere('task.status = :status', { status });
    }

    return query.getMany();
  }

  async findOne(id: string, user: User): Promise<Task> {
    const task = await this.taskRepository.findOne({
      where: { id },
      relations: ['assignee', 'organization'],
    });

    if (!task) {
      throw new NotFoundException(`Task with ID ${id} not found`);
    }

    // Verify user has access to this task's organization
    const accessibleOrgs = await this.organizationsService.getAccessibleOrganizations(
      user.organizationId,
    );

    if (!accessibleOrgs.includes(task.organizationId)) {
      throw new ForbiddenException(
        'You do not have access to this task',
      );
    }

    return task;
  }

  async update(id: string, updateTaskDto: UpdateTaskDto, user: User): Promise<Task> {
    const task = await this.findOne(id, user);

    Object.assign(task, {
      title: updateTaskDto.title ?? task.title,
      description: updateTaskDto.description ?? task.description,
      status: updateTaskDto.status ?? task.status,
      assigneeId: updateTaskDto.assigneeId ?? task.assigneeId,
    });

    return this.taskRepository.save(task);
  }

  async remove(id: string, user: User): Promise<void> {
    const task = await this.findOne(id, user);
    await this.taskRepository.remove(task);
  }

  async findByOrganization(organizationId: string, user: User): Promise<Task[]> {
    // Verify user has access to the organization
    const accessibleOrgs = await this.organizationsService.getAccessibleOrganizations(
      user.organizationId,
    );

    if (!accessibleOrgs.includes(organizationId)) {
      throw new ForbiddenException(
        'You do not have access to tasks in this organization',
      );
    }

    return this.taskRepository.find({
      where: { organizationId },
      relations: ['assignee', 'organization'],
    });
  }

  async findByAssignee(assigneeId: string, user: User): Promise<Task[]> {
    const tasks = await this.taskRepository.find({
      where: { assigneeId },
      relations: ['assignee', 'organization'],
    });

    // Filter tasks by accessible organizations
    const accessibleOrgs = await this.organizationsService.getAccessibleOrganizations(
      user.organizationId,
    );

    return tasks.filter((task) => accessibleOrgs.includes(task.organizationId));
  }
}
