import { Router } from 'express'
import { PrismaClient, ReviewStatus, UserRole } from '@prisma/client'
import { requireAuth } from '../middleware/auth'
import { requireRole } from '../middleware/role'

const prisma = new PrismaClient()
export const adminRouter = Router()

type RequestAuth = {
  auth?: { userId: number }
  body?: Record<string, unknown>
  params: Record<string, string>
}

adminRouter.get('/admin/users', requireAuth, requireRole(UserRole.ADMIN), async (_req, res) => {
  const list = await prisma.user.findMany({
    include: { profile: true },
    orderBy: { createdAt: 'desc' }
  })
  return res.json({
    list: list.map((user) => ({
      id: user.id,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      createdAt: user.createdAt,
      profile: user.profile
    }))
  })
})

adminRouter.patch('/admin/users/:id/role', requireAuth, requireRole(UserRole.ADMIN), async (req: RequestAuth, res) => {
  const id = Number(req.params.id)
  if (!Number.isFinite(id)) return res.status(400).json({ error: 'bad id' })

  const role = String(req.body?.role || '').toUpperCase()
  if (![UserRole.READER, UserRole.AUTHOR, UserRole.ADMIN].includes(role as UserRole)) {
    return res.status(400).json({ error: 'invalid role' })
  }

  const user = await prisma.user.update({
    where: { id },
    data: { role: role as UserRole },
    select: { id: true, email: true, role: true, isActive: true }
  })
  return res.json(user)
})

adminRouter.get('/admin/books/pending', requireAuth, requireRole(UserRole.ADMIN), async (_req, res) => {
  const list = await prisma.book.findMany({
    where: { reviewStatus: ReviewStatus.PENDING },
    include: {
      owner: { select: { id: true, email: true } },
      categoryRef: true
    },
    orderBy: { createdAt: 'asc' }
  })
  return res.json({
    list: list.map((book) => ({
      id: book.id,
      title: book.title,
      author: book.author,
      intro: book.intro,
      reviewStatus: book.reviewStatus,
      ownerId: book.ownerId,
      owner: book.owner,
      category: book.categoryRef?.name || book.category,
      createdAt: book.createdAt
    }))
  })
})

adminRouter.patch('/admin/books/:id/review', requireAuth, requireRole(UserRole.ADMIN), async (req: RequestAuth, res) => {
  const id = Number(req.params.id)
  if (!Number.isFinite(id)) return res.status(400).json({ error: 'bad id' })

  const action = String(req.body?.action || '').toLowerCase()
  const comment = req.body?.comment ? String(req.body.comment) : null
  if (!['approve', 'reject'].includes(action)) {
    return res.status(400).json({ error: 'action should be approve/reject' })
  }

  const reviewedBy = Number(req.auth?.userId)
  const approved = action === 'approve'
  const reviewed = await prisma.book.update({
    where: { id },
    data: {
      reviewStatus: approved ? ReviewStatus.APPROVED : ReviewStatus.REJECTED,
      reviewComment: comment,
      reviewedBy,
      reviewedAt: new Date(),
      publishedAt: approved ? new Date() : null
    },
    select: {
      id: true,
      title: true,
      reviewStatus: true,
      reviewComment: true,
      reviewedBy: true,
      reviewedAt: true,
      publishedAt: true
    }
  })
  return res.json(reviewed)
})
