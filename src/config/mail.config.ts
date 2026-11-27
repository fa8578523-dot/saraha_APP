import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { EnvConfig } from './env.config.js';

export class MailConfig {
  private static instance: MailConfig | undefined;

  public readonly isConfigured: boolean;
  public readonly transporter: Transporter | null;

  private constructor(env: EnvConfig) {
    this.isConfigured = Boolean(env.SMTP_USER && env.SMTP_PASS);
    this.transporter = this.isConfigured
      ? nodemailer.createTransport({
          host: env.SMTP_HOST,
          port: env.SMTP_PORT,
          secure: env.SMTP_PORT === 465,
          auth: {
            user: env.SMTP_USER,
            pass: env.SMTP_PASS,
          },
        })
      : null;
  }

  public static getInstance(): MailConfig {
    if (!MailConfig.instance) {
      MailConfig.instance = new MailConfig(EnvConfig.getInstance());
    }
    return MailConfig.instance;
  }
}
