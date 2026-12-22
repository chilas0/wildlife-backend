import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ExecutionContextHost } from '@nestjs/core/helpers/execution-context-host';
import { Role } from '@prisma/client';
import { Roles } from '../decorators/roles.decorator';
import { RolesGuard } from './roles.guard';

class Operations {
  @Roles(Role.ADMIN)
  report(this: void): void {}
}

describe('RolesGuard', () => {
  const guard = new RolesGuard(new Reflector());

  function context(role?: Role): ExecutionContextHost {
    const user = role
      ? { id: 1, email: 'member@example.test', role }
      : undefined;
    return new ExecutionContextHost(
      [{ user }],
      Operations,
      Operations.prototype.report,
    );
  }

  it('fails closed on a restricted route if the principal is absent', () => {
    expect(() => guard.canActivate(context())).toThrow(UnauthorizedException);
  });

  it('rejects an authenticated client on a restricted route', () => {
    expect(() => guard.canActivate(context(Role.CLIENT))).toThrow(
      ForbiddenException,
    );
  });

  it('allows the required role', () => {
    expect(guard.canActivate(context(Role.ADMIN))).toBe(true);
  });
});
