import type { PaginationMeta } from '../types/api.types.js';

export interface PaginationParams {
  page: number;
  limit: number;
  skip: number;
}

export function parsePagination(query: { page?: number | string; limit?: number | string }, maxLimit = 50): PaginationParams {
  const rawPage = typeof query.page === 'number' ? query.page : Number.parseInt(String(query.page ?? '1'), 10);
  const rawLimit = typeof query.limit === 'number' ? query.limit : Number.parseInt(String(query.limit ?? '20'), 10);

  const page = Number.isNaN(rawPage) || rawPage < 1 ? 1 : rawPage;
  const limit = Number.isNaN(rawLimit) || rawLimit < 1 ? 20 : Math.min(rawLimit, maxLimit);
  const skip = (page - 1) * limit;

  return { page, limit, skip };
}

export function buildPaginationMeta(page: number, limit: number, total: number): PaginationMeta {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return {
    page,
    limit,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}
