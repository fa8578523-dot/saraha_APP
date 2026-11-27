import { DatabaseConfig } from './db.config.js';
import { EnvConfig } from './env.config.js';
import { MailConfig } from './mail.config.js';
import { MulterConfig } from './multer.config.js';
import { SecurityConfig } from './security.config.js';

export class Config {
  private static instance: Config | undefined;

  public readonly env: EnvConfig;
  public readonly db: DatabaseConfig;
  public readonly security: SecurityConfig;
  public readonly mail: MailConfig;
  public readonly multer: MulterConfig;

  private constructor() {
    this.env = EnvConfig.getInstance();
    this.db = DatabaseConfig.getInstance();
    this.security = SecurityConfig.getInstance();
    this.mail = MailConfig.getInstance();
    this.multer = MulterConfig.getInstance();
  }

  public static getInstance(): Config {
    if (!Config.instance) {
      Config.instance = new Config();
    }
    return Config.instance;
  }
}

export const config = Config.getInstance();

export { DatabaseConfig } from './db.config.js';
export { EnvConfig } from './env.config.js';
export { MailConfig } from './mail.config.js';
export { MulterConfig } from './multer.config.js';
export { SecurityConfig } from './security.config.js';
