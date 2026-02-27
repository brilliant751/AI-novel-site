import { Router } from 'express'
import { PrismaClient, BookStatus } from '@prisma/client'

const prisma = new PrismaClient()
export const booksRouter = Router()

// GET /api/books?keyword=&category=&status=&page=1&pageSize=12&sort=new|hot|words
booksRouter.get('/books', async (req, res) => {
  const {
    keyword = '',
    category,
    status,
    page = '1',
    pageSize = '12',
    sort = 'new'
  } = req.query as Record<string, string>

  const p = Math.max(1, parseInt(page) || 1)
  const ps = Math.min(50, Math.max(1, parseInt(pageSize) || 12))

  const where: any = {}
  if (keyword) {
    where.OR = [
      { title:  { contains: keyword, mode: 'insensitive' } },
      { author: { contains: keyword, mode: 'insensitive' } }
    ]
  }
  if (category) where.category = category
  if (status && (status === 'SERIALIZING' || status === 'FINISHED')) where.status = status as BookStatus

  let orderBy: any = { createdAt: 'desc' }
  if (sort === 'hot')   orderBy = { hotScore: 'desc' }
  if (sort === 'words') orderBy = { wordCount: 'desc' }

  const [total, list] = await Promise.all([
    prisma.book.count({ where }),
    prisma.book.findMany({
      where, orderBy, skip: (p - 1) * ps, take: ps,
      select: { id: true, title: true, author: true, coverUrl: true, intro: true,
                category: true, status: true, wordCount: true, hotScore: true, updatedAt: true }
    })
  ])

  res.json({ total, page: p, pageSize: ps, list })
})

// GET /api/books/:id
booksRouter.get('/books/:id', async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isFinite(id)) return res.status(400).json({ error: 'bad id' })

  const book = await prisma.book.findUnique({
    where: { id },
    select: { id: true, title: true, author: true, coverUrl: true, intro: true,
              category: true, status: true, wordCount: true, hotScore: true, createdAt: true, updatedAt: true }
  })
  if (!book) return res.status(404).json({ error: 'not found' })
  res.json(book)
})
