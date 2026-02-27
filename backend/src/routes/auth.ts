import { Router } from 'express'
import { PrismaClient } from '@prisma/client'
import crypto from 'crypto'

const prisma = new PrismaClient()
export const authRouter = Router()

const SECRET = process.env.AUTH_SECRET || 'dev-secret'

type TokenPayload = { userId: number; email: string; exp: number }

function hashPassword(password: string) {
  const salt = crypto.randomBytes(16).toString('hex')
  const hash = crypto.pbkdf2Sync(password, salt, 12000, 32, 'sha256').toString('hex')
  return `${salt}:${hash}`
}

function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(':')
  if (!salt || !hash) return false
  const compare = crypto.pbkdf2Sync(password, salt, 12000, 32, 'sha256').toString('hex')
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(compare, 'hex'))
}

function signToken(payload: Omit<TokenPayload, 'exp'>, expiresInSec = 7 * 24 * 3600) {
  const body: TokenPayload = { ...payload, exp: Math.floor(Date.now() / 1000) + expiresInSec }
  const raw = Buffer.from(JSON.stringify(body)).toString('base64url')
  const sig = crypto.createHmac('sha256', SECRET).update(raw).digest('base64url')
  return `${raw}.${sig}`
}

function verifyToken(token: string): TokenPayload | null {
  const [raw, sig] = token.split('.')
  if (!raw || !sig) return null
  const expected = crypto.createHmac('sha256', SECRET).update(raw).digest('base64url')
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null
  const payload = JSON.parse(Buffer.from(raw, 'base64url').toString()) as TokenPayload
  if (payload.exp * 1000 < Date.now()) return null
  return payload
}

export function requireAuth(req: any, res: any, next: any) {
  const header = String(req.headers['authorization'] || '')
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  if (!token) return res.status(401).json({ error: 'unauthorized' })
  const payload = verifyToken(token)
  if (!payload) return res.status(401).json({ error: 'invalid token' })
  req.userId = payload.userId
  req.userEmail = payload.email
  next()
}

authRouter.post('/auth/register', async (req, res) => {
  const { email, password } = req.body ?? {}
  if (!email || !password || String(password).length < 6) {
    return res.status(400).json({ error: 'email and password (>=6) required' })
  }
  const exists = await prisma.user.findUnique({ where: { email } })
  if (exists) return res.status(409).json({ error: 'email exists' })

  const passwordHash = hashPassword(String(password))
  const user = await prisma.user.create({ data: { email, passwordHash } })
  const token = signToken({ userId: user.id, email: user.email })
  res.json({ token, user: { id: user.id, email: user.email } })
})

authRouter.post('/auth/login', async (req, res) => {
  const { email, password } = req.body ?? {}
  if (!email || !password) return res.status(400).json({ error: 'email and password required' })
  const user = await prisma.user.findUnique({ where: { email } })
  if (!user) return res.status(401).json({ error: 'invalid credentials' })
  if (!verifyPassword(String(password), user.passwordHash)) return res.status(401).json({ error: 'invalid credentials' })
  const token = signToken({ userId: user.id, email: user.email })
  res.json({ token, user: { id: user.id, email: user.email } })
})
