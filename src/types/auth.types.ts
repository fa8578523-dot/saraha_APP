export type UserRoleType = 'USER' | 'ADMIN';
export type AccountStatusType = 'ACTIVE' | 'FROZEN' | 'BANNED';

export interface JwtTokenPayload {
  sub: string;
  role: UserRoleType;
  tokenVersion: number;
  type: 'access' | 'refresh';
  iat?: number;
  exp?: number;
}

export interface AuthenticatedUser {
  id: string;
  username: string;
  email: string;
  role: UserRoleType;
  status: AccountStatusType;
  tokenVersion: number;
}
