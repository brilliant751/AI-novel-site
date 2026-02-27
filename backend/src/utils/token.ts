import crypto from 'crypto'
import { UserRole } from '@prisma/client'

const SECRET = process.env.AUTH_SECRET || 'dev-secret'

export type TokenPayload = {
  userId: number
  email: string
  role: UserRole
  exp: number
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex')
  const hash = crypto.pbkdf2Sync(password, salt, 12000, 32, 'sha256').toString('hex')
  return `${salt}:${hash}`
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':')
  if (!salt || !hash) return false
  const compare = crypto.pbkdf2Sync(password, salt, 12000, 32, 'sha256').toString('hex')
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(compare, 'hex'))
}

export function signToken(payload: Omit<TokenPayload, 'exp'>, expiresInSec = 7 * 24 * 3600): string {
  const body: TokenPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + expiresInSec
  }
  const raw = Buffer.from(JSON.stringify(body)).toString('base64url')
  const sig = crypto.createHmac('sha256', SECRET).update(raw).digest('base64url')
  return `${raw}.${sig}`
}

export function verifyToken(token: string): TokenPayload | null {
  const [raw, sig] = token.split('.')
  if (!raw || !sig) return null
  const expected = crypto.createHmac('sha256', SECRET).update(raw).digest('base64url')
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null

  const payload = JSON.parse(Buffer.from(raw, 'base64url').toString()) as TokenPayload
  if (!payload?.userId || !payload?.email || !payload?.role || !payload?.exp) return null
  if (payload.exp * 1000 < Date.now()) return null
  return payload
}
