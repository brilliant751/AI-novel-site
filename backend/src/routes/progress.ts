import { Router } from 'express'
import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()
export const progressRouter = Router()

// 读取
progressRouter.get('/progress/:clientId/books/:bookId', async (req, res) => {
  const clientId = String(req.params.clientId)
  const bookId = Number(req.params.bookId)
  if (!clientId || !Number.isFinite(bookId)) return res.status(400).json({ error: 'bad params' })

  const prog = await prisma.readingProgress.findUnique({
    where: { clientId_bookId: { clientId, bookId } }
  })
  if (!prog) return res.json({ chapterIndex: 0, scrollRatio: 0, exists: false })
  return res.json({ chapterIndex: prog.chapterIndex, scrollRatio: prog.scrollRatio, updatedAt: prog.updatedAt, exists: true })
})

// 写入（upsert）
progressRouter.put('/progress/:clientId/books/:bookId', async (req, res) => {
  const clientId = String(req.params.clientId)
  const bookId = Number(req.params.bookId)
  const { chapterIndex, scrollRatio } = req.body ?? {}
  if (!clientId || !Number.isFinite(bookId)) return res.status(400).json({ error: 'bad params' })
  if (!Number.isFinite(chapterIndex) || !Number.isFinite(scrollRatio)) {
    return res.status(400).json({ error: 'need chapterIndex & scrollRatio' })
  }

  const saved = await prisma.readingProgress.upsert({
    where: { clientId_bookId: { clientId, bookId } },
    create: { clientId, bookId, chapterIndex, scrollRatio },
    update: { chapterIndex, scrollRatio }
  })
  return res.json({ ok: true, updatedAt: saved.updatedAt })
})

// 重置进度
progressRouter.put('/progress/:clientId/books/:bookId/reset', async (req, res) => {
  const { clientId, bookId } = req.params

  // 使用 upsert 方法：查找记录，不存在就创建
  const prog = await prisma.readingProgress.upsert({
    where: {
      clientId_bookId: {
        clientId,
        bookId: Number(bookId),
      },
    },
    update: {
      chapterIndex: 0,  // 重置章节
      scrollRatio: 0,   // 重置进度
    },
    create: {
      clientId,
      bookId: Number(bookId),
      chapterIndex: 0,
      scrollRatio: 0,
    },
  })

  // 返回结果
  res.json({
    clientId: prog.clientId,
    bookId: prog.bookId,
    chapterIndex: prog.chapterIndex,
    scrollRatio: prog.scrollRatio,
    updatedAt: prog.updatedAt,
  })
})

