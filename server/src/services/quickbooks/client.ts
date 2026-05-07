import axios, { type AxiosInstance } from 'axios'
import env from '../../config/env.js'
import QuickbooksToken from '../../models/QuickbooksToken.js'
import type { AppError } from '../../middleware/errorHandler.js'
import { refreshAccessToken } from './oauth.js'

const REFRESH_LEEWAY_MS = 60 * 1000

export interface QboClient {
  axios: AxiosInstance
  companyId: string
}

async function ensureFreshToken() {
  const token = await QuickbooksToken.findOne()
  if (!token) {
    const err: AppError = new Error('QuickBooks is not connected.')
    err.status = 401
    err.code = 'NOT_CONNECTED'
    throw err
  }
  if (token.expiresAt.getTime() - Date.now() > REFRESH_LEEWAY_MS) {
    return token
  }

  console.log('[qbo] access token expiring; refreshing')
  const refreshed = await refreshAccessToken(token.refreshToken)
  token.accessToken = refreshed.accessToken
  token.refreshToken = refreshed.refreshToken
  token.expiresAt = refreshed.expiresAt
  token.refreshTokenExpiresAt = refreshed.refreshTokenExpiresAt
  await token.save()
  return token
}

export async function getQboClient(): Promise<QboClient> {
  const token = await ensureFreshToken()

  const instance = axios.create({
    baseURL: `${env.QB_API_BASE}/v3/company/${token.companyId}`,
    headers: {
      Authorization: `Bearer ${token.accessToken}`,
      Accept: 'application/json',
    },
  })

  let retried = false
  instance.interceptors.response.use(
    (r) => r,
    async (error) => {
      const status = error.response?.status
      const cfg = error.config
      if (status === 401 && !retried && cfg) {
        retried = true
        const fresh = await ensureFreshToken()
        cfg.headers = cfg.headers ?? {}
        cfg.headers.Authorization = `Bearer ${fresh.accessToken}`
        return instance.request(cfg)
      }
      const intuitTid = error.response?.headers?.intuit_tid as string | undefined
      const fault = error.response?.data?.Fault?.Error?.[0]
      const message =
        fault?.Message ||
        error.response?.data?.error_description ||
        error.message ||
        'QuickBooks request failed'
      const wrapped: AppError = new Error(message)
      wrapped.status = status || 500
      wrapped.code = fault?.code || error.code
      wrapped.intuitTid = intuitTid
      throw wrapped
    },
  )

  return { axios: instance, companyId: token.companyId }
}
