import { Router } from 'express';
import { userController } from '../controllers/user.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { uploadSingleAvatar } from '../middlewares/upload.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  changePasswordValidator,
  publicProfileValidator,
  updateProfileValidator,
} from '../validators/user.validator.js';

export const userRouter = Router();

userRouter.get(
  '/public/:username',
  publicProfileValidator,
  validate,
  userController.getPublicProfile.bind(userController),
);

userRouter.use(authenticate);

userRouter.get('/me', userController.getMe.bind(userController));

userRouter.patch(
  '/me',
  updateProfileValidator,
  validate,
  userController.updateMe.bind(userController),
);

userRouter.patch(
  '/me/password',
  changePasswordValidator,
  validate,
  userController.changePassword.bind(userController),
);

userRouter.patch(
  '/me/avatar',
  uploadSingleAvatar,
  userController.uploadAvatar.bind(userController),
);

userRouter.delete('/me/avatar', userController.removeAvatar.bind(userController));

userRouter.patch('/me/freeze', userController.freezeAccount.bind(userController));
