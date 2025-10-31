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
import { UsersService } from './users.service';
import { CreateUserDto, UpdateUserDto, PermissionAction, PermissionResource } from '@task-management/data';
import { RequirePermission } from '@task-management/auth';
import { User } from '../../entities/user.entity';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @RequirePermission(PermissionResource.USER, PermissionAction.CREATE)
  create(@Body() createUserDto: CreateUserDto) {
    return this.usersService.create(createUserDto);
  }

  @Get()
  @RequirePermission(PermissionResource.USER, PermissionAction.READ)
  findAll(@Query('organizationId') organizationId?: string) {
    return this.usersService.findAll(organizationId);
  }

  @Get('me')
  getProfile(@Request() req): User {
    return req.user;
  }

  @Get(':id')
  @RequirePermission(PermissionResource.USER, PermissionAction.READ)
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  @Patch(':id')
  @RequirePermission(PermissionResource.USER, PermissionAction.UPDATE)
  update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
    return this.usersService.update(id, updateUserDto);
  }

  @Delete(':id')
  @RequirePermission(PermissionResource.USER, PermissionAction.DELETE)
  remove(@Param('id') id: string) {
    return this.usersService.remove(id);
  }
}
