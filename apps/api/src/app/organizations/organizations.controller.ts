import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
} from '@nestjs/common';
import { OrganizationsService } from './organizations.service';
import {
  CreateOrganizationDto,
  UpdateOrganizationDto,
  PermissionAction,
  PermissionResource,
} from '@task-management/data';
import { RequirePermission } from '@task-management/auth';

@Controller('organizations')
export class OrganizationsController {
  constructor(private readonly organizationsService: OrganizationsService) {}

  @Post()
  @RequirePermission(PermissionResource.ORGANIZATION, PermissionAction.CREATE)
  create(@Body() createOrganizationDto: CreateOrganizationDto) {
    return this.organizationsService.create(createOrganizationDto);
  }

  @Get()
  @RequirePermission(PermissionResource.ORGANIZATION, PermissionAction.READ)
  findAll() {
    return this.organizationsService.findAll();
  }

  @Get(':id')
  @RequirePermission(PermissionResource.ORGANIZATION, PermissionAction.READ)
  findOne(@Param('id') id: string) {
    return this.organizationsService.findOne(id);
  }

  @Get(':id/hierarchy')
  @RequirePermission(PermissionResource.ORGANIZATION, PermissionAction.READ)
  getHierarchy(@Param('id') id: string) {
    return this.organizationsService.getOrganizationHierarchy(id);
  }

  @Patch(':id')
  @RequirePermission(PermissionResource.ORGANIZATION, PermissionAction.UPDATE)
  update(
    @Param('id') id: string,
    @Body() updateOrganizationDto: UpdateOrganizationDto,
  ) {
    return this.organizationsService.update(id, updateOrganizationDto);
  }

  @Delete(':id')
  @RequirePermission(PermissionResource.ORGANIZATION, PermissionAction.DELETE)
  remove(@Param('id') id: string) {
    return this.organizationsService.remove(id);
  }
}
