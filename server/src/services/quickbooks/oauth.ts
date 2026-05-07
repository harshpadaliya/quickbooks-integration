import axios from 'axios'
import env from '../../config/env.js'

export interface NormalizedTokens {
  accessToken: string
  refreshToken: string
  expiresAt: Date
  refreshTokenExpiresAt: Date
}

interface RawTokenResponse {
  access_token: string
  refresh_token: string
  expires_in: number
  x_refresh_token_expires_in: number
  token_type?: string
}

function basicAuthHeader(): string {
  const creds = `${env.QB_CLIENT_ID}:${env.QB_CLIENT_SECRET}`
  return `Basic ${Buffer.from(creds).toString('base64')}`
}

export function buildAuthorizeUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: env.QB_CLIENT_ID,
    response_type: 'code',
    scope: env.QB_SCOPES,
    redirect_uri: env.QB_REDIRECT_URI,
    state,
  })
  return `${env.QB_OAUTH.authorizeUrl}?${params.toString()}`
}

export async function exchangeCodeForTokens(code: string): Promise<NormalizedTokens> {
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: env.QB_REDIRECT_URI,
  })
  const { data } = await axios.post<RawTokenResponse>(env.QB_OAUTH.tokenUrl, body.toString(), {
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: basicAuthHeader(),
    },
  })
  return normalizeTokenResponse(data)
}

// Intuit may rotate the refresh_token on this call; persist whatever comes back.
export async function refreshAccessToken(refreshToken: string): Promise<NormalizedTokens> {
  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
  })
  const { data } = await axios.post<RawTokenResponse>(env.QB_OAUTH.tokenUrl, body.toString(), {
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: basicAuthHeader(),
    },
  })
  return normalizeTokenResponse(data)
}

export async function revokeToken(token: string): Promise<void> {
  await axios.post(
    env.QB_OAUTH.revokeUrl,
    { token },
    {
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: basicAuthHeader(),
      },
    },
  )
}

function normalizeTokenResponse(data: RawTokenResponse): NormalizedTokens {
  const now = Date.now()
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresAt: new Date(now + Number(data.expires_in) * 1000),
    refreshTokenExpiresAt: new Date(now + Number(data.x_refresh_token_expires_in) * 1000),
  }
}
