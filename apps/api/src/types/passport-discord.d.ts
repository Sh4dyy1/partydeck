/**
 * Minimal ambient types for `passport-discord` (ships no declarations).
 * Covers only the surface we use in DiscordStrategy.
 */
declare module 'passport-discord' {
  import { Strategy as OAuth2Strategy } from 'passport-oauth2';

  export interface Profile {
    id: string;
    username: string;
    global_name?: string;
    email?: string;
    avatar?: string | null;
    [key: string]: unknown;
  }

  export interface StrategyOptions {
    clientID: string;
    clientSecret: string;
    callbackURL: string;
    scope?: string[];
  }

  export type VerifyCallback = (err: unknown, user?: unknown) => void;

  export class Strategy extends OAuth2Strategy {
    constructor(
      options: StrategyOptions,
      verify: (
        accessToken: string,
        refreshToken: string,
        profile: Profile,
        done: VerifyCallback,
      ) => void | Promise<void>,
    );
  }
}
