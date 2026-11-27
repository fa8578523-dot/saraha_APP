import jwt from 'jsonwebtoken';
import type { SignOptions } from 'jsonwebtoken';
import { config } from '../config/index.js';
import type { JwtTokenPayload, UserRoleType } from '../types/auth.types.js';
import { AppError } from './app-error.util.js';

export interface SignTokenInput {
  userId: string;
  role: UserRoleType;
  tokenVersion: number;
}

export function signAccessToken(input: SignTokenInput): string {
  const payload: JwtTokenPayload = {
    sub: input.userId,
    role: input.role,
    tokenVersion: input.tokenVersion,
    type: 'access',
  };
  return jwt.sign(payload, config.env.JWT_ACCESS_SECRET, {
    expiresIn: config.env.JWT_ACCESS_EXPIRES_IN as SignOptions['expiresIn'],
  });
}

export function signRefreshToken(input: SignTokenInput): string {
  const payload: JwtTokenPayload = {
    sub: input.userId,
    role: input.role,
    tokenVersion: input.tokenVersion,
    type: 'refresh',
  };
  return jwt.sign(payload, config.env.JWT_REFRESH_SECRET, {
    expiresIn: config.env.JWT_REFRESH_EXPIRES_IN as SignOptions['expiresIn'],
  });
}

export function signTokenPair(input: SignTokenInput): { accessToken: string; refreshToken: string } {
  return {
    accessToken: signAccessToken(input),
    refreshToken: signRefreshToken(input),
  };
}

export function verifyAccessToken(token: string): JwtTokenPayload {
  try {
    const decoded = jwt.verify(token, config.env.JWT_ACCESS_SECRET) as JwtTokenPayload;
    if (decoded.type !== 'access' || !decoded.sub) {
      throw AppError.unauthorized('Invalid access token', 'INVALID_ACCESS_TOKEN');
    }
    return decoded;
  } catch (err) {
    if (err instanceof AppError) throw err;
    if (err instanceof jwt.TokenExpiredError) {
      throw AppError.unauthorized('Access token has expired', 'ACCESS_TOKEN_EXPIRED');
    }
    throw AppError.unauthorized('Invalid access token', 'INVALID_ACCESS_TOKEN');
  }
}

export function verifyRefreshToken(token: string): JwtTokenPayload {
  try {
    const decoded = jwt.verify(token, config.env.JWT_REFRESH_SECRET) as JwtTokenPayload;
    if (decoded.type !== 'refresh' || !decoded.sub) {
      throw AppError.unauthorized('Invalid refresh token', 'INVALID_REFRESH_TOKEN');
    }
    return decoded;
  } catch (err) {
    if (err instanceof AppError) throw err;
    if (err instanceof jwt.TokenExpiredError) {
      throw AppError.unauthorized('Refresh token has expired', 'REFRESH_TOKEN_EXPIRED');
    }
    throw AppError.unauthorized('Invalid refresh token', 'INVALID_REFRESH_TOKEN');
  }
}
