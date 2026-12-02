import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { AuthService } from '../../auth/auth.service';
import { ConversationRepository } from '../repositories/conversation.repository';
import { MessageService } from '../services/message.service';

type SendMessagePayload = {
  conversationId?: string;
  text?: string;
};

type CallSignalPayload = {
  type?: string;
  conversationId?: string;
  toUserId?: string;
  kind?: string;
  sdp?: unknown;
  candidate?: unknown;
};

@WebSocketGateway({
  cors: {
    origin: process.env.CORS_ORIGIN?.split(',').map((origin) => origin.trim()) ?? true,
    credentials: true,
  },
})
export class ConversationGateway implements OnGatewayConnection {
  @WebSocketServer()
  server: Server;

  constructor(
    private readonly messageService: MessageService,
    private readonly auth: AuthService,
    private readonly conversations: ConversationRepository,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const user = await this.auth.requireUser(this.authHeader(client));
      client.data.userId = user._id.toString();
      client.data.isAdmin = this.auth.isAdminUser(user);
    } catch {
      client.disconnect(true);
    }
  }

  @SubscribeMessage('joinSupportDesk')
  joinSupportDesk(@ConnectedSocket() client: Socket) {
    if (!client.data?.isAdmin) return { ok: false, message: 'Administrator access is required.' };
    client.join('support:desk');
    return { ok: true };
  }

  publishSupport(event: 'supportTicket' | 'supportMessage', userId: string | undefined, payload: unknown) {
    if (!this.server) return;
    this.server.to('support:desk').emit(event, payload);
    if (userId) this.server.to(this.userRoom(userId)).emit(event, payload);
  }

  @SubscribeMessage('joinUser')
  joinUser(@ConnectedSocket() client: Socket) {
    const userId = String(client.data?.userId || '');
    if (!userId) return { ok: false, message: 'Authentication required.' };
    client.join(this.userRoom(userId));
    return { ok: true, userId };
  }

  @SubscribeMessage('callSignal')
  callSignal(@MessageBody() payload: CallSignalPayload, @ConnectedSocket() client: Socket) {
    const fromUserId = String(client.data?.userId || '');
    const toUserId = payload?.toUserId?.trim();
    const conversationId = payload?.conversationId?.trim();
    const type = payload?.type?.trim();
    if (!fromUserId || !toUserId || !conversationId || !type) {
      return { ok: false, message: 'A call signal needs a sender, recipient, conversation, and type.' };
    }
    this.server.to(this.userRoom(toUserId)).emit('callSignal', {
      type,
      conversationId,
      fromUserId,
      toUserId,
      kind: payload.kind,
      sdp: payload.sdp,
      candidate: payload.candidate,
    });
    return { ok: true };
  }

  @SubscribeMessage('joinConversation')
  async joinConversation(
    @MessageBody() payload: { conversationId?: string },
    @ConnectedSocket() client: Socket,
  ) {
    const userId = String(client.data?.userId || '');
    const conversationId = payload?.conversationId?.trim();
    if (!userId || !conversationId) return { ok: false, message: 'conversationId is required' };
    const allowed = client.data?.isAdmin || (await this.isParticipant(conversationId, userId));
    if (!allowed) return { ok: false, message: 'Not a conversation participant.' };
    client.join(this.roomName(conversationId));
    return { ok: true, conversationId };
  }

  @SubscribeMessage('sendMessage')
  async sendMessage(@MessageBody() payload: SendMessagePayload, @ConnectedSocket() client: Socket) {
    const conversationId = payload?.conversationId?.trim();
    const senderId = String(client.data?.userId || '');
    const text = payload?.text?.trim();
    if (!conversationId || !senderId || !text) {
      return { ok: false, message: 'conversationId and text are required' };
    }
    const allowed = client.data?.isAdmin || (await this.isParticipant(conversationId, senderId));
    if (!allowed) return { ok: false, message: 'Not a conversation participant.' };

    const message = await this.messageService.create({
      payload: {
        conversationId,
        senderId,
        text: text.slice(0, 2000),
        attachments: [],
      },
    });

    this.server.to(this.roomName(conversationId)).emit('messageCreated', message);
    return { ok: true, message };
  }

  private async isParticipant(conversationId: string, userId: string) {
    const conversation = await this.conversations.findOne({ _id: conversationId });
    if (!conversation) return false;
    return (conversation.participants || []).some((id) => id.toString() === userId);
  }

  private authHeader(client: Socket) {
    const authToken = client.handshake.auth?.token;
    if (typeof authToken === 'string' && authToken.trim()) {
      return authToken.startsWith('Bearer ') ? authToken : `Bearer ${authToken}`;
    }
    const header = client.handshake.headers?.authorization;
    return typeof header === 'string' ? header : undefined;
  }

  private roomName(conversationId: string) {
    return `conversation:${conversationId}`;
  }

  private userRoom(userId: string) {
    return `user:${userId}`;
  }
}
