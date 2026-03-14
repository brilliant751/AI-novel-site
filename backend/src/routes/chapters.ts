import { Router } from 'express'
import { PrismaClient, ReviewStatus, UserRole } from '@prisma/client'
import { optionalAuth } from '../middleware/auth'

const prisma = new PrismaClient()
export const chaptersRouter = Router()

type RequestAuth = {
  auth?: { userId: number; role: UserRole }
  params: Record<string, string>
}

async function resolveReadableBook(bookId: number, req: RequestAuth) {
  const book = await prisma.book.findUnique({
    where: { id: bookId },
    select: { id: true, title: true, intro: true, reviewStatus: true, ownerId: true }
  })
  if (!book) return { book: null, canRead: false }

  const role = req.auth?.role
  const canRead =
    book.reviewStatus === ReviewStatus.APPROVED ||
    role === UserRole.ADMIN ||
    book.ownerId === req.auth?.userId

  return { book, canRead }
}

// 1) 章节总数
chaptersRouter.get('/books/:id/chapters/count', optionalAuth, async (req: RequestAuth, res) => {
  const bookId = Number(req.params.id)
  if (!Number.isFinite(bookId)) return res.status(400).json({ error: 'bad book id' })
  const { book, canRead } = await resolveReadableBook(bookId, req)
  if (!book) return res.status(404).json({ error: 'book not found' })
  if (!canRead) return res.status(403).json({ error: 'book not published' })

  const count = await prisma.chapter.count({ where: { bookId } })
  return res.json({ count: count > 0 ? count : 1, synthetic: count === 0 })
})

// 2) 目录（仅 id 与标题；id 用 1-based 方便前端显示）
chaptersRouter.get('/books/:id/chapters/meta', optionalAuth, async (req: RequestAuth, res) => {
  const bookId = Number(req.params.id)
  if (!Number.isFinite(bookId)) return res.status(400).json({ error: 'bad book id' })
  const { book, canRead } = await resolveReadableBook(bookId, req)
  if (!book) return res.status(404).json({ error: 'book not found' })
  if (!canRead) return res.status(403).json({ error: 'book not published' })

  const list = await prisma.chapter.findMany({
    where: { bookId },
    select: { title: true },
    orderBy: { index: 'asc' }
  })
  if (list.length === 0) {
    return res.json([{ id: 1, title: `${book.title} · 暂未上传章节` }])
  }

  const metas = list.map((x, orderIndex) => ({ id: orderIndex + 1, title: x.title }))
  return res.json(metas)
})

// 3) 某章内容（index 为“按排序后的 0-based 序号”）
chaptersRouter.get('/books/:id/chapters/:index', optionalAuth, async (req: RequestAuth, res) => {
  const bookId = Number(req.params.id)
  const index = Number(req.params.index)
  if (!Number.isFinite(bookId) || !Number.isFinite(index) || !Number.isInteger(index) || index < 0) {
    return res.status(400).json({ error: 'bad params' })
  }

  const { book, canRead } = await resolveReadableBook(bookId, req)
  if (!book) return res.status(404).json({ error: 'book not found' })
  if (!canRead) return res.status(403).json({ error: 'book not published' })

  const list = await prisma.chapter.findMany({
    where: { bookId },
    orderBy: { index: 'asc' },
    skip: index,
    take: 1,
    select: { title: true, paragraphs: true }
  })

  if (list.length === 0) {
    const total = await prisma.chapter.count({ where: { bookId } })
    if (total === 0 && index === 0) {
      const intro = String(book.intro || '').trim()
      return res.json({
        id: 1,
        title: `${book.title} · 暂未上传章节`,
        paragraphs: [intro || '该作品暂未上传正文内容，请稍后再来。']
      })
    }
  }

  const ch = list[0]
  if (!ch) return res.status(404).json({ error: 'chapter not found' })

  return res.json({
    id: index + 1,            // 1-based 顺序号
    title: ch.title,
    paragraphs: ch.paragraphs // string[]
  })
})
