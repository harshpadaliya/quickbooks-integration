import type { RequestHandler } from 'express'
import QuickbooksToken from '../models/QuickbooksToken.js'
import type { AppError } from './errorHandler.js'

export const requireConnection: RequestHandler = async (_req, _res, next) => {
  try {
    const token = await QuickbooksToken.findOne().lean()
    if (!token) {
      const err: AppError = new Error('QuickBooks is not connected. Please log in first.')
      err.status = 401
      err.code = 'NOT_CONNECTED'
      throw err
    }
    next()
  } catch (err) {
    next(err)
  }
}
