import { ForbiddenException, Injectable } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { UserDocument } from '../schemas/user.schema';
import { CreateUserDto } from '../dto/create-user.dto';
import { UpdateUserDto } from '../dto/update-user.dto';
import { UserRepository } from '../repositories/user.repository';
import { AuthService } from '../../auth/auth.service';

const PROTECTED_FIELDS = [
  'passwordHash',
  'emailVerificationOtpHash',
  'passwordResetOtpHash',
  'phoneVerificationOtpHash',
  'phoneVerificationPendingPhone',
  'phoneVerifiedAt',
  'emailVerifiedAt',
  'identityStatus',
  'identityVerifiedAt',
  'identityRejectionReason',
  'identityRejectionCount',
  'roles',
  'accountType',
  'status',
  'deletedAt',
] as const;

@Injectable()
export class UserService {
  constructor(
    private readonly repository: UserRepository,
    private readonly auth: AuthService,
  ) {}

  async create(dto: CreateUserDto, authorization?: string) {
    await this.auth.requireAdmin(authorization);
    return this.repository.createOne(await this.normalizePassword(dto.payload ?? (dto as unknown as Record<string, unknown>)));
  }

  async findAll(query: PaginationQueryDto, authorization?: string) {
    await this.auth.requireAdmin(authorization);
    return this.repository.paginate({}, query);
  }

  async findOne(id: string, authorization?: string) {
    const actor = await this.auth.requireUser(authorization);
    const user = await this.repository.findOne({ _id: id });
    if (!user) return user;
    if (this.auth.isAdminUser(actor) || actor._id.toString() === id) {
      return user;
    }
    return {
      _id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      avatar: user.avatar,
      profession: user.profession,
    };
  }

  async update(id: string, dto: UpdateUserDto, authorization?: string) {
    const actor = await this.auth.requireUser(authorization);
    const isAdmin = this.auth.isAdminUser(actor);
    if (!isAdmin && actor._id.toString() !== id) {
      throw new ForbiddenException('You can only update your own account.');
    }
    const raw = await this.normalizePassword(dto.payload ?? (dto as unknown as Record<string, unknown>));
    const sanitized = this.stripProtectedFields(raw as Record<string, unknown>, isAdmin);
    return this.repository.updateOne({ _id: id }, { $set: sanitized });
  }

  async remove(id: string, authorization?: string) {
    await this.auth.requireAdmin(authorization);
    return this.repository.updateOne({ _id: id }, { $set: { deletedAt: new Date() } });
  }

  private stripProtectedFields(data: Record<string, unknown>, isAdmin: boolean) {
    const next = { ...data };
    for (const field of PROTECTED_FIELDS) {
      if (!isAdmin || field === 'passwordHash' || field.endsWith('OtpHash') || field === 'phoneVerificationPendingPhone') {
        delete next[field];
      }
    }
    if (!isAdmin) {
      delete next.roles;
      delete next.accountType;
      delete next.status;
      delete next.emailVerifiedAt;
      delete next.phoneVerifiedAt;
      delete next.identityStatus;
      delete next.identityVerifiedAt;
    }
    return next as Partial<UserDocument>;
  }

  private async normalizePassword(data: Record<string, unknown>) {
    const normalized = { ...data };
    if (typeof normalized.password === 'string') {
      normalized.passwordHash = await bcrypt.hash(normalized.password, 12);
      delete normalized.password;
    }
    return normalized as Partial<UserDocument>;
  }
}
