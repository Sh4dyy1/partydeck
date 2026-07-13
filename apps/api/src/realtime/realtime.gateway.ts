import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { SyncAction } from '@partydeck/database';
import { PrismaService } from '../prisma/prisma.service';

interface AuthedSocket extends Socket {
  userId?: string;
}

/**
 * Single gateway for a party's realtime surface: presence, host-authoritative
 * playback sync, and chat. Rooms are keyed `party:{code}`.
 */
@WebSocketGateway({ namespace: '/party', cors: { origin: true, credentials: true } })
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server!: Server;
  private readonly log = new Logger(RealtimeGateway.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  // ── Connection lifecycle ──
  async handleConnection(client: AuthedSocket) {
    try {
      const token =
        client.handshake.auth?.token ??
        this.cookie(client.handshake.headers.cookie, 'pd_access');
      const payload = await this.jwt.verifyAsync(token, {
        secret: this.config.get('jwt.accessSecret'),
      });
      client.userId = payload.sub;
      await this.prisma.user.update({ where: { id: payload.sub }, data: { isOnline: true } });
    } catch {
      client.emit('error', { message: 'Unauthorized socket' });
      client.disconnect(true);
    }
  }

  async handleDisconnect(client: AuthedSocket) {
    if (!client.userId) return;
    await this.prisma.user.update({
      where: { id: client.userId },
      data: { isOnline: false, lastSeenAt: new Date() },
    });
  }

  // ── Rooms ──
  @SubscribeMessage('party:join')
  async onJoin(@ConnectedSocket() client: AuthedSocket, @MessageBody() { code }: { code: string }) {
    const room = this.room(code);
    await client.join(room);
    const state = await this.prisma.party.findUnique({
      where: { code },
      select: { playbackAt: true, isPlaying: true, isSynced: true, lastSyncAt: true },
    });
    client.emit('party:state', state);
    client.to(room).emit('presence:join', { userId: client.userId });
  }

  @SubscribeMessage('party:leave')
  async onLeave(@ConnectedSocket() client: AuthedSocket, @MessageBody() { code }: { code: string }) {
    await client.leave(this.room(code));
    client.to(this.room(code)).emit('presence:leave', { userId: client.userId });
  }

  // ── Host-authoritative sync ──
  @SubscribeMessage('sync:action')
  async onSync(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() body: { code: string; action: SyncAction; position: number },
  ) {
    if (!(await this.isHostOrMod(client.userId, body.code))) return;

    const isPlaying = body.action === SyncAction.PLAY || body.action === SyncAction.SEEK;
    await this.prisma.party.update({
      where: { code: body.code },
      data: { playbackAt: body.position, isPlaying, lastSyncAt: new Date() },
    });
    await this.prisma.syncEvent.create({
      data: {
        party: { connect: { code: body.code } },
        action: body.action,
        position: body.position,
        issuedBy: client.userId!,
      },
    });

    // Broadcast with server timestamp so clients can latency-compensate.
    this.server.to(this.room(body.code)).emit('sync:apply', {
      action: body.action,
      position: body.position,
      serverTime: Date.now(),
    });
  }

  // ── Chat ──
  @SubscribeMessage('chat:send')
  async onChat(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() body: { code: string; content: string; replyToId?: string },
  ) {
    if (!client.userId || !body.content?.trim()) return;
    const party = await this.prisma.party.findUnique({ where: { code: body.code }, select: { id: true } });
    if (!party) return;

    const message = await this.prisma.message.create({
      data: {
        partyId: party.id,
        authorId: client.userId,
        content: body.content.slice(0, 2000),
        replyToId: body.replyToId,
      },
      include: { author: { select: { id: true, username: true, avatarUrl: true } } },
    });
    this.server.to(this.room(body.code)).emit('chat:message', message);
  }

  @SubscribeMessage('chat:typing')
  onTyping(@ConnectedSocket() client: AuthedSocket, @MessageBody() { code }: { code: string }) {
    client.to(this.room(code)).emit('chat:typing', { userId: client.userId });
  }

  @SubscribeMessage('reaction:send')
  onReaction(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() body: { code: string; emoji: string },
  ) {
    this.server.to(this.room(body.code)).emit('reaction:burst', {
      userId: client.userId,
      emoji: body.emoji,
    });
  }

  // ── helpers ──
  private room(code: string) {
    return `party:${code}`;
  }

  private async isHostOrMod(userId: string | undefined, code: string) {
    if (!userId) return false;
    const party = await this.prisma.party.findUnique({ where: { code }, select: { id: true } });
    if (!party) return false;
    const member = await this.prisma.partyMember.findUnique({
      where: { partyId_userId: { partyId: party.id, userId } },
      select: { role: true },
    });
    return member?.role === 'HOST' || member?.role === 'MODERATOR';
  }

  private cookie(header: string | undefined, name: string): string | undefined {
    return header
      ?.split(';')
      .map((c) => c.trim())
      .find((c) => c.startsWith(`${name}=`))
      ?.split('=')[1];
  }
}
