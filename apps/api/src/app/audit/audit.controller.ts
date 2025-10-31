import { Controller, Get, Query, Param } from '@nestjs/common';
import { AuditService } from './audit.service';
import { PermissionAction, PermissionResource } from '@task-management/data';
import { RequirePermission } from '@task-management/auth';

@Controller('audit-log')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  @RequirePermission(PermissionResource.AUDIT_LOG, PermissionAction.READ)
  findAll(
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
    @Query('userId') userId?: string,
    @Query('resource') resource?: string,
    @Query('action') action?: string,
  ) {
    return this.auditService.findAll(
      limit ? parseInt(limit, 10) : 100,
      offset ? parseInt(offset, 10) : 0,
      userId,
      resource,
      action,
    );
  }

  @Get('user/:userId')
  @RequirePermission(PermissionResource.AUDIT_LOG, PermissionAction.READ)
  findByUser(@Param('userId') userId: string, @Query('limit') limit?: string) {
    return this.auditService.findByUser(
      userId,
      limit ? parseInt(limit, 10) : 100,
    );
  }

  @Get('resource/:resource')
  @RequirePermission(PermissionResource.AUDIT_LOG, PermissionAction.READ)
  findByResource(
    @Param('resource') resource: string,
    @Query('resourceId') resourceId?: string,
    @Query('limit') limit?: string,
  ) {
    return this.auditService.findByResource(
      resource,
      resourceId,
      limit ? parseInt(limit, 10) : 100,
    );
  }

  @Get('stats')
  @RequirePermission(PermissionResource.AUDIT_LOG, PermissionAction.READ)
  getStats(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.auditService.getStats(
      startDate ? new Date(startDate) : undefined,
      endDate ? new Date(endDate) : undefined,
    );
  }
}
