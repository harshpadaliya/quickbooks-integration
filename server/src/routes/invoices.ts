import { Router } from 'express'
import Invoice from '../models/Invoice.js'
import { requireConnection } from '../middleware/requireConnection.js'
import { syncInvoices } from '../services/sync/syncInvoices.js'
import { parsePagination, buildPageMeta } from '../lib/pagination.js'

const router = Router()

router.get('/', requireConnection, async (req, res, next) => {
  try {
    const { page, pageSize, skip } = parsePagination(req.query as Record<string, unknown>)
    const [items, total] = await Promise.all([
      Invoice.aggregate([
        { $sort: { lastUpdated: -1 } },
        { $skip: skip },
        { $limit: pageSize },
        {
          $lookup: {
            from: 'customers',
            localField: 'customerId',
            foreignField: 'customerId',
            as: 'customer',
          },
        },
        {
          $addFields: {
            customerName: { $ifNull: [{ $arrayElemAt: ['$customer.name', 0] }, null] },
          },
        },
        { $project: { customer: 0 } },
      ]),
      Invoice.countDocuments(),
    ])
    res.json({ items, count: items.length, ...buildPageMeta(total, page, pageSize) })
  } catch (err) {
    next(err)
  }
})

router.post('/sync', requireConnection, async (_req, res, next) => {
  try {
    const result = await syncInvoices({ mode: 'full' })
    res.json(result)
  } catch (err) {
    next(err)
  }
})

router.post('/sync/delta', requireConnection, async (_req, res, next) => {
  try {
    const result = await syncInvoices({ mode: 'delta' })
    res.json(result)
  } catch (err) {
    next(err)
  }
})

export default router
