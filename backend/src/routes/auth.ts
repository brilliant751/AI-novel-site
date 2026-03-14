import { Router } from 'express'
import { PrismaClient, UserRole } from '@prisma/client'
import { requireAuth } from '../middleware/auth'
import { hashPassword, signToken, verifyPassword } from '../utils/token'

const prisma = new PrismaClient()
export const authRouter = Router()

type RequestWithAuth = {
  auth?: { userId: number }
  body?: Record<string, unknown>
}

authRouter.post('/auth/register', async (req, res) => {
  const { email, password, role } = req.body ?? {}
  if (!email || !password || String(password).length < 6) {
    return res.status(400).json({ error: 'email and password (>=6) required' })
  }
  const exists = await prisma.user.findUnique({ where: { email: String(email) } })
  if (exists) return res.status(409).json({ error: 'email exists' })

  const requestedRole = String(role || 'READER').toUpperCase()
  let safeRole: UserRole
  if (requestedRole === UserRole.READER) safeRole = UserRole.READER
  else if (requestedRole === UserRole.AUTHOR) safeRole = UserRole.AUTHOR
  else return res.status(400).json({ error: 'invalid role' })

  const user = await prisma.user.create({
    data: {
      email: String(email),
      passwordHash: hashPassword(String(password)),
      role: safeRole
    }
  })
  const token = signToken({ userId: user.id, email: user.email, role: user.role })
  return res.json({
    token,
    user: { id: user.id, email: user.email, role: user.role }
  })
})

authRouter.post('/auth/login', async (req, res) => {
  const { email, password } = req.body ?? {}
  if (!email || !password) return res.status(400).json({ error: 'email and password required' })

  const user = await prisma.user.findUnique({ where: { email: String(email) } })
  if (!user) return res.status(401).json({ error: 'invalid credentials' })
  if (!user.isActive) return res.status(403).json({ error: 'account disabled' })
  if (!verifyPassword(String(password), user.passwordHash)) {
    return res.status(401).json({ error: 'invalid credentials' })
  }

  const token = signToken({ userId: user.id, email: user.email, role: user.role })
  return res.json({
    token,
    user: { id: user.id, email: user.email, role: user.role }
  })
})

authRouter.get('/users/me', requireAuth, async (req: RequestWithAuth, res) => {
  const userId = Number(req.auth?.userId)
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { profile: true }
  })
  if (!user) return res.status(404).json({ error: 'user not found' })

  return res.json({
    id: user.id,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    profile: user.profile
  })
})

authRouter.patch('/users/me/profile', requireAuth, async (req: RequestWithAuth, res) => {
  const userId = Number(req.auth?.userId)
  const payload = req.body ?? {}
  const nickname = typeof payload.nickname === 'string' ? payload.nickname : null
  const avatarUrl = typeof payload.avatarUrl === 'string' ? payload.avatarUrl : null
  const bio = typeof payload.bio === 'string' ? payload.bio : null
  const preferredCategoryIds = Array.isArray(payload.preferredCategoryIds)
    ? payload.preferredCategoryIds
    : undefined

  const updateData: any = {
    nickname,
    avatarUrl,
    bio
  }
  if (preferredCategoryIds !== undefined) {
    updateData.preferredCategoryIds = preferredCategoryIds
  }

  const createData: any = {
    userId,
    nickname,
    avatarUrl,
    bio,
    preferredCategoryIds: preferredCategoryIds ?? []
  }

  const profile = await prisma.profile.upsert({
    where: { userId },
    update: updateData,
    create: createData
  })
  return res.json(profile)
})
