import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-oauth2';
import { ConfigService } from '@nestjs/config';
import { OAuthProvider } from '@partydeck/database';
import { AuthService, OAuthProfile } from '../auth.service';

/**
 * Twitch OAuth via generic OAuth2 strategy. On success we fetch the Helix
 * /users profile to populate username, avatar and email.
 */
@Injectable()
export class TwitchStrategy extends PassportStrategy(Strategy, 'twitch') {
  // Stored in the body (NOT a constructor param) so Nest DI doesn't try to
  // resolve it as a provider.
  private readonly clientId: string;

  constructor(config: ConfigService, private readonly auth: AuthService) {
    super({
      authorizationURL: 'https://id.twitch.tv/oauth2/authorize',
      tokenURL: 'https://id.twitch.tv/oauth2/token',
      // Fallbacks keep the strategy constructible when credentials are absent
      // (routes still exist but a real login requires configured secrets).
      clientID: config.get('oauth.twitch.clientId') || 'not-configured',
      clientSecret: config.get('oauth.twitch.clientSecret') || 'not-configured',
      callbackURL:
        config.get('oauth.twitch.callbackUrl') ||
        'http://localhost:4000/api/v1/auth/twitch/callback',
      scope: ['user:read:email', 'user:read:follows'],
    });
    this.clientId = config.get<string>('oauth.twitch.clientId') || 'not-configured';
  }

  async validate(accessToken: string, refreshToken: string) {
    const res = await fetch('https://api.twitch.tv/helix/users', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Client-Id': this.clientId,
      },
    });
    const json = (await res.json()) as { data: any[] };
    const u = json.data?.[0] ?? {};

    const profile: OAuthProfile = {
      provider: OAuthProvider.TWITCH,
      providerAccountId: u.id,
      username: u.login,
      email: u.email,
      displayName: u.display_name,
      avatarUrl: u.profile_image_url,
      accessToken,
      refreshToken,
    };
    return this.auth.validateOAuthLogin(profile);
  }
}
