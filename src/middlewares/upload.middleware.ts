import { config } from '../config/index.js';

export const uploadSingleAvatar = config.multer.avatarUploader.single('avatar');
