import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { TicketPriority, TicketStatus } from '../../../common/enums/domain.enums';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { AuthService } from '../../auth/auth.service';
import { ConversationGateway } from '../../conversations/gateways/conversation.gateway';
import { SupportTicketDocument } from '../schemas/support-ticket.schema';
import { CreateSupportTicketDto } from '../dto/create-support-ticket.dto';
import { OpenHelpTicketDto } from '../dto/open-help-ticket.dto';
import { ReplySupportMessageDto } from '../dto/reply-support-message.dto';
import { UpdateSupportTicketDto } from '../dto/update-support-ticket.dto';
import { SupportTicketRepository } from '../repositories/support-ticket.repository';

const escapeHtml = (value: string) =>
  value.replace(/[&<>"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char] ?? char);

@Injectable()
export class SupportTicketService {
  constructor(
    private readonly repository: SupportTicketRepository,
    private readonly authService: AuthService,
    private readonly gateway: ConversationGateway,
  ) {}

  async create(dto: CreateSupportTicketDto, authorization?: string) {
    await this.authService.requireAdmin(authorization);
    return this.repository.createOne(dto.payload ?? (dto as unknown as Partial<SupportTicketDocument>));
  }

  async findAll(query: PaginationQueryDto, authorization?: string) {
    await this.authService.requireAdmin(authorization);
    return this.repository.paginate({}, query);
  }

  async findMine(authorization?: string) {
    const user = await this.authService.requireUser(authorization);
    return this.repository.findByUser(user._id.toString());
  }

  async findOne(id: string, authorization?: string) {
    const ticket = await this.repository.findOne({ _id: id });
    if (!ticket) throw new NotFoundException('Support ticket not found.');
    const user = await this.authService.requireUser(authorization);
    if (!this.authService.isAdminUser(user) && ticket.userId?.toString() !== user._id.toString()) {
      throw new ForbiddenException('You can only view your own support tickets.');
    }
    return ticket;
  }

  async update(id: string, dto: UpdateSupportTicketDto, authorization?: string) {
    await this.authService.requireAdmin(authorization);
    return this.repository.updateOne({ _id: id }, { $set: dto.payload ?? dto });
  }

  async remove(id: string, authorization?: string) {
    await this.authService.requireAdmin(authorization);
    return this.repository.deleteOne({ _id: id });
  }

  async openHelp(dto: OpenHelpTicketDto, authorization?: string) {
    const signedIn = authorization ? await this.authService.requireUser(authorization).catch(() => null) : null;
    const userId = signedIn?._id.toString() || dto.userId?.trim();
    const email = signedIn?.email || dto.email?.trim().toLowerCase();
    if (!userId && !email) {
      throw new BadRequestException('Sign in, or enter an email address so support can reply.');
    }
    if (userId && !Types.ObjectId.isValid(userId)) {
      throw new BadRequestException('Sign in again before sending a help message.');
    }

    const senderName =
      (signedIn ? [signedIn.firstName, signedIn.lastName].filter(Boolean).join(' ').trim() : '') ||
      dto.name?.trim() ||
      email ||
      'Customer';
    const ticket = await this.repository.createOne({
      ticketNumber: `SUP-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`.toUpperCase(),
      ...(userId ? { userId: new Types.ObjectId(userId) } : {}),
      ...(!userId && email ? { guestEmail: email } : {}),
      subject: dto.subject.trim(),
      category: dto.category?.trim() || 'Help Center',
      priority: TicketPriority.NORMAL,
      status: TicketStatus.OPEN,
      messages: [
        {
          ...(userId ? { senderId: new Types.ObjectId(userId) } : {}),
          senderRole: userId ? 'user' : 'guest',
          senderName,
          message: dto.message.trim(),
          attachments: [],
          createdAt: new Date(),
        },
      ],
    });

    const plain = ticket.toObject();
    this.gateway.publishSupport('supportTicket', plain.userId ? String(plain.userId) : undefined, plain);
    return ticket;
  }

  async reply(id: string, dto: ReplySupportMessageDto, authorization?: string) {
    const existing = await this.repository.findOne({ _id: id });
    if (!existing) throw new NotFoundException('Support ticket not found.');

    const actor = await this.authService.requireUser(authorization);
    const isAdmin = this.authService.isAdminUser(actor);
    const ownerId = existing.userId ? String(existing.userId) : '';
    if (!isAdmin && (!ownerId || actor._id.toString() !== ownerId)) {
      throw new ForbiddenException('This conversation belongs to another account.');
    }

    const senderRole = isAdmin ? 'admin' : 'user';
    const senderName =
      [actor.firstName, actor.lastName].filter(Boolean).join(' ').trim() ||
      (isAdmin ? 'Odaboo Support' : 'Customer');
    const status = isAdmin ? TicketStatus.WAITING_FOR_CUSTOMER : TicketStatus.IN_PROGRESS;
    const updated = await this.repository.appendMessage(
      id,
      {
        senderId: actor._id,
        senderRole,
        senderName,
        message: dto.message.trim(),
        attachments: [],
        createdAt: new Date(),
      },
      status,
    );
    if (!updated) throw new NotFoundException('Support ticket not found.');

    const plain = updated.toObject();
    const last = plain.messages[plain.messages.length - 1];
    this.gateway.publishSupport('supportMessage', plain.userId ? String(plain.userId) : undefined, {
      ticketId: String(plain._id),
      userId: plain.userId ? String(plain.userId) : undefined,
      subject: plain.subject,
      status: plain.status,
      message: last,
    });

    const guestEmail = !plain.userId ? plain.guestEmail : undefined;
    let emailSent = false;
    if (isAdmin && guestEmail) {
      emailSent = await this.emailGuest(guestEmail, plain.ticketNumber, plain.subject, senderName, dto.message.trim());
    }

    return { ticket: updated, emailSent };
  }

  private async emailGuest(to: string, ticketNumber: string, subject: string, senderName: string, message: string) {
    const text = `${senderName} replied to your help request ${ticketNumber}:\n\n${message}`;
    const html = `<p><strong>${escapeHtml(senderName)}</strong> replied to your help request ${escapeHtml(ticketNumber)}.</p><p>${escapeHtml(message).replace(/\n/g, '<br>')}</p>`;
    try {
      await this.authService.sendEmail(to, `Re: ${subject}`, text, html);
      return true;
    } catch {
      return false;
    }
  }
}
