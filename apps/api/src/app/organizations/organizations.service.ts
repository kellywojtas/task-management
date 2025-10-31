import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Organization } from '../../entities/organization.entity';
import { CreateOrganizationDto, UpdateOrganizationDto } from '@task-management/data';

@Injectable()
export class OrganizationsService {
  constructor(
    @InjectRepository(Organization)
    private organizationRepository: Repository<Organization>,
  ) {}

  async create(createOrgDto: CreateOrganizationDto): Promise<Organization> {
    // Validate parent organization exists if provided
    if (createOrgDto.parentOrganizationId) {
      const parentOrg = await this.organizationRepository.findOne({
        where: { id: createOrgDto.parentOrganizationId },
      });

      if (!parentOrg) {
        throw new BadRequestException('Parent organization not found');
      }

      // Check if parent already has a parent (enforce 2-level hierarchy)
      if (parentOrg.parentOrganizationId) {
        throw new BadRequestException(
          'Cannot create organization: Maximum 2-level hierarchy allowed',
        );
      }
    }

    const organization = this.organizationRepository.create(createOrgDto);
    return this.organizationRepository.save(organization);
  }

  async findAll(): Promise<Organization[]> {
    return this.organizationRepository.find({
      relations: ['parentOrganization', 'childOrganizations', 'users'],
    });
  }

  async findOne(id: string): Promise<Organization> {
    const organization = await this.organizationRepository.findOne({
      where: { id },
      relations: ['parentOrganization', 'childOrganizations', 'users', 'tasks'],
    });

    if (!organization) {
      throw new NotFoundException(`Organization with ID ${id} not found`);
    }

    return organization;
  }

  async update(id: string, updateOrgDto: UpdateOrganizationDto): Promise<Organization> {
    const organization = await this.findOne(id);

    // Validate parent organization if being updated
    if (updateOrgDto.parentOrganizationId !== undefined) {
      if (updateOrgDto.parentOrganizationId) {
        const parentOrg = await this.organizationRepository.findOne({
          where: { id: updateOrgDto.parentOrganizationId },
        });

        if (!parentOrg) {
          throw new BadRequestException('Parent organization not found');
        }

        // Check if parent already has a parent (enforce 2-level hierarchy)
        if (parentOrg.parentOrganizationId) {
          throw new BadRequestException(
            'Cannot update organization: Maximum 2-level hierarchy allowed',
          );
        }

        // Check if this organization has children (can't become child if it has children)
        if (organization.childOrganizations && organization.childOrganizations.length > 0) {
          throw new BadRequestException(
            'Cannot set parent: Organization has child organizations',
          );
        }
      }

      organization.parentOrganizationId = updateOrgDto.parentOrganizationId;
    }

    if (updateOrgDto.name) {
      organization.name = updateOrgDto.name;
    }

    return this.organizationRepository.save(organization);
  }

  async remove(id: string): Promise<void> {
    const organization = await this.findOne(id);

    // Check if organization has users
    if (organization.users && organization.users.length > 0) {
      throw new BadRequestException(
        'Cannot delete organization with existing users',
      );
    }

    // Check if organization has child organizations
    if (organization.childOrganizations && organization.childOrganizations.length > 0) {
      throw new BadRequestException(
        'Cannot delete organization with child organizations',
      );
    }

    await this.organizationRepository.remove(organization);
  }

  async getOrganizationHierarchy(id: string): Promise<Organization> {
    const organization = await this.findOne(id);

    // If organization has a parent, return the parent with all children
    if (organization.parentOrganizationId) {
      return this.findOne(organization.parentOrganizationId);
    }

    // Otherwise, this is the parent, return it
    return organization;
  }

  async getAccessibleOrganizations(organizationId: string): Promise<string[]> {
    const organization = await this.findOne(organizationId);
    const accessibleOrgIds = [organizationId];

    // If this is a parent organization, add all child organization IDs
    if (organization.childOrganizations && organization.childOrganizations.length > 0) {
      accessibleOrgIds.push(
        ...organization.childOrganizations.map((child) => child.id),
      );
    }

    // If this is a child organization, add the parent organization ID
    if (organization.parentOrganizationId) {
      accessibleOrgIds.push(organization.parentOrganizationId);
    }

    return accessibleOrgIds;
  }
}
