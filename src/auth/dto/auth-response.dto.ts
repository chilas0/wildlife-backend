import { Role } from '@prisma/client';

export class AuthenticatedUser {
  constructor(
    readonly id: number,
    readonly email: string,
    readonly role: Role,
  ) {}
}

export class RegistrationResponse {
  readonly emailVerified = false;
  readonly message = 'EMAIL_VERIFICATION_REQUIRED';
  constructor(
    readonly id: number,
    readonly email: string,
  ) {}
}

export class TokenResponse {
  constructor(
    readonly accessToken: string,
    readonly refreshToken: string,
  ) {}
}

export interface SessionPrincipal extends AuthenticatedUser {
  readonly sessionId: number;
}
