import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog } from '../../entities/audit-log.entity';
import { AuditLogDto } from '@task-management/data';
import { User } from '../../entities/user.entity';

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditLog)
    private auditLogRepository: Repository<AuditLog>,
  ) {}

  async log(auditLogDto: AuditLogDto): Promise<void> {
    const auditLog = this.auditLogRepository.create(auditLogDto);
    await this.auditLogRepository.save(auditLog);
  }

  async logAction(
    user: User,
    action: string,
    resource: string,
    resourceId?: string,
    details?: string,
    success: boolean = true,
  ): Promise<void> {
    await this.log({
      userId: user.id,
      action,
      resource,
      resourceId,
      details,
      success,
    });
  }

  async findAll(
    limit: number = 100,
    offset: number = 0,
    userId?: string,
    resource?: string,
    action?: string,
  ): Promise<{ logs: AuditLog[]; total: number }> {
    const query = this.auditLogRepository
      .createQueryBuilder('audit')
      .leftJoinAndSelect('audit.user', 'user')
      .orderBy('audit.timestamp', 'DESC')
      .take(limit)
      .skip(offset);

    if (userId) {
      query.andWhere('audit.userId = :userId', { userId });
    }

    if (resource) {
      query.andWhere('audit.resource = :resource', { resource });
    }

    if (action) {
      query.andWhere('audit.action = :action', { action });
    }

    const [logs, total] = await query.getManyAndCount();

    return { logs, total };
  }

  async findByUser(userId: string, limit: number = 100): Promise<AuditLog[]> {
    return this.auditLogRepository.find({
      where: { userId },
      relations: ['user'],
      order: { timestamp: 'DESC' },
      take: limit,
    });
  }

  async findByResource(
    resource: string,
    resourceId?: string,
    limit: number = 100,
  ): Promise<AuditLog[]> {
    const query = this.auditLogRepository
      .createQueryBuilder('audit')
      .leftJoinAndSelect('audit.user', 'user')
      .where('audit.resource = :resource', { resource })
      .orderBy('audit.timestamp', 'DESC')
      .take(limit);

    if (resourceId) {
      query.andWhere('audit.resourceId = :resourceId', { resourceId });
    }

    return query.getMany();
  }

  async getStats(startDate?: Date, endDate?: Date): Promise<{
    totalActions: number;
    successfulActions: number;
    failedActions: number;
    actionsByResource: Record<string, number>;
    actionsByUser: Record<string, number>;
  }> {
    const query = this.auditLogRepository.createQueryBuilder('audit');

    if (startDate) {
      query.andWhere('audit.timestamp >= :startDate', { startDate });
    }

    if (endDate) {
      query.andWhere('audit.timestamp <= :endDate', { endDate });
    }

    const logs = await query.getMany();

    const stats = {
      totalActions: logs.length,
      successfulActions: logs.filter((log) => log.success).length,
      failedActions: logs.filter((log) => !log.success).length,
      actionsByResource: {} as Record<string, number>,
      actionsByUser: {} as Record<string, number>,
    };

    // Count actions by resource
    logs.forEach((log) => {
      stats.actionsByResource[log.resource] =
        (stats.actionsByResource[log.resource] || 0) + 1;
      stats.actionsByUser[log.userId] =
        (stats.actionsByUser[log.userId] || 0) + 1;
    });

    return stats;
  }
}
