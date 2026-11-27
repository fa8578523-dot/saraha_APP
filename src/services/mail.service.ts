import { config } from '../config/index.js';
import { OTP_EXPIRY_MINUTES } from '../utils/otp.util.js';

export class MailService {
  async sendVerificationOtpEmail(to: string, fullName: string, code: string): Promise<void> {
    const subject = 'Verify your Saraha account';
    const text = `Hello ${fullName},\n\nYour Saraha email verification code is: ${code}\nThis code expires in ${OTP_EXPIRY_MINUTES} minutes.\n\nIf you did not create an account, you can safely ignore this email.`;
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 8px;">
        <h2 style="margin-top: 0; color: #111827;">Verify your Saraha email</h2>
        <p style="color: #374151;">Hello <strong>${this.escapeHtml(fullName)}</strong>,</p>
        <p style="color: #374151;">Use the 6-digit verification code below to activate your account:</p>
        <div style="font-size: 28px; font-weight: bold; letter-spacing: 6px; text-align: center; padding: 16px; background: #f3f4f6; border-radius: 6px; color: #111827;">
          ${code}
        </div>
        <p style="color: #6b7280; font-size: 13px; margin-top: 16px;">This code expires in ${OTP_EXPIRY_MINUTES} minutes.</p>
      </div>
    `;

    await this.dispatchEmail({ to, subject, text, html, devLabel: 'EMAIL_VERIFICATION', devCode: code });
  }

  async sendPasswordResetOtpEmail(to: string, fullName: string, code: string): Promise<void> {
    const subject = 'Reset your Saraha password';
    const text = `Hello ${fullName},\n\nYour Saraha password reset code is: ${code}\nThis code expires in ${OTP_EXPIRY_MINUTES} minutes.\n\nIf you did not request a password reset, please ignore this email.`;
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 8px;">
        <h2 style="margin-top: 0; color: #111827;">Password Reset Request</h2>
        <p style="color: #374151;">Hello <strong>${this.escapeHtml(fullName)}</strong>,</p>
        <p style="color: #374151;">Use the 6-digit code below to reset your Saraha password:</p>
        <div style="font-size: 28px; font-weight: bold; letter-spacing: 6px; text-align: center; padding: 16px; background: #f3f4f6; border-radius: 6px; color: #111827;">
          ${code}
        </div>
        <p style="color: #6b7280; font-size: 13px; margin-top: 16px;">This code expires in ${OTP_EXPIRY_MINUTES} minutes.</p>
      </div>
    `;

    await this.dispatchEmail({ to, subject, text, html, devLabel: 'PASSWORD_RESET', devCode: code });
  }

  private async dispatchEmail(params: {
    to: string;
    subject: string;
    text: string;
    html: string;
    devLabel: string;
    devCode: string;
  }): Promise<void> {
    if (!config.mail.isConfigured || !config.mail.transporter) {
      if (config.env.NODE_ENV !== 'test') {
        console.info(`[DEV MAIL][${params.devLabel}] To: ${params.to} | OTP Code: ${params.devCode}`);
      }
      return;
    }

    await config.mail.transporter.sendMail({
      from: config.env.MAIL_FROM,
      to: params.to,
      subject: params.subject,
      text: params.text,
      html: params.html,
    });
  }

  private escapeHtml(input: string): string {
    return input
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
}

export const mailService = new MailService();
