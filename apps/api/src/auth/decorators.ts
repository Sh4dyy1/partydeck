import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import { GlobalRole } from '@partydeck/database';

/** Injects the authenticated user (as attached by JwtStrategy) into a handler. */
export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext) => {
  const req = ctx.switchToHttp().getRequest();
  return req.user;
});

export const ROLES_KEY = 'roles';
export const Roles = (...roles: GlobalRole[]) => SetMetadata(ROLES_KEY, roles);
