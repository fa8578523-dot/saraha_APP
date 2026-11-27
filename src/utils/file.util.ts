import fs from 'node:fs/promises';
import path from 'node:path';
import { config } from '../config/index.js';

const AVATAR_URL_PREFIX = '/uploads/avatars/';

export async function deleteLocalAvatarByUrl(avatarUrl: string | null | undefined): Promise<void> {
  if (!avatarUrl || !avatarUrl.startsWith(AVATAR_URL_PREFIX)) {
    return;
  }

  const filename = path.basename(avatarUrl);
  if (!filename || filename === '.gitkeep') {
    return;
  }

  const avatarsDir = config.multer.avatarsUploadDir;
  const resolvedPath = path.resolve(avatarsDir, filename);
  if (!resolvedPath.startsWith(avatarsDir)) {
    return;
  }

  try {
    await fs.unlink(resolvedPath);
  } catch {
    return;
  }
}

export async function safeDeleteFilePath(filePath: string | undefined): Promise<void> {
  if (!filePath) return;
  try {
    await fs.unlink(filePath);
  } catch {
    return;
  }
}
