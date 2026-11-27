import type { CorsOptions } from 'cors';
import type { CookieOptions } from 'express';
import { AppError } from '../utils/app-error.util.js';
import { EnvConfig } from './env.config.js';

export interface CookieSettings {
  readonly accessCookieName: string;
  readonly refreshCookieName: string;
  readonly baseAccessOptions: CookieOptions;
  readonly accessOptions: CookieOptions;
  readonly baseRefreshOptions: CookieOptions;
  readonly refreshOptions: CookieOptions;
}

export interface RateLimitTier {
  readonly windowMs: number;
  readonly max: number;
}

export interface RateLimitSettings {
  readonly global: RateLimitTier;
  readonly auth: RateLimitTier;
  readonly otp: RateLimitTier;
  readonly sendMessage: RateLimitTier;
}

export class SecurityConfig {
  private static instance: SecurityConfig | undefined;

  public readonly corsOptions: CorsOptions;
  public readonly cookies: CookieSettings;
  public readonly rateLimits: RateLimitSettings;

  private constructor(env: EnvConfig) {
    this.corsOptions = {
      origin(origin, callback) {
        if (!origin || env.CORS_ORIGINS.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(AppError.forbidden(`Origin ${origin} is not allowed by CORS`, 'CORS_NOT_ALLOWED'));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    };

    const baseAccessOptions: CookieOptions = {
      httpOnly: true,
      secure: env.isProduction,
      sameSite: 'lax',
      path: '/',
    };

    const baseRefreshOptions: CookieOptions = {
      httpOnly: true,
      secure: env.isProduction,
      sameSite: 'strict',
      path: '/api/v1/auth',
    };

    this.cookies = {
      accessCookieName: 'access_token',
      refreshCookieName: 'refresh_token',
      baseAccessOptions,
      accessOptions: {
        ...baseAccessOptions,
        maxAge: env.ACCESS_COOKIE_MAX_AGE_MS,
      },
      baseRefreshOptions,
      refreshOptions: {
        ...baseRefreshOptions,
        maxAge: env.REFRESH_COOKIE_MAX_AGE_MS,
      },
    };

    this.rateLimits = {
      global: { windowMs: 15 * 60 * 1000, max: 150 },
      auth: { windowMs: 15 * 60 * 1000, max: 15 },
      otp: { windowMs: 10 * 60 * 1000, max: 5 },
      sendMessage: { windowMs: 10 * 60 * 1000, max: 10 },
    };
  }

  public static getInstance(): SecurityConfig {
    if (!SecurityConfig.instance) {
      SecurityConfig.instance = new SecurityConfig(EnvConfig.getInstance());
    }
    return SecurityConfig.instance;
  }
}
