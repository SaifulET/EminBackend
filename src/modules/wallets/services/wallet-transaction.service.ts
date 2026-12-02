import { Injectable, MethodNotAllowedException } from '@nestjs/common';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { CreateWalletTransactionDto } from '../dto/create-wallet-transaction.dto';
import { UpdateWalletTransactionDto } from '../dto/update-wallet-transaction.dto';
import { WalletTransactionRepository } from '../repositories/wallet-transaction.repository';
import { AuthService } from '../../auth/auth.service';

@Injectable()
export class WalletTransactionService {
  constructor(
    private readonly repository: WalletTransactionRepository,
    private readonly auth: AuthService,
  ) {}

  create(_dto: CreateWalletTransactionDto): never {
    throw new MethodNotAllowedException('WalletTransaction records are system-managed.');
  }

  async findAll(query: PaginationQueryDto, authorization?: string) {
    await this.auth.requireAdmin(authorization);
    return this.repository.paginate({}, query);
  }

  async findOne(id: string, authorization?: string) {
    await this.auth.requireAdmin(authorization);
    return this.repository.findOne({ _id: id });
  }

  update(_id: string, _dto: UpdateWalletTransactionDto): never {
    throw new MethodNotAllowedException('WalletTransaction records are append-only.');
  }

  remove(_id: string): never {
    throw new MethodNotAllowedException('WalletTransaction records cannot be deleted.');
  }
}
