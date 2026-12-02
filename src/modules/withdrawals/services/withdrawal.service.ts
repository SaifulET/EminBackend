import { Injectable, MethodNotAllowedException } from '@nestjs/common';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { WithdrawalDocument } from '../schemas/withdrawal.schema';
import { CreateWithdrawalDto } from '../dto/create-withdrawal.dto';
import { UpdateWithdrawalDto } from '../dto/update-withdrawal.dto';
import { WithdrawalRepository } from '../repositories/withdrawal.repository';
import { AuthService } from '../../auth/auth.service';

@Injectable()
export class WithdrawalService {
  constructor(
    private readonly repository: WithdrawalRepository,
    private readonly auth: AuthService,
  ) {}

  async create(dto: CreateWithdrawalDto, authorization?: string) {
    await this.auth.requireAdmin(authorization);
    return this.repository.createOne(dto.payload ?? (dto as unknown as Partial<WithdrawalDocument>));
  }

  async findAll(query: PaginationQueryDto, authorization?: string) {
    await this.auth.requireAdmin(authorization);
    return this.repository.paginate({}, query);
  }

  async findOne(id: string, authorization?: string) {
    await this.auth.requireAdmin(authorization);
    return this.repository.findOne({ _id: id });
  }

  async update(id: string, dto: UpdateWithdrawalDto, authorization?: string) {
    await this.auth.requireAdmin(authorization);
    return this.repository.updateOne({ _id: id }, { $set: dto.payload ?? dto });
  }

  remove(_id: string): never {
    throw new MethodNotAllowedException('Withdrawal records cannot be deleted.');
  }
}
