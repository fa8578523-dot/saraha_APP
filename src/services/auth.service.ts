import type { OtpType } from '../generated/prisma/client.js';
import { otpRepository } from '../repositories/otp.repository.js';
import { userRepository } from '../repositories/user.repository.js';
import { AppError } from '../utils/app-error.util.js';
import type { AuthTokenPair } from '../utils/cookie.util.js';
import { hashPassword, verifyPassword } from '../utils/hash.util.js';
import { signTokenPair, verifyRefreshToken } from '../utils/jwt.util.js';
import {
  MAX_OTP_ATTEMPTS,
  OTP_RESEND_COOLDOWN_SECONDS,
  generateSixDigitOtp,
  verifyOtpHash,
} from '../utils/otp.util.js';
import { mailService } from './mail.service.js';

export class AuthService {
  async register(input: { username: string; email: string; password: string; fullName: string }) {
    const normalizedEmail = input.email.toLowerCase();
    const normalizedUsername = input.username.toLowerCase();

    const existing = await userRepository.findByEmailOrUsername(normalizedEmail, normalizedUsername);
    if (existing) {
      if (existing.email === normalizedEmail) {
        throw AppError.conflict('Email address is already registered', 'EMAIL_TAKEN');
      }
      throw AppError.conflict('Username is already taken', 'USERNAME_TAKEN');
    }

    const passwordHash = await hashPassword(input.password);
    const user = await userRepository.create({
      username: normalizedUsername,
      email: normalizedEmail,
      passwordHash,
      fullName: input.fullName,
    });

    const { code, codeHash, expiresAt } = generateSixDigitOtp();
    await otpRepository.createOtp({
      userId: user.id,
      codeHash,
      type: 'EMAIL_VERIFICATION',
      expiresAt,
    });

    await mailService.sendVerificationOtpEmail(user.email, user.fullName, code);

    return user;
  }

  async verifyEmail(input: { email: string; code: string }) {
    const user = await userRepository.findByEmail(input.email);
    if (!user) {
      throw AppError.badRequest('Invalid email or verification code', undefined, 'INVALID_OTP');
    }

    if (user.isEmailVerified) {
      throw AppError.badRequest('Email address is already verified', undefined, 'ALREADY_VERIFIED');
    }

    await this.validateAndConsumeOtp(user.id, input.code, 'EMAIL_VERIFICATION');

    const verifiedUser = await userRepository.markEmailVerified(user.id);
    const tokens = signTokenPair({
      userId: user.id,
      role: user.role,
      tokenVersion: user.tokenVersion,
    });

    return { user: verifiedUser, tokens };
  }

  async resendVerificationOtp(input: { email: string }): Promise<void> {
    const user = await userRepository.findByEmail(input.email);
    if (!user || user.isEmailVerified || user.status !== 'ACTIVE') {
      return;
    }

    await this.enforceOtpCooldown(user.id, 'EMAIL_VERIFICATION');

    const { code, codeHash, expiresAt } = generateSixDigitOtp();
    await otpRepository.createOtp({
      userId: user.id,
      codeHash,
      type: 'EMAIL_VERIFICATION',
      expiresAt,
    });

    await mailService.sendVerificationOtpEmail(user.email, user.fullName, code);
  }

  async login(input: { email: string; password: string }) {
    const user = await userRepository.findByEmail(input.email);
    if (!user) {
      throw AppError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const isMatch = await verifyPassword(input.password, user.passwordHash);
    if (!isMatch) {
      throw AppError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    if (user.status === 'BANNED') {
      throw AppError.forbidden('Your account has been banned', 'ACCOUNT_BANNED');
    }

    if (user.status === 'FROZEN') {
      throw AppError.forbidden('Your account is currently frozen', 'ACCOUNT_FROZEN');
    }

    if (!user.isEmailVerified) {
      throw AppError.forbidden('Please verify your email address before logging in', 'EMAIL_NOT_VERIFIED');
    }

    const tokens = signTokenPair({
      userId: user.id,
      role: user.role,
      tokenVersion: user.tokenVersion,
    });

    const safeUser = await userRepository.findSafeById(user.id);
    return { user: safeUser, tokens };
  }

  async refreshTokens(refreshTokenCookie: string | undefined): Promise<AuthTokenPair> {
    if (!refreshTokenCookie) {
      throw AppError.unauthorized('Refresh token cookie is missing', 'MISSING_REFRESH_TOKEN');
    }

    const payload = verifyRefreshToken(refreshTokenCookie);
    const user = await userRepository.findById(payload.sub);

    if (!user || user.status !== 'ACTIVE' || !user.isEmailVerified) {
      throw AppError.unauthorized('User account is not active', 'ACCOUNT_INACTIVE');
    }

    if (user.tokenVersion !== payload.tokenVersion) {
      throw AppError.unauthorized('Session has been invalidated, please log in again', 'SESSION_INVALIDATED');
    }

    return signTokenPair({
      userId: user.id,
      role: user.role,
      tokenVersion: user.tokenVersion,
    });
  }

  async logoutAll(userId: string): Promise<void> {
    await userRepository.incrementTokenVersion(userId);
  }

  async forgotPassword(input: { email: string }): Promise<void> {
    const user = await userRepository.findByEmail(input.email);
    if (!user || user.status !== 'ACTIVE') {
      return;
    }

    const latest = await otpRepository.findLatestActive(user.id, 'PASSWORD_RESET');
    if (latest) {
      const elapsedSeconds = (Date.now() - latest.createdAt.getTime()) / 1000;
      if (elapsedSeconds < OTP_RESEND_COOLDOWN_SECONDS) {
        return;
      }
    }

    const { code, codeHash, expiresAt } = generateSixDigitOtp();
    await otpRepository.createOtp({
      userId: user.id,
      codeHash,
      type: 'PASSWORD_RESET',
      expiresAt,
    });

    await mailService.sendPasswordResetOtpEmail(user.email, user.fullName, code);
  }

  async resetPassword(input: { email: string; code: string; newPassword: string }): Promise<void> {
    const user = await userRepository.findByEmail(input.email);
    if (!user) {
      throw AppError.badRequest('Invalid email or reset code', undefined, 'INVALID_OTP');
    }

    await this.validateAndConsumeOtp(user.id, input.code, 'PASSWORD_RESET');

    const newPasswordHash = await hashPassword(input.newPassword);
    await userRepository.updatePasswordAndBumpTokenVersion(user.id, newPasswordHash);
  }

  private async enforceOtpCooldown(userId: string, type: OtpType): Promise<void> {
    const latest = await otpRepository.findLatestActive(userId, type);
    if (!latest) return;

    const elapsedSeconds = (Date.now() - latest.createdAt.getTime()) / 1000;
    if (elapsedSeconds < OTP_RESEND_COOLDOWN_SECONDS) {
      const remaining = Math.ceil(OTP_RESEND_COOLDOWN_SECONDS - elapsedSeconds);
      throw AppError.tooManyRequests(
        `Please wait ${remaining}s before requesting another code`,
        'OTP_COOLDOWN',
      );
    }
  }

  private async validateAndConsumeOtp(userId: string, candidateCode: string, type: OtpType): Promise<void> {
    const otp = await otpRepository.findLatestActive(userId, type);
    if (!otp || otp.expiresAt.getTime() < Date.now()) {
      throw AppError.badRequest('Verification code is invalid or has expired', undefined, 'OTP_EXPIRED');
    }

    if (otp.attempts >= MAX_OTP_ATTEMPTS) {
      throw AppError.tooManyRequests(
        'Too many invalid attempts. Please request a new code.',
        'OTP_MAX_ATTEMPTS',
      );
    }

    const isValid = verifyOtpHash(candidateCode, otp.codeHash);
    if (!isValid) {
      await otpRepository.incrementAttempts(otp.id);
      throw AppError.badRequest('Invalid verification code', undefined, 'INVALID_OTP');
    }

    await otpRepository.markUsed(otp.id);
  }
}

export const authService = new AuthService();
