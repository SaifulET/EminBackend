import { Injectable, MethodNotAllowedException } from '@nestjs/common';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { RefundDocument } from '../schemas/refund.schema';
import { CreateRefundDto } from '../dto/create-refund.dto';
import { UpdateRefundDto } from '../dto/update-refund.dto';
import { RefundRepository } from '../repositories/refund.repository';
import { AuthService } from '../../auth/auth.service';

@Injectable()
export class RefundService {
  constructor(
    private readonly repository: RefundRepository,
    private readonly auth: AuthService,
  ) {}

  async create(dto: CreateRefundDto, authorization?: string) {
    await this.auth.requireAdmin(authorization);
    return this.repository.createOne(dto.payload ?? (dto as unknown as Partial<RefundDocument>));
  }

  async findAll(query: PaginationQueryDto, authorization?: string) {
    await this.auth.requireAdmin(authorization);
    return this.repository.paginate({}, query);
  }

  async findOne(id: string, authorization?: string) {
    await this.auth.requireAdmin(authorization);
    return this.repository.findOne({ _id: id });
  }

  async update(id: string, dto: UpdateRefundDto, authorization?: string) {
    await this.auth.requireAdmin(authorization);
    return this.repository.updateOne({ _id: id }, { $set: dto.payload ?? dto });
  }

  remove(_id: string): never {
    throw new MethodNotAllowedException('Refund records cannot be deleted.');
  }
}
