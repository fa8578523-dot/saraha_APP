import type { Response } from 'express';
import { config } from '../config/index.js';

export interface AuthTokenPair {
  accessToken: string;
  refreshToken: string;
}

export function setAuthCookies(res: Response, tokens: AuthTokenPair): void {
  const { cookies } = config.security;
  res.cookie(cookies.accessCookieName, tokens.accessToken, cookies.accessOptions);
  res.cookie(cookies.refreshCookieName, tokens.refreshToken, cookies.refreshOptions);
}

export function clearAuthCookies(res: Response): void {
  const { cookies } = config.security;
  res.clearCookie(cookies.accessCookieName, cookies.baseAccessOptions);
  res.clearCookie(cookies.refreshCookieName, cookies.baseRefreshOptions);
}
