import crypto from 'node:crypto';
import { sha256Hash } from './hash.util.js';

export const OTP_EXPIRY_MINUTES = 10;
export const OTP_RESEND_COOLDOWN_SECONDS = 60;
export const MAX_OTP_ATTEMPTS = 5;

export function generateSixDigitOtp(): { code: string; codeHash: string; expiresAt: Date } {
  const code = crypto.randomInt(100000, 1000000).toString();
  const codeHash = sha256Hash(code);
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);
  return { code, codeHash, expiresAt };
}

export function verifyOtpHash(candidateCode: string, expectedHash: string): boolean {
  const candidateHash = sha256Hash(candidateCode);
  const a = Buffer.from(candidateHash, 'hex');
  const b = Buffer.from(expectedHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
