import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import type { Multer } from 'multer';
import { AppError } from '../utils/app-error.util.js';

export class MulterConfig {
  private static instance: MulterConfig | undefined;

  private static readonly ALLOWED_AVATAR_MIMES: Readonly<Record<string, string>> = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
  };

  public readonly uploadsRootDir: string;
  public readonly avatarsUploadDir: string;
  public readonly maxAvatarSizeBytes: number = 2 * 1024 * 1024;
  public readonly avatarUploader: Multer;

  private constructor() {
    this.uploadsRootDir = path.resolve(process.cwd(), 'uploads');
    this.avatarsUploadDir = path.join(this.uploadsRootDir, 'avatars');

    fs.mkdirSync(this.avatarsUploadDir, { recursive: true });
    this.avatarUploader = this.buildAvatarUploader();
  }

  public static getInstance(): MulterConfig {
    if (!MulterConfig.instance) {
      MulterConfig.instance = new MulterConfig();
    }
    return MulterConfig.instance;
  }

  private buildAvatarUploader(): Multer {
    const avatarsDir = this.avatarsUploadDir;

    const storage = multer.diskStorage({
      destination(_req, _file, cb) {
        cb(null, avatarsDir);
      },
      filename(_req, file, cb) {
        const ext = MulterConfig.ALLOWED_AVATAR_MIMES[file.mimetype];
        if (!ext) {
          cb(
            AppError.badRequest('Only JPEG, PNG, and WEBP images are allowed', undefined, 'INVALID_FILE_TYPE'),
            '',
          );
          return;
        }
        cb(null, `${crypto.randomUUID()}${ext}`);
      },
    });

    return multer({
      storage,
      limits: {
        fileSize: this.maxAvatarSizeBytes,
        files: 1,
      },
      fileFilter(_req, file, cb) {
        if (!MulterConfig.ALLOWED_AVATAR_MIMES[file.mimetype]) {
          cb(
            AppError.badRequest('Only JPEG, PNG, and WEBP images are allowed', undefined, 'INVALID_FILE_TYPE'),
          );
          return;
        }
        cb(null, true);
      },
    });
  }
}
