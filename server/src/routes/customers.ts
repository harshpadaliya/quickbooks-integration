import { Router } from 'express'
import Customer from '../models/Customer.js'
import { requireConnection } from '../middleware/requireConnection.js'
import { syncCustomers } from '../services/sync/syncCustomers.js'
import { parsePagination, buildPageMeta } from '../lib/pagination.js'

const router = Router()

router.get('/', requireConnection, async (req, res, next) => {
  try {
    const { page, pageSize, skip } = parsePagination(req.query as Record<string, unknown>)
    const [items, total] = await Promise.all([
      Customer.find().sort({ lastUpdated: -1 }).skip(skip).limit(pageSize).lean(),
      Customer.countDocuments(),
    ])
    res.json({ items, count: items.length, ...buildPageMeta(total, page, pageSize) })
  } catch (err) {
    next(err)
  }
})

router.post('/sync', requireConnection, async (_req, res, next) => {
  try {
    const result = await syncCustomers({ mode: 'full' })
    res.json(result)
  } catch (err) {
    next(err)
  }
})

router.post('/sync/delta', requireConnection, async (_req, res, next) => {
  try {
    const result = await syncCustomers({ mode: 'delta' })
    res.json(result)
  } catch (err) {
    next(err)
  }
})

export default router
