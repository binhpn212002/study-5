import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ListResponseDto } from "../../../common/dto/list-response.dto";
import { SortOrder } from "../../../common/dto/page-option.dto";
import { BaseRepository } from "../../../common/repositories/base.repository";
import { User } from "../../../database/entities/user.entity";
import { ListUsersQueryDto, UsersSortField } from "../dto/list-users-query.dto";

@Injectable()
export class UsersRepository extends BaseRepository<User> {
  constructor(
    @InjectRepository(User)
    repository: Repository<User>,
  ) {
    super(repository);
  }

  findByEmail(email: string): Promise<User | null> {
    return this.repository.findOne({
      where: { email },
    });
  }

  findByPhone(phone: string): Promise<User | null> {
    return this.repository.findOne({
      where: { phone },
    });
  }

  findByEmailOrPhone(identifier: string): Promise<User | null> {
    return this.repository.findOne({
      where: [{ email: identifier }, { phone: identifier }],
    });
  }

  findForLogin(email: string) {
    return this.createQueryBuilder("u")
      .addSelect("u.passwordHash")
      .where("u.email = :email", { email })
      .getOne();
  }

  findByIdWithRoles(id: string): Promise<User | null> {
    return this.repository.findOne({
      where: { id },
    });
  }

  async existsUsername(username: string, excludeId?: string): Promise<boolean> {
    const qb = this.createQueryBuilder("u").where("u.email = :username", {
      username,
    });
    if (excludeId) {
      qb.andWhere("u.id != :excludeId", { excludeId });
    }
    return qb.getExists();
  }

  async existsPhone(phone: string, excludeId?: string): Promise<boolean> {
    const qb = this.createQueryBuilder("u").where("u.phone = :phone", {
      phone,
    });
    if (excludeId) {
      qb.andWhere("u.id != :excludeId", { excludeId });
    }
    return qb.getExists();
  }

  async softDeleteById(id: string): Promise<void> {
    await this.repository.softDelete({ id });
  }

  async findManyWithFilters(
    query: ListUsersQueryDto,
  ): Promise<ListResponseDto<User>> {
    query.normalize();
    const qb = this.createQueryBuilder("u");

    if (query.status) {
      qb.andWhere("u.status = :status", { status: query.status });
    }
    if (query.q) {
      qb.andWhere(
        "(LOWER(u.email) LIKE LOWER(:q) OR LOWER(u.phone) LIKE LOWER(:q) OR LOWER(CONCAT(u.firstName, ' ', u.lastName)) LIKE LOWER(:q))",
        { q: `%${query.q}%` },
      );
    }

    const total = await qb.clone().getCount();

    const sortBy = query.sortBy ?? UsersSortField.CREATED_AT;
    const dir = query.sort === SortOrder.DESC ? "DESC" : "ASC";
    const col =
      sortBy === UsersSortField.USERNAME
        ? "u.email"
        : sortBy === UsersSortField.PHONE
          ? "u.phone"
          : "u.createdAt";
    qb.orderBy(col, dir);

    qb.skip(query.skip).take(query.limit);
    const data = await qb.getMany();
    return ListResponseDto.create(data, total, query.page, query.limit);
  }
}
