import crypto from 'node:crypto';
import type { Request } from 'express';
import { config } from '../config/index.js';

export function computeSenderHash(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  const rawForwarded = Array.isArray(forwarded) ? forwarded[0] : forwarded?.split(',')[0];
  const ip = (rawForwarded?.trim() || req.ip || req.socket.remoteAddress || 'unknown').toLowerCase();

  return crypto.createHmac('sha256', config.env.SENDER_HASH_SECRET).update(ip).digest('hex');
}
