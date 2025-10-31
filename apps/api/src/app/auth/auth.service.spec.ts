import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { User } from '../../entities/user.entity';
import { Repository } from 'typeorm';
import { getRepositoryToken } from '@nestjs/typeorm';
import { UnauthorizedException } from '@nestjs/common';
import { UserRole } from '@task-management/data';

// Mock bcrypt module
jest.mock('bcrypt');
import * as bcrypt from 'bcrypt';

describe('AuthService', () => {
  let service: AuthService;
  let userRepository: jest.Mocked<Repository<User>>;
  let jwtService: jest.Mocked<JwtService>;

  const mockUser: Partial<User> = {
    id: 'user-1',
    email: 'test@example.com',
    password: '$2b$10$hashedPassword',
    firstName: 'Test',
    lastName: 'User',
    organizationId: 'org-1',
    roles: [{ id: 'role-1', name: UserRole.ADMIN, permissions: [] } as any],
    organization: { id: 'org-1', name: 'Test Org' } as any,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockUserRepository = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOneBy: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  const mockJwtService = {
    sign: jest.fn().mockReturnValue('mock-jwt-token'),
    verify: jest.fn(),
    decode: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: getRepositoryToken(User),
          useValue: mockUserRepository,
        },
        {
          provide: JwtService,
          useValue: mockJwtService,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    userRepository = module.get(getRepositoryToken(User)) as jest.Mocked<Repository<User>>;
    jwtService = module.get(JwtService) as jest.Mocked<JwtService>;

    // Reset mocks
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('validateUser', () => {
    it('should return user data when credentials are valid', async () => {
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      mockUserRepository.findOne.mockResolvedValue(mockUser as User);

      const result = await service.validateUser('test@example.com', 'password');

      expect(result).toBeDefined();
      expect(result?.email).toBe('test@example.com');
      expect(mockUserRepository.findOne).toHaveBeenCalledWith({
        where: { email: 'test@example.com' },
        relations: ['roles', 'organization'],
      });
    });

    it('should return null when user is not found', async () => {
      mockUserRepository.findOne.mockResolvedValue(null);

      const result = await service.validateUser('nonexistent@example.com', 'password');

      expect(result).toBeNull();
    });

    it('should return null when password is invalid', async () => {
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);
      mockUserRepository.findOne.mockResolvedValue(mockUser as User);

      const result = await service.validateUser('test@example.com', 'wrongpassword');

      expect(result).toBeNull();
    });
  });

  describe('login', () => {
    it('should generate JWT token with user data', async () => {
      (bcrypt.compare as jest.Mock).mockResolvedValue(true as never);
      mockUserRepository.findOne.mockResolvedValue(mockUser as User);

      const result = await service.login({
        email: 'test@example.com',
        password: 'password',
      });

      expect(result).toBeDefined();
      expect(result.access_token).toBe('mock-jwt-token');
      expect(result.user.email).toBe('test@example.com');
      expect(jwtService.sign).toHaveBeenCalledWith({
        sub: 'user-1',
        email: 'test@example.com',
        organizationId: 'org-1',
        roles: [UserRole.ADMIN],
      });
    });

    it('should include user roles in the response', async () => {
      (bcrypt.compare as jest.Mock).mockResolvedValue(true as never);
      mockUserRepository.findOne.mockResolvedValue(mockUser as User);

      const result = await service.login({
        email: 'test@example.com',
        password: 'password',
      });

      expect(result.user.roles).toEqual([UserRole.ADMIN]);
    });

    it('should include organizationId in the response', async () => {
      (bcrypt.compare as jest.Mock).mockResolvedValue(true as never);
      mockUserRepository.findOne.mockResolvedValue(mockUser as User);

      const result = await service.login({
        email: 'test@example.com',
        password: 'password',
      });

      expect(result.user.organizationId).toBe('org-1');
    });

    it('should throw UnauthorizedException for invalid credentials', async () => {
      (bcrypt.compare as jest.Mock).mockResolvedValue(false as never);
      mockUserRepository.findOne.mockResolvedValue(mockUser as User);

      await expect(
        service.login({
          email: 'test@example.com',
          password: 'wrongpassword',
        })
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('register', () => {
    it('should create a new user with hashed password', async () => {
      const registerDto = {
        email: 'newuser@example.com',
        password: 'password123',
        firstName: 'New',
        lastName: 'User',
        organizationId: 'org-1',
      };

      mockUserRepository.findOne.mockResolvedValue(null); // No existing user
      (bcrypt.hash as jest.Mock).mockResolvedValue('$2b$10$hashedNewPassword');
      
      const newUser = {
        ...mockUser,
        ...registerDto,
        id: 'new-user-1',
        password: '$2b$10$hashedNewPassword',
        roles: mockUser.roles,
      };
      
      mockUserRepository.create.mockReturnValue(newUser as User);
      mockUserRepository.save.mockResolvedValue(newUser as User);
      
      // Mock findOne to return null first (no existing user), then return saved user with relations
      mockUserRepository.findOne
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(newUser as User);

      const result = await service.register(registerDto);

      expect(result).toBeDefined();
      expect(result.access_token).toBe('mock-jwt-token');
      expect(mockUserRepository.create).toHaveBeenCalled();
      expect(mockUserRepository.save).toHaveBeenCalled();
    });

    it('should hash password before storing', async () => {
      const registerDto = {
        email: 'newuser@example.com',
        password: 'plainPassword',
        firstName: 'New',
        lastName: 'User',
        organizationId: 'org-1',
      };

      const savedUser = { ...mockUser, id: 'new-user-2', roles: mockUser.roles };
      (bcrypt.hash as jest.Mock).mockResolvedValue('$2b$10$hashed');
      
      mockUserRepository.create.mockReturnValue(savedUser as User);
      mockUserRepository.save.mockResolvedValue(savedUser as User);
      mockUserRepository.findOne
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(savedUser as User);

      await service.register(registerDto);

      expect(bcrypt.hash).toHaveBeenCalledWith('plainPassword', 10);
    });

    it('should return JWT token after registration', async () => {
      const registerDto = {
        email: 'newuser@example.com',
        password: 'password123',
        firstName: 'New',
        lastName: 'User',
        organizationId: 'org-1',
      };

      const savedUser = { ...mockUser, id: 'new-user-3', roles: mockUser.roles };
      (bcrypt.hash as jest.Mock).mockResolvedValue('$2b$10$hashed');
      mockUserRepository.create.mockReturnValue(savedUser as User);
      mockUserRepository.save.mockResolvedValue(savedUser as User);
      mockUserRepository.findOne
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(savedUser as User);

      const result = await service.register(registerDto);

      expect(result.access_token).toBeDefined();
      expect(jwtService.sign).toHaveBeenCalled();
    });

    it('should throw error if user already exists', async () => {
      const registerDto = {
        email: 'existing@example.com',
        password: 'password123',
        firstName: 'Existing',
        lastName: 'User',
        organizationId: 'org-1',
      };

      mockUserRepository.findOne.mockResolvedValue(mockUser as User);

      await expect(service.register(registerDto)).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('JWT Token Generation', () => {
    it('should include correct payload in JWT', async () => {
      (bcrypt.compare as jest.Mock).mockResolvedValue(true as never);
      mockUserRepository.findOne.mockResolvedValue(mockUser as User);

      await service.login({
        email: 'test@example.com',
        password: 'password',
      });

      expect(jwtService.sign).toHaveBeenCalledWith({
        sub: 'user-1',
        email: 'test@example.com',
        organizationId: 'org-1',
        roles: [UserRole.ADMIN],
      });
    });

    it('should not include password in JWT payload', async () => {
      (bcrypt.compare as jest.Mock).mockResolvedValue(true as never);
      mockUserRepository.findOne.mockResolvedValue(mockUser as User);

      await service.login({
        email: 'test@example.com',
        password: 'password',
      });

      const signCall = jwtService.sign.mock.calls[0][0];
      expect(signCall).not.toHaveProperty('password');
    });
  });

  describe('Security', () => {
    it('should use bcrypt for password comparison', async () => {
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      mockUserRepository.findOne.mockResolvedValue(mockUser as User);

      await service.validateUser('test@example.com', 'password');

      expect(bcrypt.compare).toHaveBeenCalledWith('password', mockUser.password);
    });

    it('should use bcrypt with salt rounds for hashing', async () => {
      const registerDto = {
        email: 'newuser@example.com',
        password: 'password123',
        firstName: 'New',
        lastName: 'User',
        organizationId: 'org-1',
      };

      const savedUser = { ...mockUser, id: 'new-user-4', roles: mockUser.roles };
      (bcrypt.hash as jest.Mock).mockResolvedValue('$2b$10$hashed');
      mockUserRepository.create.mockReturnValue(savedUser as User);
      mockUserRepository.save.mockResolvedValue(savedUser as User);
      mockUserRepository.findOne
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(savedUser as User);

      await service.register(registerDto);

      expect(bcrypt.hash).toHaveBeenCalledWith('password123', 10);
    });

    it('should not return password in user object', async () => {
      (bcrypt.compare as jest.Mock).mockResolvedValue(true as never);
      mockUserRepository.findOne.mockResolvedValue(mockUser as User);

      const result = await service.login({
        email: 'test@example.com',
        password: 'password',
      });

      expect(result.user).not.toHaveProperty('password');
    });
  });
});
