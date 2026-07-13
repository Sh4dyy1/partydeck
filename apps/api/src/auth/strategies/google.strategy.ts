import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, Profile, VerifyCallback } from 'passport-google-oauth20';
import { ConfigService } from '@nestjs/config';
import { OAuthProvider } from '@partydeck/database';
import { AuthService } from '../auth.service';

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor(config: ConfigService, private readonly auth: AuthService) {
    super({
      clientID: config.get('oauth.google.clientId') || 'not-configured',
      clientSecret: config.get('oauth.google.clientSecret') || 'not-configured',
      callbackURL:
        config.get('oauth.google.callbackUrl') ||
        'http://localhost:4000/api/v1/auth/google/callback',
      scope: ['email', 'profile'],
    });
  }

  async validate(accessToken: string, refreshToken: string, profile: Profile, done: VerifyCallback) {
    const user = await this.auth.validateOAuthLogin({
      provider: OAuthProvider.GOOGLE,
      providerAccountId: profile.id,
      username: profile.emails?.[0]?.value?.split('@')[0] ?? `google_${profile.id}`,
      email: profile.emails?.[0]?.value,
      displayName: profile.displayName,
      avatarUrl: profile.photos?.[0]?.value,
      accessToken,
      refreshToken,
    });
    done(null, user);
  }
}
