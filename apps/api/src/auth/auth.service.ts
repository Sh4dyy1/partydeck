import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as argon2 from 'argon2';
import { OAuthProvider } from '@partydeck/database';
import { PrismaService } from '../prisma/prisma.service';

export interface OAuthProfile {
  provider: OAuthProvider;
  providerAccountId: string;
  username: string;
  email?: string;
  displayName?: string;
  avatarUrl?: string;
  accessToken?: string;
  refreshToken?: string;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  /** Find-or-create a user from an OAuth profile, linking the provider account. */
  async validateOAuthLogin(profile: OAuthProfile) {
    const existing = await this.prisma.oAuthAccount.findUnique({
      where: {
        provider_providerAccountId: {
          provider: profile.provider,
          providerAccountId: profile.providerAccountId,
        },
      },
      include: { user: true },
    });

    if (existing) {
      await this.prisma.oAuthAccount.update({
        where: { id: existing.id },
        data: { accessToken: profile.accessToken, refreshToken: profile.refreshToken },
      });
      return existing.user;
    }

    // New user — ensure username uniqueness with a numeric suffix fallback.
    const username = await this.uniqueUsername(profile.username);
    return this.prisma.user.create({
      data: {
        username,
        email: profile.email ?? null,
        displayName: profile.displayName ?? profile.username,
        avatarUrl: profile.avatarUrl ?? null,
        stats: { create: {} },
        oauthAccounts: {
          create: {
            provider: profile.provider,
            providerAccountId: profile.providerAccountId,
            accessToken: profile.accessToken,
            refreshToken: profile.refreshToken,
          },
        },
      },
    });
  }

  /** Issue an access/refresh pair and persist a hashed refresh token as a session. */
  async issueTokens(
    userId: string,
    meta: { userAgent?: string; ip?: string; rememberMe?: boolean } = {},
  ): Promise<TokenPair> {
    const accessToken = await this.jwt.signAsync(
      { sub: userId },
      {
        secret: this.config.get('jwt.accessSecret'),
        expiresIn: this.config.get<number>('jwt.accessTtl'),
      },
    );
    const refreshToken = await this.jwt.signAsync(
      { sub: userId, type: 'refresh' },
      {
        secret: this.config.get('jwt.refreshSecret'),
        expiresIn: this.config.get<number>('jwt.refreshTtl'),
      },
    );

    const refreshTokenHash = await argon2.hash(refreshToken);
    const ttlMs = this.config.get<number>('jwt.refreshTtl')! * 1000;
    await this.prisma.session.create({
      data: {
        userId,
        refreshTokenHash,
        userAgent: meta.userAgent,
        ip: meta.ip,
        rememberMe: meta.rememberMe ?? false,
        expiresAt: new Date(Date.now() + ttlMs),
      },
    });

    return { accessToken, refreshToken };
  }

  /** Rotate a refresh token: verify, revoke old session, issue a fresh pair. */
  async rotate(refreshToken: string, meta: { userAgent?: string; ip?: string } = {}) {
    let payload: { sub: string };
    try {
      payload = await this.jwt.verifyAsync(refreshToken, {
        secret: this.config.get('jwt.refreshSecret'),
      });
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const sessions = await this.prisma.session.findMany({
      where: { userId: payload.sub, revokedAt: null, expiresAt: { gt: new Date() } },
    });
    const match = await this.firstMatchingSession(sessions, refreshToken);
    if (!match) throw new UnauthorizedException('Session not found');

    await this.prisma.session.update({
      where: { id: match.id },
      data: { revokedAt: new Date() },
    });
    return this.issueTokens(payload.sub, { ...meta, rememberMe: match.rememberMe });
  }

  async logout(userId: string) {
    await this.prisma.session.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async me(userId: string) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      include: { stats: true, twitchProfile: true, oauthAccounts: { select: { provider: true } } },
    });
  }

  private async firstMatchingSession(
    sessions: { id: string; refreshTokenHash: string; rememberMe: boolean }[],
    token: string,
  ) {
    for (const s of sessions) {
      if (await argon2.verify(s.refreshTokenHash, token)) return s;
    }
    return null;
  }

  private async uniqueUsername(base: string): Promise<string> {
    const clean = base.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20) || 'user';
    let candidate = clean;
    let n = 0;
    // Loop until we find a free username (bounded by uniqueness of suffix).
    // eslint-disable-next-line no-await-in-loop
    while (await this.prisma.user.findUnique({ where: { username: candidate } })) {
      n += 1;
      candidate = `${clean}${n}`;
    }
    return candidate;
  }
}
