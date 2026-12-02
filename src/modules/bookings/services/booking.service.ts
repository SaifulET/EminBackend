import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { RawPayloadDto } from '../../../common/dto/raw-payload.dto';
import { AuthService } from '../../auth/auth.service';
import { ServiceListing, ServiceListingDocument } from '../../services/schemas/service-listing.schema';
import { BookingDocument } from '../schemas/booking.schema';
import { BookingRepository } from '../repositories/booking.repository';

/** Fields the booking form sends that have no column of their own; they are kept in `metadata`. */
const METADATA_FIELDS = ['notes', 'timeSlot', 'details'];
const ALLOWED_STATUS = new Set(['pending', 'confirmed', 'cancelled', 'completed']);

@Injectable()
export class BookingService {
  constructor(
    private readonly repository: BookingRepository,
    private readonly auth: AuthService,
    @InjectModel(ServiceListing.name) private readonly services: Model<ServiceListingDocument>,
  ) {}

  async create(dto: RawPayloadDto, authorization?: string) {
    const payload = { ...(dto.payload ?? {}) };
    const metadata: Record<string, unknown> = { ...((payload.metadata as Record<string, unknown>) ?? {}) };
    METADATA_FIELDS.forEach((field) => {
      if (payload[field] !== undefined && payload[field] !== '') metadata[field] = payload[field];
      delete payload[field];
    });

    const customer = await this.auth.requireUser(authorization);
    payload.customerId = customer._id as Types.ObjectId;
    payload.customerEmail = customer.email;

    return this.repository.createOne({ ...payload, metadata });
  }

  async findAll(query: PaginationQueryDto, authorization?: string) {
    await this.auth.requireAdmin(authorization);
    return this.repository.paginate({}, query);
  }

  async findMine(query: PaginationQueryDto, authorization?: string) {
    const user = await this.auth.requireUser(authorization);
    return this.repository.paginate({ customerId: user._id }, query);
  }

  async findForProvider(query: PaginationQueryDto, authorization?: string) {
    const user = await this.auth.requireUser(authorization);
    const owned = await this.services.find({ providerUserId: user._id }).select('_id').lean().exec();
    const serviceIds = owned.map((item) => item._id);
    if (!serviceIds.length) {
      return { items: [], meta: { page: Number(query.page) || 1, limit: Number(query.limit) || 20, total: 0, pages: 0 } };
    }
    return this.repository.paginate({ serviceId: { $in: serviceIds } }, query);
  }

  async findOne(id: string, authorization?: string) {
    const booking = await this.repository.findOne({ _id: id });
    if (!booking) throw new NotFoundException('Booking not found.');
    await this.assertCanAccess(booking, authorization);
    return booking;
  }

  async update(id: string, dto: RawPayloadDto, authorization?: string) {
    const existing = await this.repository.findOne({ _id: id });
    if (!existing) throw new NotFoundException('Booking not found.');
    const actor = await this.assertCanAccess(existing, authorization);
    const isAdmin = this.auth.isAdminUser(actor);
    const actorId = actor._id.toString();
    const isCustomer = existing.customerId?.toString() === actorId;

    const incoming = { ...(dto.payload ?? {}) };
    const changes: Record<string, unknown> = {};
    const nextMetadata: Record<string, unknown> = {
      ...((existing.metadata as Record<string, unknown>) ?? {}),
    };
    let metadataTouched = false;

    if (typeof incoming.status === 'string') {
      const status = incoming.status.toLowerCase();
      if (!ALLOWED_STATUS.has(status)) {
        throw new ForbiddenException('Invalid booking status.');
      }
      changes.status = status;
    }

    // Provider counter-offer
    if (incoming.counterOffer !== undefined && (!isCustomer || isAdmin)) {
      const rawText =
        typeof incoming.counterOffer === 'string'
          ? incoming.counterOffer.trim()
          : typeof incoming.counterOffer === 'object' && incoming.counterOffer !== null
            ? String((incoming.counterOffer as Record<string, unknown>).text || '').trim()
            : '';
      if (rawText) {
        nextMetadata.counterOffer = {
          text: rawText,
          status: 'PENDING',
          proposedBy: actorId,
          proposedAt: new Date().toISOString(),
        };
        metadataTouched = true;
      }
    }

    // Customer accepts or declines the provider's counter-offer
    if (typeof incoming.counterOfferDecision === 'string' && (isCustomer || isAdmin)) {
      const decision = incoming.counterOfferDecision.toUpperCase();
      if (decision === 'ACCEPTED' || decision === 'REJECTED') {
        const currentOffer =
          nextMetadata.counterOffer && typeof nextMetadata.counterOffer === 'object'
            ? (nextMetadata.counterOffer as Record<string, unknown>)
            : null;
        if (currentOffer) {
          nextMetadata.counterOffer = {
            ...currentOffer,
            status: decision,
            decidedAt: new Date().toISOString(),
          };
          metadataTouched = true;
          changes.status = decision === 'ACCEPTED' ? 'confirmed' : 'cancelled';
        }
      }
    }

    if (metadataTouched) {
      changes.metadata = nextMetadata;
    }

    if (isAdmin) {
      for (const [key, value] of Object.entries(incoming)) {
        if (['status', 'counterOffer', 'counterOfferDecision', 'customerId', 'providerId', 'amount', 'currency'].includes(key)) continue;
        changes[key] = value;
      }
    }

    return this.repository.updateOne({ _id: id }, { $set: changes });
  }

  async remove(id: string, authorization?: string) {
    await this.auth.requireAdmin(authorization);
    return this.repository.deleteOne({ _id: id });
  }

  private async assertCanAccess(booking: BookingDocument, authorization?: string) {
    const user = await this.auth.requireUser(authorization);
    if (this.auth.isAdminUser(user)) return user;
    const userId = user._id.toString();
    if (booking.customerId?.toString() === userId) return user;
    if (booking.serviceId) {
      const service = await this.services.findById(booking.serviceId).select('providerUserId').lean().exec();
      if (service?.providerUserId?.toString() === userId) return user;
    }
    throw new ForbiddenException('You do not have access to this booking.');
  }
}
