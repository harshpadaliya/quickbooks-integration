const DEFAULT_PAGE_SIZE = 10
const MAX_PAGE_SIZE = 100

export function parsePagination(query: Record<string, unknown>) {
  const rawPage = Number(query.page)
  const rawPageSize = Number(query.pageSize)
  const page = Number.isFinite(rawPage) && rawPage > 0 ? Math.floor(rawPage) : 1
  const pageSize = Number.isFinite(rawPageSize) && rawPageSize > 0
    ? Math.min(Math.floor(rawPageSize), MAX_PAGE_SIZE)
    : DEFAULT_PAGE_SIZE
  return { page, pageSize, skip: (page - 1) * pageSize }
}

export function buildPageMeta(total: number, page: number, pageSize: number) {
  return {
    page,
    pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  }
}
