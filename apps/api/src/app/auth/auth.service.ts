import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { User } from '../../entities/user.entity';
import { LoginDto, RegisterDto, AuthResponseDto } from '@task-management/data';
import { UserRole } from '@task-management/data';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private jwtService: JwtService,
  ) {}

  async validateUser(email: string, password: string): Promise<User | null> {
    try {
      console.log('Validating user:', email);
      
      const user = await this.userRepository.findOne({
        where: { email },
        relations: ['roles', 'organization'],
      });

      console.log('User query result:', {
        found: !!user,
        hasRoles: user?.roles ? true : false,
        rolesCount: user?.roles?.length || 0,
      });

      if (user && (await bcrypt.compare(password, user.password))) {
        return user;
      }

      return null;
    } catch (error) {
      console.error('validateUser error:', error);
      throw error;
    }
  }

  async login(loginDto: LoginDto): Promise<AuthResponseDto> {
    try {
      const user = await this.validateUser(loginDto.email, loginDto.password);

      if (!user) {
        throw new UnauthorizedException('Invalid credentials');
      }

      console.log('User found:', {
        id: user.id,
        email: user.email,
        hasRoles: !!user.roles,
        rolesLength: user.roles?.length || 0,
        roles: user.roles,
      });

      const roles = user.roles ? user.roles.map((role) => role.name) : [];

      const payload = {
        sub: user.id,
        email: user.email,
        organizationId: user.organizationId,
        roles,
      };

      const access_token = this.jwtService.sign(payload);

      return {
        access_token,
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          organizationId: user.organizationId,
          roles: roles as UserRole[],
        },
      };
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  }

  async register(registerDto: RegisterDto): Promise<AuthResponseDto> {
    // Check if user already exists
    const existingUser = await this.userRepository.findOne({
      where: { email: registerDto.email },
    });

    if (existingUser) {
      throw new UnauthorizedException('User with this email already exists');
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(registerDto.password, 10);

    // Create new user with Viewer role by default
    const user = this.userRepository.create({
      email: registerDto.email,
      password: hashedPassword,
      firstName: registerDto.firstName,
      lastName: registerDto.lastName,
      organizationId: registerDto.organizationId,
    });

    await this.userRepository.save(user);

    // Reload user with relations
    const savedUser = await this.userRepository.findOne({
      where: { id: user.id },
      relations: ['roles', 'organization'],
    });

    // Generate JWT token
    const payload = {
      sub: savedUser.id,
      email: savedUser.email,
      organizationId: savedUser.organizationId,
      roles: savedUser.roles.map((role) => role.name),
    };

    const access_token = this.jwtService.sign(payload);

    return {
      access_token,
      user: {
        id: savedUser.id,
        email: savedUser.email,
        firstName: savedUser.firstName,
        lastName: savedUser.lastName,
        organizationId: savedUser.organizationId,
        roles: savedUser.roles.map((role) => role.name as UserRole),
      },
    };
  }

  async findUserById(id: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { id },
      relations: ['roles', 'roles.permissions', 'organization'],
    });
  }
}
