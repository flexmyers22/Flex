import { createHmac, timingSafeEqual } from 'node:crypto'

export const PROFILE_ACCESS_COOKIE = 'fv_profile_access'
export const PENDING_STEP_COOKIE = 'fv_auth_step'
export const OAUTH_TXN_COOKIE = 'fv_oauth_txn'

const PROFILE_SECONDS = 60 * 60 * 12
const LOCAL_SESSION_SECRET = 'flexvision-local-development-session-secret'

export class SessionConfigurationError extends Error {
  constructor() {
    super('Set PROFILE_SESSION_SECRET to a random value of at least 32 characters.')
  }
}

function sessionSecret() {
  const configured = process.env.PROFILE_SESSION_SECRET?.trim()
  const secret = configured || (process.env.NODE_ENV === 'development' ? LOCAL_SESSION_SECRET : '')
  if (secret.length < 32) throw new SessionConfigurationError()
  return secret
}

export function seal(payload: string) {
  const signature = createHmac('sha256', sessionSecret()).update(payload).digest('base64url')
  return `${payload}.${signature}`
}

export function openSeal(token: string) {
  const index = token.lastIndexOf('.')
  if (index <= 0) return null
  const payload = token.slice(0, index)
  const signature = token.slice(index + 1)
  const expected = createHmac('sha256', sessionSecret()).update(payload).digest('base64url')
  const actual = Buffer.from(signature)
  const wanted = Buffer.from(expected)
  if (actual.length !== wanted.length || !timingSafeEqual(actual, wanted)) return null
  return payload
}

export function profileAccessToken(profileId: string, now = Date.now()) {
  if (!/^[A-Za-z0-9]{7}$/.test(profileId)) throw new Error('A valid profile id is required for profile access.')
  const exp = Math.floor(now / 1000) + PROFILE_SECONDS
  return seal(`profile.${profileId}.${exp}`)
}

export function profileIdFromAccessCookie(value: string | undefined, now = Date.now()) {
  if (!value) return null
  const payload = openSeal(value)
  const match = payload && /^profile\.([A-Za-z0-9]{7})\.(\d+)$/.exec(payload)
  if (!match) return null
  const exp = Number(match[2])
  return Number.isFinite(exp) && exp * 1000 > now ? match[1] : null
}

export function hasProfileAccessCookie(value: string | undefined, now = Date.now()) {
  try {
    return profileIdFromAccessCookie(value, now) !== null
  } catch (error) {
    if (error instanceof SessionConfigurationError) return false
    throw error
  }
}

export function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    path: '/',
    secure: process.env.NODE_ENV === 'production',
    maxAge,
  }
}
