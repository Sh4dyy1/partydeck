import { Controller, Get, Post, Req, Res, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import { Request, Response } from 'express';
import { AuthService, TokenPair } from './auth.service';
import { JwtAuthGuard } from './guards';
import { CurrentUser } from './decorators';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
  ) {}

  @Get('providers')
  @ApiOperation({ summary: 'List which OAuth providers are configured' })
  providers() {
    const has = (v?: string) => Boolean(v && v.length > 0);
    return {
      twitch: has(this.config.get('oauth.twitch.clientId')),
      discord: has(this.config.get('oauth.discord.clientId')),
      google: has(this.config.get('oauth.google.clientId')),
    };
  }

  // ── OAuth entrypoints (redirect to provider) ──
  @Get('twitch')
  @UseGuards(AuthGuard('twitch'))
  twitch() {}

  @Get('discord')
  @UseGuards(AuthGuard('discord'))
  discord() {}

  @Get('google')
  @UseGuards(AuthGuard('google'))
  google() {}

  // ── OAuth callbacks ──
  @Get('twitch/callback')
  @UseGuards(AuthGuard('twitch'))
  twitchCb(@Req() req: Request, @Res() res: Response) {
    return this.finishOAuth(req, res);
  }

  @Get('discord/callback')
  @UseGuards(AuthGuard('discord'))
  discordCb(@Req() req: Request, @Res() res: Response) {
    return this.finishOAuth(req, res);
  }

  @Get('google/callback')
  @UseGuards(AuthGuard('google'))
  googleCb(@Req() req: Request, @Res() res: Response) {
    return this.finishOAuth(req, res);
  }

  @Post('refresh')
  @ApiOperation({ summary: 'Rotate refresh token, set new cookies' })
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const token = req.cookies?.['pd_refresh'];
    const pair = await this.auth.rotate(token, {
      userAgent: req.headers['user-agent'],
      ip: req.ip,
    });
    this.setAuthCookies(res, pair);
    return { ok: true };
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  async logout(@CurrentUser() user: { id: string }, @Res({ passthrough: true }) res: Response) {
    await this.auth.logout(user.id);
    res.clearCookie('pd_access');
    res.clearCookie('pd_refresh');
    return { ok: true };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: { id: string }) {
    return this.auth.me(user.id);
  }

  // ── helpers ──
  private async finishOAuth(req: Request, res: Response) {
    const user = req.user as { id: string };
    const pair = await this.auth.issueTokens(user.id, {
      userAgent: req.headers['user-agent'],
      ip: req.ip,
      rememberMe: true,
    });
    this.setAuthCookies(res, pair);
    return res.redirect(`${this.config.get('appUrl')}/dashboard`);
  }

  private setAuthCookies(res: Response, pair: TokenPair) {
    const secure = this.config.get('env') === 'production';
    const domain = this.config.get<string>('cookieDomain');
    res.cookie('pd_access', pair.accessToken, {
      httpOnly: true,
      secure,
      sameSite: 'lax',
      domain,
      maxAge: this.config.get<number>('jwt.accessTtl')! * 1000,
    });
    res.cookie('pd_refresh', pair.refreshToken, {
      httpOnly: true,
      secure,
      sameSite: 'lax',
      domain,
      path: '/api/v1/auth',
      maxAge: this.config.get<number>('jwt.refreshTtl')! * 1000,
    });
  }
}
