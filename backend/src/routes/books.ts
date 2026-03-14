import { Router } from 'express'
import { PrismaClient, ReviewStatus, UserRole, BookStatus } from '@prisma/client'
import { optionalAuth, requireAuth } from '../middleware/auth'
import { requireRole } from '../middleware/role'
import { calculateScore, getRangeStart, parseRankingRange } from '../utils/ranking'

const prisma = new PrismaClient()
export const booksRouter = Router()

type RequestAuth = {
  auth?: { userId: number; role: UserRole }
  body?: Record<string, unknown>
  params: Record<string, string>
  query: Record<string, string | undefined>
}

type ParsedChapter = {
  title: string
  paragraphs: string[]
}

// Unified full-book upload format based on works/凡俗仙途*.txt
const CHAPTER_TITLE_REGEX = /^\s*(第[\s　]*[0-9零一二三四五六七八九十百千万亿两〇]+[\s　]*章(?:[\s　]+[^\n\r]+)?|chapter[\s　]*\d+(?:[\s　]*[:：-][\s　]*[^\n\r]+|[\s　]+[^\n\r]+)?)\s*$/i
const FULL_UPLOAD_FORMAT_HINT = '请使用 UTF-8 编码的 .txt 文件；每章标题单独占一行，格式统一为“第1章 山边小村”或“Chapter 1: A Village by the Mountain”，正文写在标题下方。'

function normalizeTxt(input: string) {
  return input.replace(/\uFEFF/g, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n')
}

function splitParagraphs(input: string) {
  return input
    .split(/\n{2,}/)
    .map((block) => block.split('\n').map((line) => line.trim()).filter(Boolean).join(' '))
    .map((block) => block.trim())
    .filter(Boolean)
}

function parseSingleChapterTxt(txtContent: string, chapterTitle?: string): ParsedChapter {
  const normalized = normalizeTxt(txtContent).trim()
  if (!normalized) throw new Error('txt content is empty')

  const lines = normalized.split('\n')
  const firstNonEmpty = lines.findIndex((line) => line.trim().length > 0)
  if (firstNonEmpty < 0) throw new Error('txt content is empty')

  const firstLine = (lines[firstNonEmpty] ?? '').trim()
  if (!firstLine) throw new Error('txt content is empty')
  const hasTitleInTxt = CHAPTER_TITLE_REGEX.test(firstLine)
  const title = String(chapterTitle || '').trim() || (hasTitleInTxt ? firstLine : '')
  const bodyRaw = hasTitleInTxt ? lines.slice(firstNonEmpty + 1).join('\n') : normalized
  const paragraphs = splitParagraphs(bodyRaw)

  if (paragraphs.length === 0) {
    throw new Error('chapter content is empty')
  }

  return { title, paragraphs }
}

function parseWholeBookTxt(txtContent: string): ParsedChapter[] {
  const normalized = normalizeTxt(txtContent).trim()
  if (!normalized) throw new Error('txt content is empty')

  const lines = normalized.split('\n')
  const titleIndexes = lines
    .map((line, index) => ({ line: line.trim(), index }))
    .filter((item) => CHAPTER_TITLE_REGEX.test(item.line))
    .map((item) => item.index)

  if (!titleIndexes.length) {
    throw new Error(`无法识别章节标题。${FULL_UPLOAD_FORMAT_HINT}`)
  }

  const chapters: ParsedChapter[] = []
  for (let i = 0; i < titleIndexes.length; i += 1) {
    const start = titleIndexes[i]
    if (start === undefined) continue
    const end = i + 1 < titleIndexes.length ? (titleIndexes[i + 1] ?? lines.length) : lines.length
    const title = (lines[start] ?? '').trim()
    const body = lines.slice(start + 1, end).join('\n')
    const paragraphs = splitParagraphs(body)
    if (!paragraphs.length) {
      throw new Error(`章节“${title || `#${i + 1}`}”正文为空。${FULL_UPLOAD_FORMAT_HINT}`)
    }
    chapters.push({ title, paragraphs })
  }
  return chapters
}

function calculateWordCount(chapters: ParsedChapter[]) {
  return chapters.reduce((total, chapter) => {
    const chapterText = `${chapter.title}${chapter.paragraphs.join('')}`.replace(/\s+/g, '')
    return total + chapterText.length
  }, 0)
}

async function refreshBookWordCount(bookId: number) {
  const chapters = await prisma.chapter.findMany({
    where: { bookId },
    select: { title: true, paragraphs: true }
  })
  const normalized = chapters.map((chapter) => ({
    title: chapter.title,
    paragraphs: Array.isArray(chapter.paragraphs) ? (chapter.paragraphs as string[]) : []
  }))
  const wordCount = calculateWordCount(normalized)
  await prisma.book.update({
    where: { id: bookId },
    data: { wordCount }
  })
  return wordCount
}

async function markBookPendingAfterContentChange(bookId: number, role: UserRole | undefined) {
  if (role === UserRole.ADMIN) return
  await prisma.book.update({
    where: { id: bookId },
    data: {
      reviewStatus: ReviewStatus.PENDING,
      reviewComment: null,
      reviewedBy: null,
      reviewedAt: null,
      publishedAt: null
    }
  })
}

function toBookListItem(book: any) {
  return {
    id: book.id,
    title: book.title,
    author: book.author,
    coverUrl: book.coverUrl,
    intro: book.intro,
    category: book.categoryRef?.name || book.category,
    categoryId: book.categoryRef?.id || null,
    status: book.status,
    wordCount: book.wordCount,
    hotScore: book.hotScore,
    reviewStatus: book.reviewStatus,
    publishedAt: book.publishedAt,
    viewCount: book.viewCount,
    favoriteCount: book.favoriteCount,
    score: book.score,
    ownerId: book.ownerId,
    updatedAt: book.updatedAt
  }
}

function getBookWhere(req: RequestAuth) {
  const keyword = String(req.query.keyword || '').trim()
  const author = String(req.query.author || '').trim()
  const categoryId = Number(req.query.categoryId)
  const category = String(req.query.category || '').trim()
  const where: Record<string, unknown> = {
    reviewStatus: ReviewStatus.APPROVED
  }

  if (keyword) {
    where.OR = [
      { title: { contains: keyword } },
      { author: { contains: keyword } }
    ]
  }
  if (author) where.author = { contains: author }
  if (Number.isFinite(categoryId) && categoryId > 0) where.categoryId = categoryId
  if (category) where.category = category

  return where
}

function buildOrderBy(sort: string | undefined) {
  if (sort === 'hot') return [{ score: 'desc' as const }, { updatedAt: 'desc' as const }]
  if (sort === 'words') return [{ wordCount: 'desc' as const }, { updatedAt: 'desc' as const }]
  return [{ publishedAt: 'desc' as const }, { createdAt: 'desc' as const }]
}

async function upsertCategory(input: { categoryId?: unknown; category?: unknown }) {
  const categoryId = Number(input.categoryId)
  if (Number.isFinite(categoryId) && categoryId > 0) {
    const found = await prisma.category.findUnique({ where: { id: categoryId } })
    if (found) return found
  }

  const name = String(input.category || '').trim()
  if (!name) return null
  const slug = name.toLowerCase().replace(/\s+/g, '-')
  return prisma.category.upsert({
    where: { slug },
    update: { name },
    create: { name, slug }
  })
}

async function updateBookScore(bookId: number) {
  const book = await prisma.book.findUnique({
    where: { id: bookId },
    select: { viewCount: true, favoriteCount: true, publishedAt: true }
  })
  if (!book) return
  const score = calculateScore(book)
  await prisma.book.update({
    where: { id: bookId },
    data: { score }
  })
}

booksRouter.get('/books', async (req: RequestAuth, res) => {
  const page = Math.max(1, Number(req.query.page || '1') || 1)
  const pageSize = Math.min(50, Math.max(1, Number(req.query.pageSize || '12') || 12))
  const sort = String(req.query.sort || 'new')

  const where = getBookWhere(req)
  const [total, list] = await Promise.all([
    prisma.book.count({ where }),
    prisma.book.findMany({
      where,
      orderBy: buildOrderBy(sort),
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { categoryRef: true }
    })
  ])

  return res.json({ total, page, pageSize, list: list.map(toBookListItem) })
})

booksRouter.get('/books/latest', async (req: RequestAuth, res) => {
  const limit = Math.min(30, Math.max(1, Number(req.query.limit || '12') || 12))
  const list = await prisma.book.findMany({
    where: { reviewStatus: ReviewStatus.APPROVED },
    orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
    take: limit,
    include: { categoryRef: true }
  })
  return res.json({ list: list.map(toBookListItem) })
})

booksRouter.get('/books/search', async (req: RequestAuth, res) => {
  const page = Math.max(1, Number(req.query.page || '1') || 1)
  const pageSize = Math.min(50, Math.max(1, Number(req.query.pageSize || '12') || 12))

  const where = getBookWhere(req)
  const [total, list] = await Promise.all([
    prisma.book.count({ where }),
    prisma.book.findMany({
      where,
      orderBy: [{ score: 'desc' }, { updatedAt: 'desc' }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { categoryRef: true }
    })
  ])
  return res.json({ total, page, pageSize, list: list.map(toBookListItem) })
})

booksRouter.get('/books/ranking', async (req: RequestAuth, res) => {
  const range = parseRankingRange(req.query.range)
  const page = Math.max(1, Number(req.query.page || '1') || 1)
  const pageSize = Math.min(50, Math.max(1, Number(req.query.pageSize || '20') || 20))
  const rangeStart = getRangeStart(range)

  const where: Record<string, unknown> = {
    reviewStatus: ReviewStatus.APPROVED
  }
  if (rangeStart) {
    where.publishedAt = { gte: rangeStart }
  }

  const [total, list] = await Promise.all([
    prisma.book.count({ where }),
    prisma.book.findMany({
      where,
      orderBy: [{ score: 'desc' }, { updatedAt: 'desc' }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { categoryRef: true }
    })
  ])

  return res.json({ range, total, page, pageSize, list: list.map(toBookListItem) })
})

booksRouter.get('/books/:id', optionalAuth, async (req: RequestAuth, res) => {
  const id = Number(req.params.id)
  if (!Number.isFinite(id)) return res.status(400).json({ error: 'bad id' })

  const book = await prisma.book.findUnique({
    where: { id },
    include: { categoryRef: true }
  })
  if (!book) return res.status(404).json({ error: 'not found' })

  const role = req.auth?.role
  const canRead = book.reviewStatus === ReviewStatus.APPROVED || role === UserRole.ADMIN || book.ownerId === req.auth?.userId
  if (!canRead) return res.status(403).json({ error: 'book not published' })

  await Promise.all([
    prisma.book.update({
      where: { id: book.id },
      data: { viewCount: { increment: 1 } }
    }),
    prisma.bookViewLog.create({
      data: {
        bookId: book.id,
        userId: req.auth?.userId || null,
        clientId: req.auth ? null : String(req.query.clientId || '')
      }
    })
  ])
  await updateBookScore(book.id)

  return res.json({
    ...toBookListItem(book),
    createdAt: book.createdAt
  })
})

booksRouter.post('/books', requireAuth, requireRole(UserRole.AUTHOR, UserRole.ADMIN), async (req: RequestAuth, res) => {
  const title = String(req.body?.title || '').trim()
  if (!title) return res.status(400).json({ error: 'title required' })

  const ownerId = Number(req.auth?.userId)
  const owner = await prisma.user.findUnique({
    where: { id: ownerId },
    include: { profile: true }
  })
  if (!owner) return res.status(404).json({ error: 'owner not found' })

  const category = await upsertCategory({
    categoryId: req.body?.categoryId,
    category: req.body?.category
  })
  const statusInput = String(req.body?.status || 'SERIALIZING')
  const status = statusInput === 'FINISHED' ? BookStatus.FINISHED : BookStatus.SERIALIZING

  const book = await prisma.book.create({
    data: {
      title,
      author: String(req.body?.author || owner.profile?.nickname || owner.email),
      coverUrl: req.body?.coverUrl ? String(req.body.coverUrl) : null,
      intro: req.body?.intro ? String(req.body.intro) : null,
      category: category?.name || (req.body?.category ? String(req.body.category) : null),
      categoryId: category?.id ?? null,
      status,
      wordCount: Number(req.body?.wordCount || 0),
      ownerId,
      reviewStatus: ReviewStatus.PENDING
    } as any,
    include: { categoryRef: true }
  })
  return res.status(201).json(toBookListItem(book))
})

booksRouter.patch('/books/:id', requireAuth, async (req: RequestAuth, res) => {
  const id = Number(req.params.id)
  if (!Number.isFinite(id)) return res.status(400).json({ error: 'bad id' })

  const book = await prisma.book.findUnique({ where: { id } })
  if (!book) return res.status(404).json({ error: 'book not found' })

  const userId = Number(req.auth?.userId)
  const role = req.auth?.role
  const canEdit = role === UserRole.ADMIN || book.ownerId === userId
  if (!canEdit) return res.status(403).json({ error: 'forbidden' })

  const category = await upsertCategory({
    categoryId: req.body?.categoryId,
    category: req.body?.category
  })
  const statusInput = String(req.body?.status || '')
  const status = statusInput === 'FINISHED'
    ? BookStatus.FINISHED
    : statusInput === 'SERIALIZING'
      ? BookStatus.SERIALIZING
      : undefined

  const isAdmin = role === UserRole.ADMIN
  const updateData: any = {
    title: req.body?.title ? String(req.body.title) : undefined,
    author: req.body?.author ? String(req.body.author) : undefined,
    coverUrl: req.body?.coverUrl ? String(req.body.coverUrl) : undefined,
    intro: req.body?.intro ? String(req.body.intro) : undefined,
    category: category?.name || (req.body?.category ? String(req.body.category) : undefined),
    status,
    wordCount: Number.isFinite(Number(req.body?.wordCount)) ? Number(req.body?.wordCount) : undefined,
    reviewStatus: isAdmin ? undefined : ReviewStatus.PENDING,
    reviewComment: isAdmin ? undefined : null
  }
  if (category) updateData.categoryId = category.id

  const saved = await prisma.book.update({
    where: { id },
    data: updateData,
    include: { categoryRef: true }
  })

  return res.json(toBookListItem(saved))
})

booksRouter.post('/books/:id/chapters/upload', requireAuth, requireRole(UserRole.AUTHOR, UserRole.ADMIN), async (req: RequestAuth, res) => {
  const bookId = Number(req.params.id)
  if (!Number.isFinite(bookId)) return res.status(400).json({ error: 'bad id' })

  const book = await prisma.book.findUnique({ where: { id: bookId } })
  if (!book) return res.status(404).json({ error: 'book not found' })
  const role = req.auth?.role
  const userId = Number(req.auth?.userId)
  const canEdit = role === UserRole.ADMIN || book.ownerId === userId
  if (!canEdit) return res.status(403).json({ error: 'forbidden' })

  const txtContent = String(req.body?.txtContent || '')
  if (!txtContent.trim()) return res.status(400).json({ error: 'txtContent required' })

  let parsed: ParsedChapter
  try {
    parsed = parseSingleChapterTxt(txtContent, req.body?.chapterTitle ? String(req.body.chapterTitle) : '')
  } catch (error) {
    const message = error instanceof Error ? error.message : 'invalid chapter txt'
    return res.status(400).json({ error: message })
  }

  const chapterIndexRaw = Number(req.body?.chapterIndex)
  const latest = await prisma.chapter.findFirst({
    where: { bookId },
    orderBy: { index: 'desc' },
    select: { index: true }
  })
  const chapterIndex = Number.isFinite(chapterIndexRaw) && chapterIndexRaw >= 0
    ? Math.floor(chapterIndexRaw)
    : (latest?.index ?? -1) + 1
  const title = parsed.title || `Chapter ${chapterIndex + 1}`

  await prisma.chapter.upsert({
    where: { bookId_index: { bookId, index: chapterIndex } },
    update: {
      title,
      paragraphs: parsed.paragraphs as any
    },
    create: {
      bookId,
      index: chapterIndex,
      title,
      paragraphs: parsed.paragraphs as any
    }
  })

  const wordCount = await refreshBookWordCount(bookId)
  await markBookPendingAfterContentChange(bookId, role)
  return res.json({
    bookId,
    chapterIndex,
    title,
    paragraphsCount: parsed.paragraphs.length,
    wordCount
  })
})

booksRouter.post('/books/:id/chapters/upload-full', requireAuth, requireRole(UserRole.AUTHOR, UserRole.ADMIN), async (req: RequestAuth, res) => {
  const bookId = Number(req.params.id)
  if (!Number.isFinite(bookId)) return res.status(400).json({ error: 'bad id' })

  const book = await prisma.book.findUnique({ where: { id: bookId } })
  if (!book) return res.status(404).json({ error: 'book not found' })
  const role = req.auth?.role
  const userId = Number(req.auth?.userId)
  const canEdit = role === UserRole.ADMIN || book.ownerId === userId
  if (!canEdit) return res.status(403).json({ error: 'forbidden' })

  const txtContent = String(req.body?.txtContent || '')
  if (!txtContent.trim()) return res.status(400).json({ error: 'txtContent required' })

  let parsedChapters: ParsedChapter[]
  try {
    parsedChapters = parseWholeBookTxt(txtContent)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'invalid whole book txt'
    return res.status(400).json({ error: message, formatHint: FULL_UPLOAD_FORMAT_HINT })
  }
  if (parsedChapters.length > 3000) {
    return res.status(400).json({ error: 'too many chapters (max 3000)' })
  }

  const replace = req.body?.replace !== false
  let startIndex = 0

  if (replace) {
    await prisma.chapter.deleteMany({ where: { bookId } })
  } else {
    const latest = await prisma.chapter.findFirst({
      where: { bookId },
      orderBy: { index: 'desc' },
      select: { index: true }
    })
    startIndex = (latest?.index ?? -1) + 1
  }

  const chapterData = parsedChapters.map((chapter, index) => ({
    bookId,
    index: startIndex + index,
    title: chapter.title || `Chapter ${startIndex + index + 1}`,
    paragraphs: chapter.paragraphs as any
  }))

  await prisma.chapter.createMany({ data: chapterData })
  const wordCount = await refreshBookWordCount(bookId)
  await markBookPendingAfterContentChange(bookId, role)

  return res.json({
    bookId,
    chaptersCount: parsedChapters.length,
    startIndex,
    wordCount
  })
})

booksRouter.delete('/books/:id', requireAuth, async (req: RequestAuth, res) => {
  const id = Number(req.params.id)
  if (!Number.isFinite(id)) return res.status(400).json({ error: 'bad id' })

  const book = await prisma.book.findUnique({ where: { id } })
  if (!book) return res.status(404).json({ error: 'book not found' })

  const userId = Number(req.auth?.userId)
  const role = req.auth?.role
  const canDelete = role === UserRole.ADMIN || book.ownerId === userId
  if (!canDelete) return res.status(403).json({ error: 'forbidden' })

  await prisma.book.delete({ where: { id } })
  return res.json({ ok: true })
})

booksRouter.get('/users/me/published', requireAuth, async (req: RequestAuth, res) => {
  const ownerId = Number(req.auth?.userId)
  const list = await prisma.book.findMany({
    where: { ownerId },
    orderBy: [{ updatedAt: 'desc' }],
    include: { categoryRef: true }
  })
  return res.json({ list: list.map(toBookListItem) })
})
