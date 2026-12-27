import { Injectable } from "@nestjs/common";
import { UserRole, UserStatus } from "../../../common/constants/user.constant";
import { ListResponseDto } from "../../../common/dto/list-response.dto";
import { AuthInvalidCredentialsException } from "../../../common/exceptions/auth.exceptions";
import {
  UserNotFoundException,
  UserPhoneDuplicateException,
  UserUsernameDuplicateException,
} from "../../../common/exceptions/user.exceptions";
import { AuthUser } from "../../../common/interfaces/auth-user.interface";
import * as bcrypt from "bcrypt";
import { BadRequestException } from "@nestjs/common";
import { User } from "../../../database/entities/user.entity";
import { AssignUserRolesDto } from "../dto/assign-user-roles.dto";
import { CreateUserDto } from "../dto/create-user.dto";
import { ListUsersQueryDto } from "../dto/list-users-query.dto";
import { UpdateProfileDto } from "../dto/update-profile.dto";
import { UpdateUserDto } from "../dto/update-user.dto";
import { UserResponseDto } from "../dto/user-response.dto";
import { UsersRepository } from "../repositories/users.repository";

@Injectable()
export class UsersService {
  constructor(private readonly usersRepo: UsersRepository) {}

  async getAuthUser(userId: string): Promise<AuthUser | null> {
    const user = await this.usersRepo.findByIdWithRoles(userId);
    if (!user) {
      return null;
    }
    if (user.status === UserStatus.INACTIVE) {
      throw new AuthInvalidCredentialsException();
    }
    return {
      userId: user.id,
      role: user.role ?? "",
      email: user.email ?? "",
    };
  }

  async authenticate(email: string, password: string) {
    const login = email.trim().toLowerCase();
    const user = await this.usersRepo.findForLogin(
      login === "admin" ? "admin@gmail.com" : login,
    );
    if (
      !user?.passwordHash ||
      user.status !== UserStatus.ACTIVE ||
      Buffer.byteLength(password) > 72 ||
      !(await bcrypt.compare(password, user.passwordHash))
    ) {
      throw new AuthInvalidCredentialsException();
    }
    return user.id;
  }

  async create(dto: CreateUserDto): Promise<UserResponseDto> {
    const username = dto.email.trim().toLowerCase();
    const phone = dto.phone.trim();
    if (await this.usersRepo.existsUsername(username)) {
      throw new UserUsernameDuplicateException();
    }
    if (await this.usersRepo.existsPhone(phone)) {
      throw new UserPhoneDuplicateException();
    }

    if (Buffer.byteLength(dto.password) > 72)
      throw new BadRequestException("Mật khẩu tối đa 72 byte");
    const passwordHash = await bcrypt.hash(dto.password, 12);
    const user = this.usersRepo.create({
      phone,
      passwordHash,
      role: UserRole.USER,
      email: username,
      firstName: dto.firstName ?? null,
      lastName: dto.lastName ?? null,
      status: UserStatus.ACTIVE,
      avatarUrl: null,
      dob: null,
    });

    await this.usersRepo.save(user);

    const full = await this.usersRepo.findByIdWithRoles(user.id);
    return UserResponseDto.fromEntity(full!);
  }

  async findOne(id: string): Promise<UserResponseDto> {
    const user = await this.usersRepo.findByIdWithRoles(id);
    if (!user) {
      throw new UserNotFoundException();
    }
    return UserResponseDto.fromEntity(user);
  }

  async list(
    query: ListUsersQueryDto,
  ): Promise<ListResponseDto<UserResponseDto>> {
    query.normalize();
    const res = await this.usersRepo.findManyWithFilters(query);
    const data = res.data.map((u) => UserResponseDto.fromEntity(u));
    return ListResponseDto.create(data, res.total, res.page, res.limit);
  }

  async updateProfile(
    userId: string,
    dto: UpdateProfileDto,
  ): Promise<UserResponseDto> {
    const user = await this.usersRepo.findById(userId);
    if (!user) {
      throw new UserNotFoundException();
    }
    if (dto.firstName !== undefined) user.firstName = dto.firstName;
    if (dto.lastName !== undefined) user.lastName = dto.lastName;
    if (dto.avatarUrl !== undefined) user.avatarUrl = dto.avatarUrl;
    if (dto.dob !== undefined) user.dob = dto.dob;
    await this.usersRepo.save(user);
    const full = await this.usersRepo.findByIdWithRoles(user.id);
    return UserResponseDto.fromEntity(full!);
  }

  async updateUser(id: string, dto: UpdateUserDto): Promise<UserResponseDto> {
    const user = await this.usersRepo.findById(id);
    if (!user) {
      throw new UserNotFoundException();
    }
    if (dto.email !== undefined) user.email = dto.email.toLowerCase();
    if (dto.firstName !== undefined) user.firstName = dto.firstName;
    if (dto.lastName !== undefined) user.lastName = dto.lastName;
    if (dto.status !== undefined) user.status = dto.status;
    await this.usersRepo.save(user);
    const full = await this.usersRepo.findByIdWithRoles(user.id);
    return UserResponseDto.fromEntity(full!);
  }

  async assignRoles(
    id: string,
    dto: AssignUserRolesDto,
  ): Promise<UserResponseDto> {
    const user = await this.usersRepo.findById(id);
    if (!user) {
      throw new UserNotFoundException();
    }
    user.role = dto.role as UserRole;
    await this.usersRepo.save(user);
    return UserResponseDto.fromEntity(user);
  }
}
