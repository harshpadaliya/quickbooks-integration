import 'dotenv/config'
import { z } from 'zod'

const schema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  MONGODB_URI: z.string().min(1),
  WEB_ORIGIN: z.string().url(),
  QB_CLIENT_ID: z.string().min(1),
  QB_CLIENT_SECRET: z.string().min(1),
  QB_REDIRECT_URI: z.string().url(),
  QB_SCOPES: z.string().default('com.intuit.quickbooks.accounting'),
  QB_ENV: z.enum(['sandbox', 'production']).default('sandbox'),
})

const parsed = schema.safeParse(process.env)
if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors)
  process.exit(1)
}

const base = parsed.data

const QB_API_BASE =
  base.QB_ENV === 'production'
    ? 'https://quickbooks.api.intuit.com'
    : 'https://sandbox-quickbooks.api.intuit.com'

const QB_OAUTH = {
  authorizeUrl: 'https://appcenter.intuit.com/connect/oauth2',
  tokenUrl: 'https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer',
  revokeUrl: 'https://developer.api.intuit.com/v2/oauth2/tokens/revoke',
} as const

const env = { ...base, QB_API_BASE, QB_OAUTH }
export type Env = typeof env
export default env
