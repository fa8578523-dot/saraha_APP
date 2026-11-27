import type { NextFunction, Request, Response } from 'express';
import { config } from '../config/index.js';
import { userRepository } from '../repositories/user.repository.js';
import type { UserRoleType } from '../types/auth.types.js';
import { AppError } from '../utils/app-error.util.js';
import { verifyAccessToken } from '../utils/jwt.util.js';

function extractAccessToken(req: Request): string | undefined {
  const cookieToken = req.cookies?.[config.security.cookies.accessCookieName];
  if (typeof cookieToken === 'string' && cookieToken.length > 0) {
    return cookieToken;
  }

  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }

  return undefined;
}

export async function authenticate(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const token = extractAccessToken(req);
  if (!token) {
    throw AppError.unauthorized('Authentication required', 'MISSING_ACCESS_TOKEN');
  }

  const payload = verifyAccessToken(token);
  const user = await userRepository.findById(payload.sub);

  if (!user) {
    throw AppError.unauthorized('User no longer exists', 'USER_NOT_FOUND');
  }

  if (user.status !== 'ACTIVE') {
    throw AppError.forbidden(`Account is ${user.status.toLowerCase()}`, 'ACCOUNT_INACTIVE');
  }

  if (!user.isEmailVerified) {
    throw AppError.forbidden('Email address is not verified', 'EMAIL_NOT_VERIFIED');
  }

  if (user.tokenVersion !== payload.tokenVersion) {
    throw AppError.unauthorized('Session has expired, please log in again', 'SESSION_INVALIDATED');
  }

  req.user = {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
    status: user.status,
    tokenVersion: user.tokenVersion,
  };

  next();
}

export function authorize(...allowedRoles: UserRoleType[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw AppError.unauthorized('Authentication required');
    }

    if (!allowedRoles.includes(req.user.role)) {
      throw AppError.forbidden('Insufficient permissions for this resource', 'INSUFFICIENT_ROLE');
    }

    next();
  };
}
