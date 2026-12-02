import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { AuthService } from '../../auth/auth.service';
import { ConversationDocument } from '../schemas/conversation.schema';
import { CreateConversationDto } from '../dto/create-conversation.dto';
import { UpdateConversationDto } from '../dto/update-conversation.dto';
import { ConversationRepository } from '../repositories/conversation.repository';

@Injectable()
export class ConversationService {
  constructor(
    private readonly repository: ConversationRepository,
    private readonly auth: AuthService,
  ) {}

  async create(dto: CreateConversationDto, authorization?: string) {
    const user = await this.auth.requireUser(authorization);
    const payload = { ...(dto.payload ?? (dto as unknown as Partial<ConversationDocument>)) };
    const participants = Array.isArray(payload.participants)
      ? payload.participants.map((id) => new Types.ObjectId(String(id)))
      : [];
    if (!participants.some((id) => id.toString() === user._id.toString())) {
      participants.push(user._id as Types.ObjectId);
    }
    return this.repository.createOne({ ...payload, participants });
  }

  async findAll(query: PaginationQueryDto, authorization?: string) {
    const user = await this.auth.requireUser(authorization);
    if (this.auth.isAdminUser(user)) {
      return this.repository.paginate({}, query);
    }
    return this.repository.paginate({ participants: user._id }, query);
  }

  async findOne(id: string, authorization?: string) {
    const conversation = await this.repository.findOne({ _id: id });
    if (!conversation) throw new NotFoundException('Conversation not found.');
    await this.assertParticipant(conversation, authorization);
    return conversation;
  }

  async update(id: string, dto: UpdateConversationDto, authorization?: string) {
    const conversation = await this.findOne(id, authorization);
    const changes = { ...(dto.payload ?? dto) } as Record<string, unknown>;
    delete changes.participants;
    return this.repository.updateOne({ _id: conversation._id }, { $set: changes });
  }

  async remove(id: string, authorization?: string) {
    await this.auth.requireAdmin(authorization);
    return this.repository.deleteOne({ _id: id });
  }

  private async assertParticipant(conversation: ConversationDocument, authorization?: string) {
    const user = await this.auth.requireUser(authorization);
    if (this.auth.isAdminUser(user)) return user;
    const isParticipant = (conversation.participants || []).some((id) => id.toString() === user._id.toString());
    if (!isParticipant) throw new ForbiddenException('Not a conversation participant.');
    return user;
  }
}
