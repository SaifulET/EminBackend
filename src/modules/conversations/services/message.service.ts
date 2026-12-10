import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { AuthService } from '../../auth/auth.service';
import { MessageDocument } from '../schemas/message.schema';
import { CreateMessageDto } from '../dto/create-message.dto';
import { UpdateMessageDto } from '../dto/update-message.dto';
import { MessageRepository } from '../repositories/message.repository';
import { ConversationRepository } from '../repositories/conversation.repository';

@Injectable()
export class MessageService {
  constructor(
    private readonly repository: MessageRepository,
    private readonly conversationRepository: ConversationRepository,
    private readonly auth: AuthService,
  ) {}

  async create(dto: CreateMessageDto, authorization?: string) {
    const payload = { ...(dto.payload ?? (dto as unknown as Partial<MessageDocument>)) };
    if (authorization) {
      const user = await this.auth.requireUser(authorization);
      payload.senderId = user._id as Types.ObjectId;
      await this.assertConversationAccess(String(payload.conversationId || ''), user._id.toString(), this.auth.isAdminUser(user));
    }
    const created = await this.repository.createOne(payload);
    if (created.conversationId) {
      await this.conversationRepository.updateOne(
        { _id: created.conversationId },
        {
          $set: {
            lastMessage: {
              text: created.text ?? '',
              senderId: created.senderId,
              createdAt: created.createdAt,
            },
          },
        },
      );
    }
    return created;
  }

  async findAll(query: PaginationQueryDto, conversationId: string | undefined, authorization?: string) {
    const user = await this.auth.requireUser(authorization);
    if (!conversationId) {
      if (!this.auth.isAdminUser(user)) throw new ForbiddenException('conversationId is required.');
      return this.repository.paginate({}, query);
    }
    await this.assertConversationAccess(conversationId, user._id.toString(), this.auth.isAdminUser(user));
    return this.repository.paginate({ conversationId }, query);
  }

  async findOne(id: string, authorization?: string) {
    const message = await this.repository.findOne({ _id: id });
    if (!message) throw new NotFoundException('Message not found.');
    const user = await this.auth.requireUser(authorization);
    await this.assertConversationAccess(String(message.conversationId), user._id.toString(), this.auth.isAdminUser(user));
    return message;
  }

  async update(id: string, dto: UpdateMessageDto, authorization?: string) {
    const message = await this.findOne(id, authorization);
    const user = await this.auth.requireUser(authorization);
    if (!this.auth.isAdminUser(user) && message.senderId?.toString() !== user._id.toString()) {
      throw new ForbiddenException('You can only edit your own messages.');
    }
    const changes = { ...(dto.payload ?? dto) } as Record<string, unknown>;
    delete changes.senderId;
    delete changes.conversationId;
    return this.repository.updateOne({ _id: id }, { $set: changes });
  }

  async remove(id: string, authorization?: string) {
    const message = await this.findOne(id, authorization);
    const user = await this.auth.requireUser(authorization);
    if (!this.auth.isAdminUser(user) && message.senderId?.toString() !== user._id.toString()) {
      throw new ForbiddenException('You can only delete your own messages.');
    }
    return this.repository.deleteOne({ _id: id });
  }

  private async assertConversationAccess(conversationId: string, userId: string, isAdmin: boolean) {
    if (!conversationId || !Types.ObjectId.isValid(conversationId)) {
      throw new ForbiddenException('A valid conversation is required.');
    }
    if (isAdmin) return;
    const conversation = await this.conversationRepository.findOne({ _id: conversationId });
    if (!conversation) throw new NotFoundException('Conversation not found.');
    const allowed = (conversation.participants || []).some((id) => id.toString() === userId);
    if (!allowed) throw new ForbiddenException('Not a conversation participant.');
  }
}
