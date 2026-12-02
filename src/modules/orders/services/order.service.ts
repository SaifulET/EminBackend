import { ForbiddenException, Injectable, MethodNotAllowedException, NotFoundException } from '@nestjs/common';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { OrderDocument } from '../schemas/order.schema';
import { CreateOrderDto } from '../dto/create-order.dto';
import { UpdateOrderDto } from '../dto/update-order.dto';
import { OrderRepository } from '../repositories/order.repository';
import { AuthService } from '../../auth/auth.service';

const ALLOWED_ORDER_STATUS = new Set(['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'COMPLETED', 'CANCELLED']);

@Injectable()
export class OrderService {
  constructor(
    private readonly repository: OrderRepository,
    private readonly auth: AuthService,
  ) {}

  async create(dto: CreateOrderDto, authorization?: string) {
    const buyer = await this.auth.requireVerifiedBuyer(authorization);
    const payload = { ...(dto.payload ?? (dto as unknown as Partial<OrderDocument>)) } as Partial<OrderDocument>;
    return this.repository.createOne({ ...payload, buyerId: buyer._id } as Partial<OrderDocument>);
  }

  async findAll(query: PaginationQueryDto, authorization?: string) {
    const user = await this.auth.requireUser(authorization);
    if (this.auth.isAdminUser(user)) {
      return this.repository.paginate({}, query);
    }
    return this.repository.paginate({ buyerId: user._id }, query);
  }

  async findOne(id: string, authorization?: string) {
    const order = await this.repository.findOne({ _id: id });
    if (!order) throw new NotFoundException('Order not found.');
    const user = await this.auth.requireUser(authorization);
    if (!this.auth.isAdminUser(user) && order.buyerId?.toString() !== user._id.toString()) {
      throw new ForbiddenException('You can only view your own orders.');
    }
    return order;
  }

  async update(id: string, dto: UpdateOrderDto, authorization?: string) {
    await this.auth.requireAdmin(authorization);
    const changes = { ...((dto.payload ?? dto) as Record<string, unknown>) };
    if (typeof changes.orderStatus === 'string') {
      const status = String(changes.orderStatus).toUpperCase();
      if (!ALLOWED_ORDER_STATUS.has(status)) {
        throw new ForbiddenException('Invalid order status.');
      }
      changes.orderStatus = status;
    }
    delete changes.buyerId;
    delete changes.amounts;
    delete changes.paymentStatus;
    return this.repository.updateOne({ _id: id }, { $set: changes });
  }

  remove(_id: string): never {
    throw new MethodNotAllowedException('Order records cannot be deleted.');
  }
}
