import type { Response } from 'express';
import type { ApiSuccessResponse, PaginationMeta } from '../types/api.types.js';

export function sendSuccess<T>(
  res: Response,
  options: {
    statusCode?: number;
    message: string;
    data: T;
    meta?: PaginationMeta;
  },
): Response<ApiSuccessResponse<T>> {
  const { statusCode = 200, message, data, meta } = options;
  const payload: ApiSuccessResponse<T> = {
    success: true,
    message,
    data,
    ...(meta ? { meta } : {}),
  };
  return res.status(statusCode).json(payload);
}

export function sendCreated<T>(res: Response, message: string, data: T): Response<ApiSuccessResponse<T>> {
  return sendSuccess(res, { statusCode: 201, message, data });
}
