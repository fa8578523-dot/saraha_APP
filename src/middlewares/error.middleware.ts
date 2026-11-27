import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { Prisma } from '../generated/prisma/client.js';
import { config } from '../config/index.js';
import type { ApiErrorResponse } from '../types/api.types.js';
import { AppError } from '../utils/app-error.util.js';

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(AppError.notFound(`Route ${req.method} ${req.originalUrl} not found`, 'ROUTE_NOT_FOUND'));
}

export function globalErrorHandler(
  err: unknown,
  _req: Request,
  res: Response<ApiErrorResponse>,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      error: {
        code: err.code,
        ...(err.details !== undefined ? { details: err.details } : {}),
      },
    });
    return;
  }

  if (err instanceof multer.MulterError) {
    const isTooLarge = err.code === 'LIMIT_FILE_SIZE';
    res.status(400).json({
      success: false,
      message: isTooLarge ? 'Uploaded file exceeds the 2MB size limit' : `File upload error: ${err.message}`,
      error: {
        code: isTooLarge ? 'FILE_TOO_LARGE' : 'UPLOAD_ERROR',
      },
    });
    return;
  }

  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({
      success: false,
      message: 'Malformed JSON request body',
      error: {
        code: 'INVALID_JSON',
      },
    });
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      res.status(409).json({
        success: false,
        message: 'A record with this unique value already exists',
        error: {
          code: 'DUPLICATE_VALUE',
          details: err.meta?.['target'],
        },
      });
      return;
    }
    if (err.code === 'P2025') {
      res.status(404).json({
        success: false,
        message: 'Requested record was not found',
        error: {
          code: 'RECORD_NOT_FOUND',
        },
      });
      return;
    }
  }

  if (config.env.NODE_ENV !== 'test') {
    console.error('[UnhandledError]', err);
  }

  res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: {
      code: 'INTERNAL_ERROR',
      ...(config.env.isDevelopment && err instanceof Error ? { details: err.message } : {}),
    },
  });
}
