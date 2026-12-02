import { Injectable } from '@nestjs/common';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { RoleDocument } from '../schemas/role.schema';
import { CreateRoleDto } from '../dto/create-role.dto';
import { UpdateRoleDto } from '../dto/update-role.dto';
import { RoleRepository } from '../repositories/role.repository';
import { AuthService } from '../../auth/auth.service';

@Injectable()
export class RoleService {
  constructor(
    private readonly repository: RoleRepository,
    private readonly auth: AuthService,
  ) {}

  async create(dto: CreateRoleDto, authorization?: string) {
    await this.auth.requireAdmin(authorization);
    return this.repository.createOne(dto.payload ?? (dto as unknown as Partial<RoleDocument>));
  }

  async findAll(query: PaginationQueryDto, authorization?: string) {
    await this.auth.requireAdmin(authorization);
    return this.repository.paginate({}, query);
  }

  async findOne(id: string, authorization?: string) {
    await this.auth.requireAdmin(authorization);
    return this.repository.findOne({ _id: id });
  }

  async update(id: string, dto: UpdateRoleDto, authorization?: string) {
    await this.auth.requireAdmin(authorization);
    return this.repository.updateOne({ _id: id }, { $set: dto.payload ?? dto });
  }

  async remove(id: string, authorization?: string) {
    await this.auth.requireAdmin(authorization);
    return this.repository.deleteOne({ _id: id });
  }
}
