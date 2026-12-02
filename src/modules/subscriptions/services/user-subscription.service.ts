import { ForbiddenException, Injectable } from '@nestjs/common';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { RawPayloadDto } from '../../../common/dto/raw-payload.dto';
import { AuthService } from '../../auth/auth.service';
import { UserSubscriptionRepository } from '../repositories/user-subscription.repository';

@Injectable()
export class UserSubscriptionService {
  constructor(
    private readonly repository: UserSubscriptionRepository,
    private readonly auth: AuthService,
  ) {}

  async create(dto: RawPayloadDto, authorization?: string) {
    await this.auth.requireAdmin(authorization);
    return this.repository.createOne(dto.payload ?? {});
  }

  async findAll(query: PaginationQueryDto, authorization?: string) {
    const user = await this.auth.requireUser(authorization);
    if (this.auth.isAdminUser(user)) {
      return this.repository.paginate({}, query);
    }
    return this.repository.paginate({ userId: user._id }, query);
  }

  async findOne(id: string, authorization?: string) {
    const user = await this.auth.requireUser(authorization);
    const subscription = await this.repository.findOne({ _id: id });
    if (!subscription) return subscription;
    if (!this.auth.isAdminUser(user) && subscription.userId?.toString() !== user._id.toString()) {
      throw new ForbiddenException('You can only view your own subscription.');
    }
    return subscription;
  }

  async update(id: string, dto: RawPayloadDto, authorization?: string) {
    await this.auth.requireAdmin(authorization);
    return this.repository.updateOne({ _id: id }, { $set: dto.payload ?? {} });
  }

  async remove(id: string, authorization?: string) {
    await this.auth.requireAdmin(authorization);
    return this.repository.deleteOne({ _id: id });
  }
}
