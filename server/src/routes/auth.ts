import crypto from 'node:crypto'
import { Router } from 'express'
import env from '../config/env.js'
import QuickbooksToken from '../models/QuickbooksToken.js'
import {
  buildAuthorizeUrl,
  exchangeCodeForTokens,
  revokeToken,
} from '../services/quickbooks/oauth.js'
import type { AppError } from '../middleware/errorHandler.js'

const router = Router()
const STATE_COOKIE = 'qb_oauth_state'

router.get('/connect', (_req, res) => {
  const state = crypto.randomBytes(16).toString('hex')
  res.cookie(STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: 'lax',
    secure: false, // local dev; flip to true behind HTTPS
    maxAge: 10 * 60 * 1000,
  })
  res.redirect(buildAuthorizeUrl(state))
})

router.get('/callback', async (req, res, next) => {
  try {
    const { code, realmId, state, error: oauthError, error_description } = req.query as Record<
      string,
      string | undefined
    >
    if (oauthError) {
      const e: AppError = new Error(error_description || oauthError)
      e.status = 400
      throw e
    }
    if (!code || !realmId) {
      const e: AppError = new Error('Missing code or realmId')
      e.status = 400
      throw e
    }
    const cookieState = req.cookies?.[STATE_COOKIE]
    if (!cookieState || cookieState !== state) {
      const e: AppError = new Error('OAuth state mismatch')
      e.status = 400
      throw e
    }
    res.clearCookie(STATE_COOKIE)

    const tokens = await exchangeCodeForTokens(code)

    // We only support a single active connection: replace any prior row.
    await QuickbooksToken.deleteMany({})
    await QuickbooksToken.create({ ...tokens, companyId: String(realmId) })

    res.redirect(`${env.WEB_ORIGIN}/?connected=1`)
  } catch (err) {
    next(err)
  }
})

router.get('/status', async (_req, res, next) => {
  try {
    const token = await QuickbooksToken.findOne().lean()
    res.json({
      connected: Boolean(token),
      companyId: token?.companyId,
      expiresAt: token?.expiresAt,
    })
  } catch (err) {
    next(err)
  }
})

router.post('/disconnect', async (_req, res, next) => {
  try {
    const token = await QuickbooksToken.findOne()
    if (token) {
      try {
        await revokeToken(token.refreshToken)
      } catch (e) {
        // Revoke is best-effort; we still drop our local copy.
        console.warn('[auth] revoke failed:', (e as Error).message)
      }
      await token.deleteOne()
    }
    res.json({ connected: false })
  } catch (err) {
    next(err)
  }
})

export default router
