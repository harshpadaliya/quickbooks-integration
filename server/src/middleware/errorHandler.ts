import type { ErrorRequestHandler, RequestHandler } from 'express'

export interface AppError extends Error {
  status?: number
  statusCode?: number
  code?: string
  intuitTid?: string
}

export const notFound: RequestHandler = (req, res) => {
  res.status(404).json({ error: { message: `Not found: ${req.method} ${req.originalUrl}` } })
}

export const errorHandler: ErrorRequestHandler = (err: AppError, _req, res, _next) => {
  const status = err.status || err.statusCode || 500
  if (status >= 500) console.error('[error]', err)
  res.status(status).json({
    error: {
      message: err.message || 'Internal server error',
      code: err.code,
      intuitTid: err.intuitTid,
    },
  })
}
