import { Injectable, MethodNotAllowedException } from '@nestjs/common';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { PaymentDocument } from '../schemas/payment.schema';
import { CreatePaymentDto } from '../dto/create-payment.dto';
import { UpdatePaymentDto } from '../dto/update-payment.dto';
import { PaymentRepository } from '../repositories/payment.repository';
import { AuthService } from '../../auth/auth.service';

@Injectable()
export class PaymentService {
  constructor(
    private readonly repository: PaymentRepository,
    private readonly auth: AuthService,
  ) {}

  async create(dto: CreatePaymentDto, authorization?: string) {
    await this.auth.requireAdmin(authorization);
    return this.repository.createOne(dto.payload ?? (dto as unknown as Partial<PaymentDocument>));
  }

  async findAll(query: PaginationQueryDto, authorization?: string) {
    await this.auth.requireAdmin(authorization);
    return this.repository.paginate({}, query);
  }

  async findOne(id: string, authorization?: string) {
    await this.auth.requireAdmin(authorization);
    return this.repository.findOne({ _id: id });
  }

  async update(id: string, dto: UpdatePaymentDto, authorization?: string) {
    await this.auth.requireAdmin(authorization);
    return this.repository.updateOne({ _id: id }, { $set: dto.payload ?? dto });
  }

  remove(_id: string): never {
    throw new MethodNotAllowedException('Payment records cannot be deleted.');
  }
}
