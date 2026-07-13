import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, Profile } from 'passport-discord';
import { ConfigService } from '@nestjs/config';
import { OAuthProvider } from '@partydeck/database';
import { AuthService } from '../auth.service';

@Injectable()
export class DiscordStrategy extends PassportStrategy(Strategy, 'discord') {
  constructor(config: ConfigService, private readonly auth: AuthService) {
    super({
      clientID: config.get('oauth.discord.clientId') || 'not-configured',
      clientSecret: config.get('oauth.discord.clientSecret') || 'not-configured',
      callbackURL:
        config.get('oauth.discord.callbackUrl') ||
        'http://localhost:4000/api/v1/auth/discord/callback',
      scope: ['identify', 'email'],
    });
  }

  async validate(accessToken: string, refreshToken: string, profile: Profile) {
    const avatarUrl = profile.avatar
      ? `https://cdn.discordapp.com/avatars/${profile.id}/${profile.avatar}.png`
      : undefined;
    return this.auth.validateOAuthLogin({
      provider: OAuthProvider.DISCORD,
      providerAccountId: profile.id,
      username: profile.username,
      email: profile.email,
      displayName: profile.global_name ?? profile.username,
      avatarUrl,
      accessToken,
      refreshToken,
    });
  }
}
