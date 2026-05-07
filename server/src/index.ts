import express from 'express'
import cors from 'cors'
import morgan from 'morgan'
import cookieParser from 'cookie-parser'
import env from './config/env.js'
import { connectDb } from './db/connect.js'
import authRouter from './routes/auth.js'
import customersRouter from './routes/customers.js'
import invoicesRouter from './routes/invoices.js'
import { errorHandler, notFound } from './middleware/errorHandler.js'

async function main() {
  await connectDb()

  const app = express()
  app.use(morgan('dev'))
  app.use(cors({ origin: env.WEB_ORIGIN, credentials: true }))
  app.use(express.json())
  app.use(cookieParser())

  app.get('/api/health', (_req, res) => res.json({ ok: true, env: env.QB_ENV }))
  app.use('/api/auth', authRouter)
  app.use('/api/customers', customersRouter)
  app.use('/api/invoices', invoicesRouter)

  app.use(notFound)
  app.use(errorHandler)

  app.listen(env.PORT, () => {
    console.log(`[server] listening on http://localhost:${env.PORT} (QB_ENV=${env.QB_ENV})`)
  })
}

main().catch((err) => {
  console.error('[fatal] startup failed:', err)
  process.exit(1)
})
