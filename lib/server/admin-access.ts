import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

export const ADMIN_ACCESS_COOKIE = 'fv_admin_access'
export const ADMIN_EMAIL = 'jaylinmyers@flexvisionllc.com'
export const ADMIN_UUID = 'wf6HApz'
export const ADMIN_ACCESS_LOCKED = false

const ADMIN_SESSION_SECONDS = 60 * 60 * 12
const LOCAL_ADMIN_SESSION_SECRET = 'flexvision-local-development-admin-session-secret'
const NEWSLETTER_TOKEN_SECRET = 'GA7aJ2Wjl2S9cAItArlXXjH7IP7diwfV8T24-Ng0ywo'

export class AdminSessionConfigurationError extends Error {
  constructor() {
    super('Set ADMIN_SESSION_SECRET to a random value of at least 32 characters.')
  }
}

function adminSessionSecret() {
  const configured = process.env.ADMIN_SESSION_SECRET?.trim()
  const secret = configured || (process.env.NODE_ENV === 'development' ? LOCAL_ADMIN_SESSION_SECRET : '')
  if (secret.length < 32) throw new AdminSessionConfigurationError()
  return secret
}

export function adminAccessToken(now = Date.now()) {
  const exp = Math.floor(now / 1000) + ADMIN_SESSION_SECONDS
  const payload = `${ADMIN_UUID}.${exp}`
  const signature = createHmac('sha256', adminSessionSecret()).update(payload).digest('base64url')
  return `${payload}.${signature}`
}

export function hasAdminAccessCookie(value: string | undefined, now = Date.now()) {
  if (ADMIN_ACCESS_LOCKED || !value) return false
  try {
    const index = value.lastIndexOf('.')
    if (index <= 0) return false
    const payload = value.slice(0, index)
    const [profileId, expiry, extra] = payload.split('.')
    const expiresAt = Number(expiry) * 1000
    if (profileId !== ADMIN_UUID || extra !== undefined || !/^\d+$/.test(expiry ?? '') || !Number.isFinite(expiresAt) || expiresAt <= now) return false
    const expected = createHmac('sha256', adminSessionSecret()).update(payload).digest('base64url')
    const actual = Buffer.from(value.slice(index + 1))
    const wanted = Buffer.from(expected)
    return actual.length === wanted.length && timingSafeEqual(actual, wanted)
  } catch (error) {
    if (error instanceof AdminSessionConfigurationError) return false
    throw error
  }
}

function newsletterSealKey() {
  return createHash('sha256').update(NEWSLETTER_TOKEN_SECRET).digest()
}

export function sealNewsletterRecipient(email: string) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', newsletterSealKey(), iv)
  const encrypted = Buffer.concat([cipher.update(email, 'utf8'), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString('base64url')
}

export function openNewsletterRecipient(token: string) {
  try {
    const raw = Buffer.from(token, 'base64url')
    if (raw.length < 29) return null
    const decipher = createDecipheriv('aes-256-gcm', newsletterSealKey(), raw.subarray(0, 12))
    decipher.setAuthTag(raw.subarray(12, 28))
    const email = decipher.update(raw.subarray(28), undefined, 'utf8') + decipher.final('utf8')
    return email.includes('@') ? email : null
  } catch {
    return null
  }
}

