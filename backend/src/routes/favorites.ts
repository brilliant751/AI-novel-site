import { Router } from 'express'
import { PrismaClient } from '@prisma/client'
import { requireAuth } from './auth'

const prisma = new PrismaClient()
export const favoritesRouter = Router()

// 列表：返回收藏的书籍基本信息（需登录）
favoritesRouter.get('/me/favorites', requireAuth, async (req: any, res) => {
  const userId = Number(req.userId)
  const favs = await prisma.favorite.findMany({
    where: { userId },
    include: {
      book: {
        select: { id: true, title: true, author: true, coverUrl: true, intro: true, category: true, status: true, updatedAt: true }
      }
    },
    orderBy: { createdAt: 'desc' }
  })

  const list = favs
    .filter((f) => !!f.book)
    .map((f) => ({ ...f.book }))

  res.json({ userId, list })
})

// 添加收藏（幂等，需登录）
favoritesRouter.post('/me/favorites', requireAuth, async (req: any, res) => {
  const userId = Number(req.userId)
  const { bookId } = req.body ?? {}
  const parsedBookId = Number(bookId)
  if (!Number.isFinite(parsedBookId)) {
    return res.status(400).json({ error: 'need numeric bookId' })
  }

  const existBook = await prisma.book.findUnique({ where: { id: parsedBookId } })
  if (!existBook) return res.status(404).json({ error: 'book not found' })

  await prisma.favorite.upsert({
    where: { userId_bookId: { userId, bookId: parsedBookId } },
    create: { userId, bookId: parsedBookId },
    update: {}
  })
  res.json({ ok: true })
})

// 取消收藏（需登录）
favoritesRouter.delete('/me/favorites/:bookId', requireAuth, async (req: any, res) => {
  const userId = Number(req.userId)
  const parsedBookId = Number(req.params.bookId)
  if (!Number.isFinite(parsedBookId)) {
    return res.status(400).json({ error: 'need numeric bookId' })
  }

  await prisma.favorite.deleteMany({ where: { userId, bookId: parsedBookId } })
  res.json({ ok: true })
})
