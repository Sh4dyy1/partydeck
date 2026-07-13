import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Reflector } from '@nestjs/core';
import { GlobalRole } from '@partydeck/database';
import { ROLES_KEY } from './decorators';

/** Standard JWT guard — protect any route that needs an authenticated user. */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}

/** Enforces global role requirements set via @Roles(). Admin passes everything. */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<GlobalRole[]>(ROLES_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (!required || required.length === 0) return true;

    const { user } = ctx.switchToHttp().getRequest();
    if (!user) return false;
    if (user.role === GlobalRole.ADMIN) return true;
    return required.includes(user.role);
  }
}
