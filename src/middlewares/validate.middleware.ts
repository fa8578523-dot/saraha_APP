import type { NextFunction, Request, Response } from 'express';
import { matchedData, validationResult } from 'express-validator';
import type { FieldValidationError } from '../types/api.types.js';
import { AppError } from '../utils/app-error.util.js';

export function validate(req: Request, _res: Response, next: NextFunction): void {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const details: FieldValidationError[] = errors.array({ onlyFirstError: true }).map((err) => ({
      field: err.type === 'field' ? err.path : err.type,
      message: String(err.msg),
    }));
    throw AppError.validation('Validation failed', details);
  }

  req.validatedData = matchedData(req, {
    locations: ['body', 'params', 'query'],
    includeOptionals: false,
  });

  next();
}
