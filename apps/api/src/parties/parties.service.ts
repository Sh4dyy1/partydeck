import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as argon2 from 'argon2';
import { customAlphabet } from 'nanoid';
import { PartyRole, PartyVisibility, Prisma } from '@partydeck/database';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePartyDto, DiscoverQueryDto, JoinPartyDto, UpdatePartyDto } from './dto';

// Unambiguous, uppercase, human-friendly join codes.
const genCode = customAlphabet('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 6);

@Injectable()
export class PartiesService {
  constructor(private readonly prisma: PrismaService) {}

  /** Never leak the party password hash over the API. */
  private strip<T extends { passwordHash?: unknown }>(party: T): Omit<T, 'passwordHash'> {
    if (party && typeof party === 'object' && 'passwordHash' in party) {
      const { passwordHash, ...rest } = party as Record<string, unknown>;
      return rest as Omit<T, 'passwordHash'>;
    }
    return party;
  }

  async create(userId: string, dto: CreatePartyDto) {
    if (dto.visibility === PartyVisibility.PASSWORD && !dto.password) {
      throw new BadRequestException('Password required for password-protected parties');
    }

    const stream = dto.channelLogin
      ? await this.prisma.stream.upsert({
          where: { channelLogin: dto.channelLogin },
          update: {},
          create: { channelLogin: dto.channelLogin, twitchUserId: 'pending' },
        })
      : null;

    const party = await this.prisma.party.create({
      data: {
        code: genCode(),
        name: dto.name,
        description: dto.description,
        visibility: dto.visibility,
        passwordHash: dto.password ? await argon2.hash(dto.password) : null,
        game: dto.game,
        language: dto.language ?? 'en',
        maxUsers: dto.maxUsers ?? 50,
        hostId: userId,
        streamId: stream?.id,
        members: { create: { userId, role: PartyRole.HOST } },
      },
      include: this.detailInclude,
    });
    return this.strip(party);
  }

  async discover(query: DiscoverQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const where: Prisma.PartyWhereInput = {
      status: 'LIVE',
      visibility: query.visibility ?? { in: [PartyVisibility.PUBLIC, PartyVisibility.PASSWORD] },
      ...(query.game && { game: query.game }),
      ...(query.language && { language: query.language }),
      ...(query.search && {
        OR: [
          { name: { contains: query.search, mode: 'insensitive' } },
          { description: { contains: query.search, mode: 'insensitive' } },
        ],
      }),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.party.findMany({
        where,
        include: {
          host: { select: { username: true, displayName: true, avatarUrl: true } },
          stream: true,
          _count: { select: { members: { where: { state: 'ACTIVE' } } } },
        },
        orderBy: query.trending
          ? { members: { _count: 'desc' } }
          : { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.party.count({ where }),
    ]);

    return {
      items: items.map((p) => this.strip(p)),
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findByCode(code: string) {
    const party = await this.prisma.party.findUnique({
      where: { code },
      include: this.detailInclude,
    });
    if (!party) throw new NotFoundException('Party not found');
    return this.strip(party);
  }

  async join(userId: string, code: string, dto: JoinPartyDto) {
    const party = await this.prisma.party.findUnique({
      where: { code },
      include: { _count: { select: { members: { where: { state: 'ACTIVE' } } } } },
    });
    if (!party) throw new NotFoundException('Party not found');
    if (party._count.members >= party.maxUsers) throw new ForbiddenException('Party is full');

    if (party.visibility === PartyVisibility.PASSWORD) {
      if (!dto.password || !party.passwordHash || !(await argon2.verify(party.passwordHash, dto.password))) {
        throw new ForbiddenException('Incorrect password');
      }
    }
    if (party.visibility === PartyVisibility.INVITE_ONLY) {
      const invite = dto.inviteToken
        ? await this.prisma.invitation.findUnique({ where: { token: dto.inviteToken } })
        : null;
      if (!invite || invite.partyId !== party.id || invite.status !== 'PENDING') {
        throw new ForbiddenException('A valid invite is required');
      }
    }

    return this.prisma.partyMember.upsert({
      where: { partyId_userId: { partyId: party.id, userId } },
      update: { state: 'ACTIVE', leftAt: null },
      create: { partyId: party.id, userId, role: PartyRole.MEMBER },
    });
  }

  async update(userId: string, code: string, dto: UpdatePartyDto) {
    const party = await this.assertHostOrMod(userId, code);
    const updated = await this.prisma.party.update({
      where: { id: party.id },
      data: {
        name: dto.name,
        description: dto.description,
        game: dto.game,
        language: dto.language,
        maxUsers: dto.maxUsers,
        visibility: dto.visibility,
        ...(dto.password && { passwordHash: await argon2.hash(dto.password) }),
      },
      include: this.detailInclude,
    });
    return this.strip(updated);
  }

  async kick(actorId: string, code: string, targetUserId: string) {
    const party = await this.assertHostOrMod(actorId, code);
    await this.prisma.partyMember.updateMany({
      where: { partyId: party.id, userId: targetUserId },
      data: { state: 'KICKED', leftAt: new Date() },
    });
    return { ok: true };
  }

  /** Ensures the actor is HOST or MODERATOR of the party; returns the party. */
  private async assertHostOrMod(userId: string, code: string) {
    const party = await this.prisma.party.findUnique({ where: { code } });
    if (!party) throw new NotFoundException('Party not found');
    const member = await this.prisma.partyMember.findUnique({
      where: { partyId_userId: { partyId: party.id, userId } },
    });
    if (!member || (member.role !== 'HOST' && member.role !== 'MODERATOR')) {
      throw new ForbiddenException('Host or moderator permission required');
    }
    return party;
  }

  private detailInclude = {
    host: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
    stream: true,
    members: {
      where: { state: 'ACTIVE' as const },
      include: { user: { select: { id: true, username: true, avatarUrl: true, isOnline: true } } },
    },
  };
}
