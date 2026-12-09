// ?page=&limit= → numbers in range. Bad input falls back to defaults instead of 400.
export function pagination(query, {defaultLimit = 12, maxLimit = 100} = {}) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, Number.parseInt(query.limit, 10) || defaultLimit));
  return {page, limit, skip: (page - 1) * limit};
}
