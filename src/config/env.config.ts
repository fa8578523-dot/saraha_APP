import 'dotenv/config';

export class EnvConfig {
  private static instance: EnvConfig | undefined;

  public readonly NODE_ENV: string;
  public readonly isProduction: boolean;
  public readonly isDevelopment: boolean;
  public readonly PORT: number;
  public readonly APP_URL: string;
  public readonly CORS_ORIGINS: readonly string[];

  public readonly DATABASE_URL: string;

  public readonly JWT_ACCESS_SECRET: string;
  public readonly JWT_ACCESS_EXPIRES_IN: string;
  public readonly ACCESS_COOKIE_MAX_AGE_MS: number;

  public readonly JWT_REFRESH_SECRET: string;
  public readonly JWT_REFRESH_EXPIRES_IN: string;
  public readonly REFRESH_COOKIE_MAX_AGE_MS: number;

  public readonly SENDER_HASH_SECRET: string;

  public readonly SMTP_HOST: string;
  public readonly SMTP_PORT: number;
  public readonly SMTP_USER: string;
  public readonly SMTP_PASS: string;
  public readonly MAIL_FROM: string;

  private constructor() {
    this.NODE_ENV = this.optionalString('NODE_ENV', 'development');
    this.isProduction = this.NODE_ENV === 'production';
    this.isDevelopment = this.NODE_ENV === 'development';
    this.PORT = this.optionalPositiveInt('PORT', 3000);
    this.APP_URL = this.optionalString('APP_URL', `http://localhost:${this.PORT}`);
    this.CORS_ORIGINS = Object.freeze(
      this.optionalString('CORS_ORIGIN', 'http://localhost:5173,http://localhost:3000')
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),
    );

    this.DATABASE_URL = this.requireString('DATABASE_URL');

    this.JWT_ACCESS_SECRET = this.requireString('JWT_ACCESS_SECRET');
    this.JWT_ACCESS_EXPIRES_IN = this.optionalString('JWT_ACCESS_EXPIRES_IN', '15m');
    this.ACCESS_COOKIE_MAX_AGE_MS = this.optionalPositiveInt('ACCESS_COOKIE_MAX_AGE_MS', 15 * 60 * 1000);

    this.JWT_REFRESH_SECRET = this.requireString('JWT_REFRESH_SECRET');
    this.JWT_REFRESH_EXPIRES_IN = this.optionalString('JWT_REFRESH_EXPIRES_IN', '7d');
    this.REFRESH_COOKIE_MAX_AGE_MS = this.optionalPositiveInt(
      'REFRESH_COOKIE_MAX_AGE_MS',
      7 * 24 * 60 * 60 * 1000,
    );

    this.SENDER_HASH_SECRET = this.requireString('SENDER_HASH_SECRET');

    this.SMTP_HOST = this.optionalString('SMTP_HOST', 'smtp.ethereal.email');
    this.SMTP_PORT = this.optionalPositiveInt('SMTP_PORT', 587);
    this.SMTP_USER = process.env['SMTP_USER']?.trim() ?? '';
    this.SMTP_PASS = process.env['SMTP_PASS']?.trim() ?? '';
    this.MAIL_FROM = this.optionalString('MAIL_FROM', 'Saraha <no-reply@saraha.local>');
  }

  public static getInstance(): EnvConfig {
    if (!EnvConfig.instance) {
      EnvConfig.instance = new EnvConfig();
    }
    return EnvConfig.instance;
  }

  private requireString(key: string): string {
    const value = process.env[key]?.trim();
    if (!value) {
      throw new Error(`Missing required environment variable: ${key}`);
    }
    return value;
  }

  private optionalString(key: string, fallback: string): string {
    const value = process.env[key]?.trim();
    return value && value.length > 0 ? value : fallback;
  }

  private optionalPositiveInt(key: string, fallback: number): number {
    const raw = process.env[key]?.trim();
    if (!raw) return fallback;
    const parsed = Number.parseInt(raw, 10);
    if (Number.isNaN(parsed) || parsed <= 0) {
      throw new Error(`Invalid positive integer for environment variable ${key}: ${raw}`);
    }
    return parsed;
  }
}
