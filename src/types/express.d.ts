import type { AuthenticatedUser } from './auth.types.js';

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
      validatedData?: Record<string, unknown>;
    }
  }
}

export {};
