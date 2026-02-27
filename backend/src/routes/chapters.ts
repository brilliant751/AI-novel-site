import { Router } from 'express'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()
export const chaptersRouter = Router()

// 1) 章节总数
chaptersRouter.get('/books/:id/chapters/count', async (req, res) => {
  const bookId = Number(req.params.id)
  if (!Number.isFinite(bookId)) return res.status(400).json({ error: 'bad book id' })
  const count = await prisma.chapter.count({ where: { bookId } })
  return res.json({ count })
})

// 2) 目录（仅 id 与标题；id 用 1-based 方便前端显示）
chaptersRouter.get('/books/:id/chapters/meta', async (req, res) => {
  const bookId = Number(req.params.id)
  if (!Number.isFinite(bookId)) return res.status(400).json({ error: 'bad book id' })

  const list = await prisma.chapter.findMany({
    where: { bookId },
    select: { index: true, title: true },
    orderBy: { index: 'asc' }
  })
  const metas = list.map((x:any) => ({ id: x.index + 1, title: x.title }))
  return res.json(metas)
})

// 3) 某章内容（index 为 0-based）
chaptersRouter.get('/books/:id/chapters/:index', async (req, res) => {
  const bookId = Number(req.params.id)
  const index = Number(req.params.index)
  if (!Number.isFinite(bookId) || !Number.isFinite(index)) {
    return res.status(400).json({ error: 'bad params' })
  }

  const ch = await prisma.chapter.findFirst({
    where: { bookId, index },
    select: { index: true, title: true, paragraphs: true }
  })
  if (!ch) return res.status(404).json({ error: 'chapter not found' })

  return res.json({
    id: ch.index + 1,         // 1-based
    title: ch.title,
    paragraphs: ch.paragraphs // string[]
  })
})
